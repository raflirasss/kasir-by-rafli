<?php

namespace App\Modules\Team\Policies;

use App\Models\User;
use App\Modules\Tenancy\Models\TenantUser;

class MemberPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('member.view');
    }

    public function update(User $user, TenantUser $member): bool
    {
        return ! $member->is_owner && $member->user_id !== $user->id && $user->can('member.manage');
    }

    public function delete(User $user, TenantUser $member): bool
    {
        return $this->update($user, $member);
    }
}
