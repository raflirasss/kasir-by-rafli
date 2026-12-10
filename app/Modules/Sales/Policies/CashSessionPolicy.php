<?php

namespace App\Modules\Sales\Policies;

use App\Models\User;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Support\BranchScope;

class CashSessionPolicy
{
    public function __construct(private readonly BranchScope $branches) {}

    public function viewAny(User $user): bool
    {
        return $user->can('pos.use') || $user->can('shift.view');
    }

    /**
     * A cashier sees their own shifts; `shift.view` sees everyone's in the
     * branches the member may access.
     */
    public function view(User $user, CashSession $session): bool
    {
        if (! $this->branches->allows($session->branch_id)) {
            return false;
        }

        return $session->opened_by_user_id === $user->id
            ? $user->can('pos.use') || $user->can('shift.view')
            : $user->can('shift.view');
    }

    /**
     * Cash in/out and closing: only the cashier who owns the drawer.
     */
    public function operate(User $user, CashSession $session): bool
    {
        return $session->opened_by_user_id === $user->id
            && $user->can('pos.use')
            && $this->branches->allows($session->branch_id);
    }

    /**
     * Closing: the cashier, or someone with `shift.manage` in that branch
     * (a shift left open by a cashier who went home).
     */
    public function close(User $user, CashSession $session): bool
    {
        return $this->operate($user, $session)
            || ($user->can('shift.manage') && $this->branches->allows($session->branch_id));
    }
}
