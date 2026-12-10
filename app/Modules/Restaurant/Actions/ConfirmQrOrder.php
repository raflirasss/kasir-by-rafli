<?php

namespace App\Modules\Restaurant\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Restaurant\Support\OrderService;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Staff accept an order a guest placed from a table's QR code. Only then does
 * it get a queue number and reach the kitchen, so a prank order from a table
 * costs nothing but a tap on "Tolak".
 */
final class ConfirmQrOrder
{
    public function __construct(
        private readonly OrderService $service,
        private readonly AuditLogger $audit,
    ) {}

    public function handle(Order $order, User $user, Branch $branch): Order
    {
        return DB::transaction(function () use ($order, $user, $branch): Order {
            $locked = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if ($locked->branch_id !== $branch->id) {
                throw ValidationException::withMessages(['order' => 'Pesanan ini milik cabang lain.']);
            }

            if (! $locked->isOpen() || $locked->confirmed_at !== null) {
                throw ValidationException::withMessages(['order' => 'Pesanan ini sudah dikonfirmasi atau dibatalkan.']);
            }

            $session = CashSession::query()
                ->where('branch_id', $branch->id)
                ->where('opened_by_user_id', $user->id)
                ->whereNull('closed_at')
                ->first();

            $this->service->confirm($locked, $branch, $session, $user->id);

            $this->audit->record('qr_order.confirmed', $locked, ['name' => $locked->number, 'table' => $locked->table_name], $branch->id);

            return $locked;
        });
    }
}
