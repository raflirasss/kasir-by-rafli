<?php

namespace App\Modules\Tenancy\Support;

use Illuminate\Database\Connection;
use PDOException;

/**
 * Mirrors the tenant context into PostgreSQL session variables that the row
 * level security policies read (`app.tenant_id`, `app.rls_bypass`).
 *
 * The variables are written lazily, right before the next query, and only
 * when they changed or the underlying PDO connection was replaced. A brand new
 * connection has neither variable set, which the policies treat as "no tenant,
 * no bypass" — so the default is always fail-closed.
 *
 * Bound as a process-wide singleton on purpose: it must remember what was
 * last written to a connection that outlives a single request (Octane).
 */
final class RlsSession
{
    private ?string $tenantId = null;

    private bool $bypass = false;

    private bool $dirty = false;

    private ?int $syncedPdoId = null;

    public function set(?string $tenantId, bool $bypass): void
    {
        if ($this->tenantId === $tenantId && $this->bypass === $bypass) {
            return;
        }

        $this->tenantId = $tenantId;
        $this->bypass = $bypass;
        $this->dirty = true;
    }

    /**
     * Force a re-sync, e.g. after a rollback reverted the session variables.
     */
    public function invalidate(): void
    {
        $this->dirty = true;
    }

    public function sync(Connection $connection): void
    {
        if ($connection->getDriverName() !== 'pgsql') {
            return;
        }

        // After a disconnect the PDO handle is gone until the next query.
        $connection->reconnectIfMissingConnection();

        $pdo = $connection->getPdo();
        $pdoId = spl_object_id($pdo);
        $isNewConnection = $this->syncedPdoId !== $pdoId;

        if (! $this->dirty && ! $isNewConnection) {
            return;
        }

        if ($isNewConnection && $this->tenantId === null && ! $this->bypass) {
            // Fresh session, nothing to grant.
            $this->syncedPdoId = $pdoId;
            $this->dirty = false;

            return;
        }

        try {
            $statement = $pdo->prepare("SELECT set_config('app.tenant_id', ?, false), set_config('app.rls_bypass', ?, false)");
            $statement->execute([$this->tenantId ?? '', $this->bypass ? 'on' : 'off']);
            $statement->closeCursor();
        } catch (PDOException) {
            // Lost connection or aborted transaction. Stay dirty: the query
            // that follows will surface the real error (or reconnect), and the
            // variables are written again before the next statement.
            $this->dirty = true;

            return;
        }

        $this->syncedPdoId = $pdoId;
        $this->dirty = false;
    }
}
