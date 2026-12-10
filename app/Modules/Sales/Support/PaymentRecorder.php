<?php

namespace App\Modules\Sales\Support;

use App\Modules\Customers\Support\Loyalty;
use App\Modules\Sales\Models\CashMovement;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\Payment;
use Carbon\CarbonImmutable;
use Illuminate\Validation\ValidationException;

/**
 * Takes the money for an order: an optional part in loyalty points (taken
 * from the customer's balance through the ledger), an optional card part
 * (confirmed from the EDC slip; the terminal is not connected) and the rest
 * in cash, into the cashier's shift. Marks the order completed and paid, and
 * gives the customer points for what was spent.
 *
 * Runs inside the caller's transaction, with the order and shift locked.
 */
final class PaymentRecorder
{
    public function __construct(private readonly Loyalty $loyalty) {}

    public function record(Order $order, CashSession $session, string $cashierId, int $tendered, int $card, ?string $cardReference, ?string $customerId = null, int $points = 0): Order
    {
        $total = $order->grand_total;
        $this->loyalty->attach($order, $customerId);

        $pointsValue = $points > 0 ? $this->loyalty->valueOf($points) : 0;

        if ($pointsValue > $total) {
            throw ValidationException::withMessages(['points' => 'Nilai poin melebihi total. Kurangi poin yang dipakai.']);
        }

        $pointsValue = $this->loyalty->redeem($order, $points, $cashierId);
        $total -= $pointsValue;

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
        $order->paid_total = $order->grand_total;
        $order->change_amount = $change;
        $order->completed_at ??= $now;
        $this->loyalty->earn($order, $pointsValue, $cashierId);
        $order->save();

        if ($pointsValue > 0) {
            $payment = new Payment;
            $payment->order_id = $order->id;
            $payment->method = Payment::POINTS;
            $payment->status = 'paid';
            $payment->amount = $pointsValue;
            $payment->points = $points;
            $payment->confirmed_via = 'loyalty';
            $payment->received_by_user_id = $cashierId;
            $payment->paid_at = $now;
            $payment->save();
        }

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
