<?php

namespace App\Modules\Access\Policies;

use App\Models\User;
use App\Modules\Access\Models\Role;

class RolePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('role.view');
    }

    public function create(User $user): bool
    {
        return $user->can('role.manage');
    }

    public function update(User $user, Role $role): bool
    {
        return ! $role->grants_all && $user->can('role.manage');
    }

    public function delete(User $user, Role $role): bool
    {
        return ! $role->is_system && $user->can('role.manage');
    }
}
