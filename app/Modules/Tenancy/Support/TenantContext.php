<?php

namespace App\Modules\Tenancy\Support;

use App\Modules\Tenancy\Exceptions\TenantContextException;
use App\Modules\Tenancy\Models\Tenant;
use App\Modules\Tenancy\Models\TenantUser;
use Closure;

/**
 * The single source of truth for "which tenant is this code running for".
 *
 * - Tenant mode: a tenant (and usually the acting membership) is set; every
 *   tenant-owned model is scoped to it and RLS is pinned to it.
 * - System mode: no tenant filter and RLS bypass. Only for deliberate
 *   cross-tenant work (onboarding, membership lookup, seeders). Always pair it
 *   with explicit WHERE clauses.
 * - Neither: tenant-owned queries return nothing and inserts are rejected.
 *
 * HTTP requests always start in "neither". Console processes default to
 * system mode.
 */
final class TenantContext
{
    private ?Tenant $tenant = null;

    private ?TenantUser $membership = null;

    private bool $system;

    public function __construct(
        private readonly RlsSession $rls,
        private readonly bool $systemByDefault,
    ) {
        $this->system = $systemByDefault;
        $this->push();
    }

    public function tenant(): ?Tenant
    {
        return $this->tenant;
    }

    public function tenantId(): ?string
    {
        return $this->tenant?->id;
    }

    public function hasTenant(): bool
    {
        return $this->tenant !== null;
    }

    public function requireTenant(): Tenant
    {
        return $this->tenant ?? throw TenantContextException::missing();
    }

    public function membership(): ?TenantUser
    {
        return $this->membership;
    }

    public function isSystem(): bool
    {
        return $this->system;
    }

    public function set(Tenant $tenant, ?TenantUser $membership = null): void
    {
        if ($membership !== null && $membership->tenant_id !== $tenant->id) {
            throw TenantContextException::mismatch();
        }

        $this->tenant = $tenant;
        $this->membership = $membership;
        $this->system = false;
        $this->push();
    }

    /**
     * Start of an HTTP request: no tenant and no bypass, whatever the process
     * default is. Keeps tests (a console process) honest about what a real
     * web request is allowed to see.
     */
    public function enterRequest(): void
    {
        $this->tenant = null;
        $this->membership = null;
        $this->system = false;
        $this->push();
    }

    public function clear(): void
    {
        $this->tenant = null;
        $this->membership = null;
        $this->system = $this->systemByDefault;
        $this->push();
    }

    /**
     * @template T
     *
     * @param  Closure(): T  $callback
     * @return T
     */
    public function runAs(Tenant $tenant, Closure $callback, ?TenantUser $membership = null): mixed
    {
        $previous = $this->snapshot();
        $this->set($tenant, $membership);

        try {
            return $callback();
        } finally {
            $this->restore($previous);
        }
    }

    /**
     * @template T
     *
     * @param  Closure(): T  $callback
     * @return T
     */
    public function runAsSystem(Closure $callback): mixed
    {
        $previous = $this->snapshot();

        $this->tenant = null;
        $this->membership = null;
        $this->system = true;
        $this->push();

        try {
            return $callback();
        } finally {
            $this->restore($previous);
        }
    }

    /**
     * @return array{0: ?Tenant, 1: ?TenantUser, 2: bool}
     */
    private function snapshot(): array
    {
        return [$this->tenant, $this->membership, $this->system];
    }

    /**
     * @param  array{0: ?Tenant, 1: ?TenantUser, 2: bool}  $snapshot
     */
    private function restore(array $snapshot): void
    {
        [$this->tenant, $this->membership, $this->system] = $snapshot;
        $this->push();
    }

    private function push(): void
    {
        $this->rls->set($this->tenant?->id, $this->system);
    }
}
