<?php

namespace App\Modules\Sales\Actions;

use App\Models\User;
use App\Modules\Branches\Models\Branch;
use App\Modules\Catalog\Models\Discount;
use App\Modules\Sales\Models\CashMovement;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\OrderItem;
use App\Modules\Sales\Models\OrderItemModifier;
use App\Modules\Sales\Models\Payment;
use App\Modules\Sales\Support\CartPricer;
use App\Modules\Sales\Support\OrderNumbers;
use App\Modules\Tenancy\Support\TenantContext;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * A cash sale, from cart to receipt, in one database transaction.
 *
 * The client sends only what was picked (variant ids, quantities, notes),
 * the cash handed over, and the total it showed. Prices, taxes and totals
 * are computed here from the catalog; the shown total is only compared, so a
 * price change between loading the screen and paying is caught instead of
 * silently charging a different amount.
 *
 * `client_uuid` makes the request idempotent: a retried request (double tap,
 * flaky network) returns the order it already created.
 */
class Checkout
{
    public const MAX_LINES = 200;

    public function __construct(
        private readonly TenantContext $context,
        private readonly CartPricer $pricer,
    ) {}

    /**
     * @param  array{client_uuid: string, expected_total: int, tendered: int, discount_id: string|null, items: list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>}  $data
     * @return array{order: Order, replayed: bool}
     */
    public function handle(User $cashier, Branch $branch, array $data): array
    {
        $existing = $this->existing($cashier, $branch, $data['client_uuid']);

        if ($existing !== null) {
            return ['order' => $existing, 'replayed' => true];
        }

        try {
            return ['order' => DB::transaction(fn (): Order => $this->create($cashier, $branch, $data)), 'replayed' => false];
        } catch (UniqueConstraintViolationException $exception) {
            // Two identical requests raced; the other one won.
            $existing = $this->existing($cashier, $branch, $data['client_uuid']);

            if ($existing === null) {
                throw $exception;
            }

            return ['order' => $existing, 'replayed' => true];
        }
    }

    private function existing(User $cashier, Branch $branch, string $clientUuid): ?Order
    {
        $order = Order::query()->where('client_uuid', $clientUuid)->first();

        if ($order !== null && ($order->cashier_user_id !== $cashier->id || $order->branch_id !== $branch->id)) {
            throw ValidationException::withMessages(['cart' => 'Permintaan transaksi tidak valid. Muat ulang halaman kasir.']);
        }

        return $order;
    }

    /**
     * @param  array{client_uuid: string, expected_total: int, tendered: int, discount_id: string|null, items: list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>}  $data
     */
    private function create(User $cashier, Branch $branch, array $data): Order
    {
        $session = CashSession::query()
            ->where('branch_id', $branch->id)
            ->where('opened_by_user_id', $cashier->id)
            ->whereNull('closed_at')
            ->lockForUpdate()
            ->first();

        if ($session === null) {
            throw ValidationException::withMessages(['cart' => 'Buka shift terlebih dahulu.']);
        }

        $discount = $this->discount($cashier, $data['discount_id']);
        $quote = $this->pricer->quote($data['items'], $branch, $discount);
        $lines = $quote['lines'];
        $grandTotal = $quote['grand_total'];

        if ($discount !== null && $quote['discount_total'] === 0) {
            throw ValidationException::withMessages([
                'cart' => sprintf('Diskon %s berlaku untuk belanja minimal Rp %s.', $discount->name, number_format($discount->min_subtotal, 0, ',', '.')),
            ]);
        }

        if ($grandTotal <= 0) {
            throw ValidationException::withMessages(['cart' => 'Total transaksi harus lebih dari nol.']);
        }

        if ($grandTotal !== $data['expected_total']) {
            throw ValidationException::withMessages([
                'cart' => sprintf('Harga berubah: total sekarang Rp %s. Periksa keranjang lalu bayar lagi.', number_format($grandTotal, 0, ',', '.')),
            ]);
        }

        if ($data['tendered'] < $grandTotal) {
            throw ValidationException::withMessages(['tendered' => 'Uang yang diterima kurang dari total.']);
        }

        $change = $data['tendered'] - $grandTotal;
        $now = CarbonImmutable::now();
        $businessDate = OrderNumbers::businessDate($branch, $this->context->requireTenant(), $now);

        $order = new Order;
        $order->branch_id = $branch->id;
        $order->cash_session_id = $session->id;
        $order->number = OrderNumbers::next($branch, $businessDate);
        $order->business_date = $businessDate;
        $order->channel = 'pos';
        $order->status = Order::STATUS_COMPLETED;
        $order->payment_status = Order::PAYMENT_PAID;
        $order->subtotal = $quote['subtotal'];
        $order->discount_total = $quote['discount_total'];
        $order->service_charge_bp = $quote['service_charge_bp'];
        $order->service_charge_total = $quote['service_charge_total'];
        $order->tax_total = $quote['tax_total'];
        $order->discount_id = $discount?->id;
        $order->discount_name = $discount?->name;
        $order->discount_type = $discount?->type;
        $order->discount_value = $discount?->value;
        $order->grand_total = $grandTotal;
        $order->paid_total = $grandTotal;
        $order->change_amount = $change;
        $order->items_count = array_sum(array_column($lines, 'quantity'));
        $order->client_uuid = $data['client_uuid'];
        $order->cashier_user_id = $cashier->id;
        $order->completed_at = $now;
        $order->save();

        foreach ($lines as $position => $line) {
            $modifiers = $line['modifiers'];
            unset($line['modifiers']);

            $item = new OrderItem;
            $item->forceFill([...$line, 'order_id' => $order->id, 'position' => $position, 'created_at' => $now]);
            $item->save();

            foreach ($modifiers as $modifier) {
                $snapshot = new OrderItemModifier;
                $snapshot->forceFill([...$modifier, 'order_item_id' => $item->id, 'created_at' => $now]);
                $snapshot->save();
            }
        }

        $payment = new Payment;
        $payment->order_id = $order->id;
        $payment->method = 'cash';
        $payment->status = 'paid';
        $payment->amount = $grandTotal;
        $payment->tendered = $data['tendered'];
        $payment->change_amount = $change;
        $payment->confirmed_via = 'cashier';
        $payment->received_by_user_id = $cashier->id;
        $payment->paid_at = $now;
        $payment->save();

        // Net cash into the drawer: what was handed over minus the change.
        $movement = new CashMovement;
        $movement->cash_session_id = $session->id;
        $movement->type = 'sale';
        $movement->amount = $grandTotal;
        $movement->order_id = $order->id;
        $movement->user_id = $cashier->id;
        $movement->save();

        return $order;
    }

    /**
     * A discount may only be applied with `discount.apply`, and only while it
     * is active and inside its schedule.
     */
    private function discount(User $cashier, ?string $discountId): ?Discount
    {
        if ($discountId === null) {
            return null;
        }

        if (! $cashier->can('discount.apply')) {
            throw ValidationException::withMessages(['cart' => 'Anda tidak memiliki izin memberi diskon.']);
        }

        $discount = Discount::query()->find($discountId);

        if ($discount === null || ! $discount->isAvailableAt(CarbonImmutable::now())) {
            throw ValidationException::withMessages(['cart' => 'Diskon tidak berlaku saat ini. Hapus diskon lalu bayar lagi.']);
        }

        return $discount;
    }
}
