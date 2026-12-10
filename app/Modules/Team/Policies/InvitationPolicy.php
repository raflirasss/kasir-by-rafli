<?php

namespace App\Modules\Team\Policies;

use App\Models\User;
use App\Modules\Team\Models\Invitation;

class InvitationPolicy
{
    public function create(User $user): bool
    {
        return $user->can('member.invite');
    }

    public function delete(User $user, Invitation $invitation): bool
    {
        return $user->can('member.invite');
    }
}
