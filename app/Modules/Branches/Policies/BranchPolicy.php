<?php

namespace App\Modules\Branches\Policies;

use App\Models\User;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchAccess;

class BranchPolicy
{
    public function __construct(private readonly BranchAccess $access) {}

    public function viewAny(User $user): bool
    {
        return $user->can('branch.view');
    }

    public function create(User $user): bool
    {
        return $user->can('branch.manage');
    }

    /**
     * Managing a branch needs the permission *and* access to that branch.
     */
    public function update(User $user, Branch $branch): bool
    {
        return $user->can('branch.manage') && $this->access->canAccess($branch);
    }

    public function delete(User $user, Branch $branch): bool
    {
        return $this->update($user, $branch);
    }
}
