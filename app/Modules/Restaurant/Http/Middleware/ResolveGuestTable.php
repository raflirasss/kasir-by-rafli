<?php

namespace App\Modules\Restaurant\Http\Middleware;

use App\Modules\Branches\Models\Branch;
use App\Modules\Restaurant\Support\TableQr;
use App\Modules\Tenancy\Enums\TenantStatus;
use App\Modules\Tenancy\Models\Tenant;
use App\Modules\Tenancy\Support\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Public QR ordering: the token in the URL decides the tenant, branch and
 * table, never anything else the guest sends. Unknown, rotated or disabled
 * codes all get the same 404.
 */
class ResolveGuestTable
{
    public function __construct(
        private readonly TableQr $qr,
        private readonly TenantContext $context,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $token = (string) $request->route('token');
        $table = $this->qr->find($token);
        abort_if($table === null, 404);

        $tenant = $this->context->runAsSystem(fn (): ?Tenant => Tenant::query()->find($table->tenant_id));
        abort_if($tenant === null || $tenant->status !== TenantStatus::Active, 404);

        $this->context->set($tenant);

        $branch = Branch::query()->whereKey($table->branch_id)->first();
        abort_if($branch === null || ! $branch->is_active || ! $branch->qr_ordering_enabled, 404);

        $request->attributes->set('guest_table', $table);
        $request->attributes->set('guest_branch', $branch);

        return $next($request);
    }
}
