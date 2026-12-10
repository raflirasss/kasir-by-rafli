<?php

namespace App\Modules\Team\Actions;

use App\Modules\Access\Models\Role;
use App\Modules\Access\Support\Authorizer;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchAccess;
use App\Modules\Tenancy\Enums\MembershipStatus;
use App\Modules\Tenancy\Models\TenantUser;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Changes a member's roles, branch access and status.
 */
final class UpdateMember
{
    public function __construct(
        private readonly TenantContext $context,
        private readonly Authorizer $authorizer,
        private readonly BranchAccess $branchAccess,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array{role_ids: list<string>, all_branches: bool, branch_ids?: list<string>, status: string}  $data
     */
    public function handle(TenantUser $member, array $data): TenantUser
    {
        MemberGuard::ensureEditable($member, $this->context->membership());

        $roleIds = array_values(array_unique($data['role_ids']));
        $allBranches = $data['all_branches'];
        $branchIds = $allBranches ? [] : array_values(array_unique($data['branch_ids'] ?? []));

        $currentRoleIds = $member->roles()->pluck('roles.id')->all();
        $changedRoleIds = [...array_diff($roleIds, $currentRoleIds), ...array_diff($currentRoleIds, $roleIds)];

        $roles = Role::query()->with('permissions:id,key')->whereIn('id', [...$roleIds, ...$changedRoleIds])->get()->keyBy('id');

        if ($roleIds === [] || count(array_diff($roleIds, $roles->keys()->all())) > 0) {
            throw ValidationException::withMessages(['role_ids' => 'Pilih minimal satu peran yang valid.']);
        }

        // Adding or removing a role is only allowed for roles the actor could
        // hand out themselves.
        foreach ($changedRoleIds as $roleId) {
            $role = $roles->get($roleId);

            if ($role === null || ! $this->authorizer->canAssign($role)) {
                throw ValidationException::withMessages(['role_ids' => 'Anda tidak dapat mengatur salah satu peran tersebut.']);
            }
        }

        $currentBranchIds = $member->branches()->get(['branches.id'])
            ->map(fn (Branch $branch): string => $branch->id)->values()->all();
        $changedBranchIds = [...array_diff($branchIds, $currentBranchIds), ...array_diff($currentBranchIds, $branchIds)];

        if ($allBranches !== $member->all_branches && ! $this->branchAccess->hasAllBranches()) {
            throw ValidationException::withMessages(['all_branches' => 'Anda hanya dapat mengatur akses cabang yang Anda pegang.']);
        }

        if (! $allBranches && $branchIds === []) {
            throw ValidationException::withMessages(['branch_ids' => 'Pilih minimal satu cabang.']);
        }

        if (! $allBranches && ! $this->branchAccess->canAccessAll($changedBranchIds)) {
            throw ValidationException::withMessages(['branch_ids' => 'Ada cabang yang tidak dapat Anda akses.']);
        }

        return DB::transaction(function () use ($member, $roleIds, $allBranches, $branchIds, $data, $roles): TenantUser {
            $member->all_branches = $allBranches;
            $member->status = MembershipStatus::from($data['status']);
            $member->save();

            $member->syncRoles($roleIds);
            $member->syncBranches($branchIds);

            $this->audit->record('member.updated', $member, [
                'name' => $member->user->name,
                'roles' => $roles->only($roleIds)->pluck('name')->values()->all(),
                'all_branches' => $allBranches,
                'status' => $member->status->value,
            ]);

            return $member;
        });
    }
}
