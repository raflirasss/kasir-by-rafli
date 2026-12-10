<?php

namespace App\Modules\Sales\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Customers\Support\Loyalty;
use App\Modules\Inventory\Actions\SaleStock;
use App\Modules\Restaurant\Support\OrderService;
use App\Modules\Sales\Models\CashMovement;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\Payment;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Cancel a sale while its shift is still open: the cash part goes back to
 * the customer as a negative movement in the shift's ledger; a card part must
 * also be voided on the EDC terminal (the UI says so).
 *
 * Nothing is edited away: the order keeps its lines and totals and is marked
 * voided; the payment is marked refunded. After the shift is closed the money
 * has been counted, so a void is no longer possible; use RefundOrder.
 */
class VoidOrder
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly SaleStock $stock,
        private readonly OrderService $service,
        private readonly Loyalty $loyalty,
    ) {}

    public function handle(Order $order, User $user, string $reason): Order
    {
        return DB::transaction(function () use ($order, $user, $reason): Order {
            $locked = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if ($locked->isVoided()) {
                throw ValidationException::withMessages(['reason' => 'Transaksi ini sudah dibatalkan.']);
            }

            $session = $locked->cash_session_id === null
                ? null
                : CashSession::query()->whereKey($locked->cash_session_id)->lockForUpdate()->first();

            if ($session === null || ! $session->isOpen()) {
                throw ValidationException::withMessages(['reason' => 'Shift transaksi ini sudah ditutup, jadi transaksi tidak bisa dibatalkan.']);
            }

            $now = now();

            $locked->status = Order::STATUS_VOIDED;
            $locked->payment_status = Order::PAYMENT_REFUNDED;
            $locked->voided_at = $now->toImmutable();
            $locked->voided_by_user_id = $user->id;
            $locked->void_reason = $reason;
            $locked->save();

            $cash = (int) Payment::query()->where('order_id', $locked->id)->where('status', 'paid')
                ->where('method', Payment::CASH)->sum('amount');

            Payment::query()->where('order_id', $locked->id)->where('status', 'paid')
                ->update(['status' => 'refunded', 'refunded_at' => $now]);

            if ($cash > 0) {
                $movement = new CashMovement;
                $movement->cash_session_id = $session->id;
                $movement->type = 'void';
                $movement->amount = -$cash;
                $movement->order_id = $locked->id;
                $movement->reason = $reason;
                $movement->user_id = $user->id;
                $movement->save();
            }

            // Points used come back; points earned are taken back.
            $this->loyalty->reverse($locked, $user->id);

            // The sale did not happen: its stock comes back.
            $this->stock->giveBack($locked, 'void', $user->id, $reason);
            $this->service->cancelTicket($locked);

            $this->audit->record('order.voided', $locked, [
                'name' => $locked->number,
                'amount' => $locked->grand_total,
                'reason' => $reason,
            ], $locked->branch_id);

            return $locked;
        });
    }
}
