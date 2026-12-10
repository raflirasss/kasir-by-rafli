<?php

namespace App\Modules\Sales\Support;

use App\Modules\Sales\Models\CashMovement;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\Payment;
use Carbon\CarbonImmutable;
use Illuminate\Validation\ValidationException;

/**
 * Takes the money for an order: an optional card part (confirmed from the
 * EDC slip; the terminal is not connected) and the rest in cash, into the
 * cashier's shift. Marks the order completed and paid.
 *
 * Runs inside the caller's transaction, with the order and shift locked.
 */
final class PaymentRecorder
{
    public function record(Order $order, CashSession $session, string $cashierId, int $tendered, int $card, ?string $cardReference): Order
    {
        $total = $order->grand_total;

        if ($card > $total) {
            throw ValidationException::withMessages(['card_amount' => 'Jumlah kartu melebihi total.']);
        }

        if ($card > 0 && $cardReference === null) {
            throw ValidationException::withMessages(['card_reference' => 'Isi kode approval dari struk EDC.']);
        }

        $cashDue = $total - $card;

        if ($tendered < $cashDue) {
            throw ValidationException::withMessages(['tendered' => 'Uang yang diterima kurang dari total.']);
        }

        if ($cashDue === 0 && $tendered > 0) {
            throw ValidationException::withMessages(['tendered' => 'Seluruh total dibayar dengan kartu; uang tunai tidak perlu diisi.']);
        }

        $change = $tendered - $cashDue;
        $now = CarbonImmutable::now();

        $order->status = Order::STATUS_COMPLETED;
        $order->payment_status = Order::PAYMENT_PAID;
        $order->cash_session_id = $session->id;
        $order->cashier_user_id = $cashierId;
        $order->paid_total = $total;
        $order->change_amount = $change;
        $order->completed_at ??= $now;
        $order->save();

        if ($card > 0) {
            $payment = new Payment;
            $payment->order_id = $order->id;
            $payment->method = Payment::CARD;
            $payment->status = 'paid';
            $payment->amount = $card;
            $payment->reference = $cardReference;
            $payment->confirmed_via = 'edc_slip';
            $payment->received_by_user_id = $cashierId;
            $payment->paid_at = $now;
            $payment->save();
        }

        if ($cashDue > 0) {
            $payment = new Payment;
            $payment->order_id = $order->id;
            $payment->method = Payment::CASH;
            $payment->status = 'paid';
            $payment->amount = $cashDue;
            $payment->tendered = $tendered;
            $payment->change_amount = $change;
            $payment->confirmed_via = 'cashier';
            $payment->received_by_user_id = $cashierId;
            $payment->paid_at = $now;
            $payment->save();

            // Net cash into the drawer: what was handed over minus the change.
            $movement = new CashMovement;
            $movement->cash_session_id = $session->id;
            $movement->type = 'sale';
            $movement->amount = $cashDue;
            $movement->order_id = $order->id;
            $movement->user_id = $cashierId;
            $movement->save();
        }

        return $order;
    }
}
