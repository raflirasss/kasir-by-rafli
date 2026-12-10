<?php

namespace App\Modules\Tenancy\Support;

use App\Models\User;
use App\Modules\Tenancy\Enums\MembershipStatus;
use App\Modules\Tenancy\Enums\TenantStatus;
use App\Modules\Tenancy\Models\TenantUser;
use Illuminate\Database\Eloquent\Collection;

/**
 * Finds the tenants a user may act in. This is the one place that reads
 * memberships across tenants, so it runs in a system context and always
 * filters by the authenticated user's id.
 */
final class MembershipResolver
{
    public function __construct(private readonly TenantContext $context) {}

    /**
     * Active memberships in active tenants, oldest first.
     *
     * @return Collection<int, TenantUser>
     */
    public function activeFor(User $user): Collection
    {
        return $this->context->runAsSystem(
            fn (): Collection => TenantUser::query()
                ->where('user_id', $user->id)
                ->where('status', MembershipStatus::Active)
                ->whereHas('tenant', fn ($query) => $query->where('status', TenantStatus::Active))
                ->with('tenant')
                ->orderBy('joined_at')
                ->orderBy('id')
                ->get(),
        );
    }

    /**
     * Pick the membership to act with. Candidates are only preferences: a
     * tenant id is honoured solely if the user holds an active membership in
     * it.
     */
    public function resolve(User $user, ?string ...$preferredTenantIds): ?TenantUser
    {
        $memberships = $this->activeFor($user);

        foreach ($preferredTenantIds as $tenantId) {
            if ($tenantId === null) {
                continue;
            }

            $match = $memberships->firstWhere('tenant_id', $tenantId);

            if ($match !== null) {
                return $match;
            }
        }

        return $memberships->first();
    }
}
