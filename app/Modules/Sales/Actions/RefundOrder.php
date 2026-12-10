<?php

namespace App\Modules\Sales\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Customers\Support\Loyalty;
use App\Modules\Inventory\Actions\SaleStock;
use App\Modules\Sales\Models\CashMovement;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\Payment;
use App\Modules\Sales\Models\Refund;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Full refund of a completed sale whose shift is already closed (a sale in an
 * open shift is voided instead).
 *
 * - The cash part is paid out of the refunding user's own open shift in the
 *   order's branch, as a negative `refund` movement; it cannot exceed what
 *   that drawer should hold.
 * - The card part is refunded on the EDC terminal; its reference is recorded.
 * - A part paid with points goes back to the customer as points; points the
 *   sale earned are taken back.
 *
 * The order stays `completed` (it happened) and its payment status becomes
 * `refunded`. Nothing is edited away.
 */
class RefundOrder
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly SaleStock $stock,
        private readonly Loyalty $loyalty,
    ) {}

    public function handle(Order $order, User $user, string $reason, ?string $cardReference, bool $restock = false): Refund
    {
        try {
            return DB::transaction(fn (): Refund => $this->refund($order, $user, $reason, $cardReference, $restock));
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['reason' => 'Transaksi ini sudah di-refund.']);
        }
    }

    private function refund(Order $order, User $user, string $reason, ?string $cardReference, bool $restock): Refund
    {
        $locked = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

        if ($locked->status !== Order::STATUS_COMPLETED || $locked->payment_status !== Order::PAYMENT_PAID) {
            throw ValidationException::withMessages(['reason' => 'Hanya transaksi yang selesai dan lunas yang bisa di-refund.']);
        }

        $orderShift = $locked->cash_session_id === null ? null : CashSession::query()->find($locked->cash_session_id);

        if ($orderShift?->isOpen() === true) {
            throw ValidationException::withMessages(['reason' => 'Shift transaksi ini masih buka. Gunakan pembatalan.']);
        }

        $payments = Payment::query()->where('order_id', $locked->id)->where('status', 'paid')->get();
        $cash = (int) $payments->where('method', Payment::CASH)->sum('amount');
        $card = (int) $payments->where('method', Payment::CARD)->sum('amount');
        $points = (int) $payments->where('method', Payment::POINTS)->sum('amount');

        if ($card > 0 && $cardReference === null) {
            throw ValidationException::withMessages(['card_reference' => 'Isi kode refund dari mesin EDC untuk bagian kartu.']);
        }

        $drawer = null;

        if ($cash > 0) {
            $drawer = CashSession::query()
                ->where('branch_id', $locked->branch_id)
                ->where('opened_by_user_id', $user->id)
                ->whereNull('closed_at')
                ->lockForUpdate()
                ->first();

            if ($drawer === null) {
                throw ValidationException::withMessages(['reason' => 'Buka shift di cabang transaksi ini dulu: uang tunai refund keluar dari laci Anda.']);
            }

            if ($drawer->expectedCash() < $cash) {
                throw ValidationException::withMessages(['reason' => 'Uang di laci shift Anda tidak cukup untuk refund tunai ini.']);
            }
        }

        $now = now()->toImmutable();

        $refund = new Refund;
        $refund->order_id = $locked->id;
        $refund->branch_id = $locked->branch_id;
        $refund->cash_session_id = $drawer?->id;
        $refund->amount = $cash + $card + $points;
        $refund->points_amount = $points;
        $refund->cash_amount = $cash;
        $refund->card_amount = $card;
        $refund->card_reference = $card > 0 ? $cardReference : null;
        $refund->reason = $reason;
        $refund->refunded_by_user_id = $user->id;
        $refund->restocked = $restock;
        $refund->created_at = $now;
        $refund->save();

        if ($drawer !== null) {
            $movement = new CashMovement;
            $movement->cash_session_id = $drawer->id;
            $movement->type = 'refund';
            $movement->amount = -$cash;
            $movement->order_id = $locked->id;
            $movement->reason = $reason;
            $movement->user_id = $user->id;
            $movement->save();
        }

        Payment::query()->where('order_id', $locked->id)->where('status', 'paid')
            ->update(['status' => 'refunded', 'refunded_at' => $now]);

        $locked->payment_status = Order::PAYMENT_REFUNDED;
        $locked->save();

        $this->loyalty->reverse($locked, $user->id);

        // Goods that came back unused can be sold again; food usually cannot.
        if ($restock) {
            $this->stock->giveBack($locked, 'refund', $user->id, $reason);
        }

        $this->audit->record('order.refunded', $locked, [
            'name' => $locked->number,
            'amount' => $refund->amount,
            'cash' => $cash,
            'card' => $card,
            'points' => $points,
            'reason' => $reason,
            'restocked' => $restock,
        ], $locked->branch_id);

        return $refund;
    }
}
