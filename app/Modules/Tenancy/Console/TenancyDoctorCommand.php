<?php

namespace App\Modules\Tenancy\Console;

use App\Modules\Tenancy\Models\Tenant;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Proves, against the configured database, that tenant isolation is actually
 * in force: the role cannot skip row level security, every tenant table is
 * protected, and the tenant context reaches the PostgreSQL session.
 *
 * Run it after every deployment and whenever the database connection changes
 * (new host, pooler or role).
 */
class TenancyDoctorCommand extends Command
{
    protected $signature = 'tenancy:doctor';

    protected $description = 'Verify that row level security and the tenant session context are in force';

    private bool $healthy = true;

    public function handle(TenantContext $context): int
    {
        if (DB::connection()->getDriverName() !== 'pgsql') {
            $this->components->error('The default connection is not PostgreSQL; row level security is not available.');

            return self::FAILURE;
        }

        $role = DB::selectOne('SELECT current_user AS name, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user');

        $this->check(
            $role !== null && ! $role->rolsuper && ! $role->rolbypassrls,
            sprintf('Database role "%s" is not a superuser and has no BYPASSRLS', $role->name ?? '?'),
        );

        $unprotected = (string) DB::scalar(<<<'SQL'
            SELECT coalesce(string_agg(c.relname, ', ' ORDER BY c.relname), '')
            FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = current_schema()
            JOIN information_schema.columns col
              ON col.table_schema = n.nspname AND col.table_name = c.relname AND col.column_name = 'tenant_id'
            WHERE c.relkind = 'r' AND NOT (c.relrowsecurity AND c.relforcerowsecurity)
        SQL);

        $this->check(
            $unprotected === '',
            'Every table with a tenant_id has forced row level security',
            $unprotected,
        );

        // Tenant context lives in session variables, so every request needs a
        // database session of its own. A transaction-mode pooler (Supabase
        // port 6543) hands sessions from one client to another.
        $host = (string) config('database.connections.pgsql.host');
        $port = (string) config('database.connections.pgsql.port');

        $this->check(
            ! (str_contains($host, 'pooler.supabase.com') && $port === '6543'),
            'Not connected through a transaction-mode pooler (use the session pooler, port 5432)',
            $host.':'.$port,
        );

        // Supabase's Data API roles must not reach the application's tables.
        $exposed = (string) DB::scalar(<<<'SQL'
            SELECT coalesce(string_agg(DISTINCT c.relname, ', ' ORDER BY c.relname), '')
            FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = current_schema()
            CROSS JOIN pg_roles r
            WHERE c.relkind = 'r' AND r.rolname IN ('anon', 'authenticated', 'service_role')
              AND has_table_privilege(r.oid, c.oid, 'SELECT, INSERT, UPDATE, DELETE')
        SQL);

        $this->check(
            $exposed === '',
            'No public API role (anon, authenticated, service_role) can use the tables',
            $exposed,
        );

        $this->check(
            $context->runAsSystem(fn (): bool => $this->session()['bypass']),
            'System context enables the bypass in the database session',
        );

        $tenant = new Tenant;
        $tenant->id = (string) Str::uuid7();

        $inTenant = $context->runAs($tenant, fn (): array => $this->session());

        $this->check(
            $inTenant['tenant'] === $tenant->id && ! $inTenant['bypass'],
            'Tenant context reaches the database session without bypass',
        );

        $context->enterRequest();
        $inRequest = $this->session();
        $context->clear();

        $this->check(
            $inRequest['tenant'] === null && ! $inRequest['bypass'],
            'A request without a tenant sees nothing (fail-closed)',
        );

        if (! $this->healthy) {
            $this->components->error('Tenant isolation is NOT fully in force. Do not serve traffic.');

            return self::FAILURE;
        }

        $this->components->info('Tenant isolation is in force.');

        return self::SUCCESS;
    }

    /**
     * What the row level security policies currently see.
     *
     * @return array{tenant: string|null, bypass: bool}
     */
    private function session(): array
    {
        $tenant = DB::scalar('SELECT app_current_tenant_id()::text');

        return [
            'tenant' => is_string($tenant) ? $tenant : null,
            'bypass' => DB::scalar('SELECT app_rls_bypass()') === true,
        ];
    }

    private function check(bool $passed, string $label, string $detail = ''): void
    {
        $this->healthy = $this->healthy && $passed;

        $this->components->twoColumnDetail(
            $label.($detail !== '' && ! $passed ? " ({$detail})" : ''),
            $passed ? '<fg=green;options=bold>OK</>' : '<fg=red;options=bold>FAIL</>',
        );
    }
}
