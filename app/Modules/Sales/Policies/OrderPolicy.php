<?php

namespace App\Modules\Sales\Policies;

use App\Models\User;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Support\BranchScope;

class OrderPolicy
{
    public function __construct(private readonly BranchScope $branches) {}

    public function viewAny(User $user): bool
    {
        return $user->can('order.view');
    }

    public function view(User $user, Order $order): bool
    {
        return $user->can('order.view') && $this->branches->allows($order->branch_id);
    }

    /**
     * Whether the shift is still open is a business rule checked by the
     * action, which explains itself to the user.
     */
    public function void(User $user, Order $order): bool
    {
        return $user->can('order.void') && $this->branches->allows($order->branch_id);
    }

    public function refund(User $user, Order $order): bool
    {
        return $user->can('order.refund') && $this->branches->allows($order->branch_id);
    }
}
