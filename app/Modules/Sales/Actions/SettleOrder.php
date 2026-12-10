<?php

namespace App\Modules\Sales\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Support\PaymentRecorder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Pays an open bill at the till, into the cashier's open shift, for the
 * total fixed when the order was placed. The order is locked first, so a
 * bill can be paid once only.
 */
final class SettleOrder
{
    public function __construct(
        private readonly PaymentRecorder $payments,
        private readonly AuditLogger $audit,
    ) {}

    public function handle(Order $order, User $cashier, Branch $branch, int $tendered, int $card, ?string $cardReference, ?string $customerId = null, int $points = 0): Order
    {
        return DB::transaction(function () use ($order, $cashier, $branch, $tendered, $card, $cardReference, $customerId, $points): Order {
            $locked = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if ($locked->branch_id !== $branch->id) {
                throw ValidationException::withMessages(['order' => 'Pesanan ini milik cabang lain.']);
            }

            if (! $locked->isOpen()) {
                throw ValidationException::withMessages(['order' => 'Pesanan ini sudah dibayar atau dibatalkan.']);
            }

            if ($locked->confirmed_at === null) {
                throw ValidationException::withMessages(['order' => 'Konfirmasi pesanan QR ini dulu sebelum dibayar.']);
            }

            $session = CashSession::query()
                ->where('branch_id', $branch->id)
                ->where('opened_by_user_id', $cashier->id)
                ->whereNull('closed_at')
                ->lockForUpdate()
                ->first();

            if ($session === null) {
                throw ValidationException::withMessages(['order' => 'Buka shift terlebih dahulu.']);
            }

            $this->payments->record($locked, $session, $cashier->id, $tendered, $card, $cardReference, $customerId, $points);

            $this->audit->record('order.settled', $locked, ['name' => $locked->number, 'amount' => $locked->grand_total], $branch->id);

            return $locked;
        });
    }
}
