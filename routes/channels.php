<?php

use App\Models\User;
use App\Modules\Branches\Support\BranchAccess;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Support\Facades\Broadcast;

/*
 * Private channels of a branch. The tenant comes from the member's session
 * (the `tenant` middleware checked the membership); the channel's tenant
 * must be that one, the branch one the member may use, and the member must
 * hold the permission for what the channel is about. Messages carry no data
 * (see App\Support\Realtime).
 */

$branchChannel = function (string $permission) {
    return function (User $user, string $tenantId, string $branchId) use ($permission): bool {
        $context = app(TenantContext::class);

        return $context->tenantId() === $tenantId
            && $context->membership() !== null
            && app(BranchAccess::class)->canAccess($branchId)
            && $user->can($permission);
    };
};

Broadcast::channel('tenant.{tenantId}.branch.{branchId}.kitchen', $branchChannel('kitchen.use'));
Broadcast::channel('tenant.{tenantId}.branch.{branchId}.orders', $branchChannel('pos.use'));
