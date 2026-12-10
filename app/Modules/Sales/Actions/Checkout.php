<?php

namespace App\Modules\Sales\Actions;

use App\Models\User;
use App\Modules\Branches\Models\Branch;
use App\Modules\Catalog\Models\Discount;
use App\Modules\Inventory\Actions\SaleStock;
use App\Modules\Restaurant\Support\OrderService;
use App\Modules\Restaurant\Support\ServiceDetails;
use App\Modules\Sales\Models\CashMovement;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\OrderItem;
use App\Modules\Sales\Models\OrderItemModifier;
use App\Modules\Sales\Models\Payment;
use App\Modules\Sales\Support\CartPricer;
use App\Modules\Sales\Support\OrderNumbers;
use App\Modules\Sales\Support\SaleOrigin;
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
        private readonly SaleStock $stock,
        private readonly OrderService $service,
    ) {}

    /**
     * @param  array{client_uuid: string, expected_total: int, tendered: int, card_amount: int, card_reference: string|null, discount_id: string|null, items: list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>}  $data
     * @return array{order: Order, replayed: bool}
     */
    public function handle(User $cashier, Branch $branch, array $data, ?SaleOrigin $origin = null, ?ServiceDetails $service = null): array
    {
        $origin ??= SaleOrigin::live();
        $service ??= new ServiceDetails;

        $existing = $this->existing($cashier, $branch, $data['client_uuid']);

        if ($existing !== null) {
            return ['order' => $existing, 'replayed' => true];
        }

        try {
            return ['order' => DB::transaction(fn (): Order => $this->create($cashier, $branch, $data, $origin, $service)), 'replayed' => false];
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
     * @param  array{client_uuid: string, expected_total: int, tendered: int, card_amount: int, card_reference: string|null, discount_id: string|null, items: list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>}  $data
     */
    private function create(User $cashier, Branch $branch, array $data, SaleOrigin $origin, ServiceDetails $service): Order
    {
        // Offline sales belong to the shift they were made in, which must
        // still be open; live sales to the cashier's open shift.
        $session = CashSession::query()
            ->where('branch_id', $branch->id)
            ->where('opened_by_user_id', $cashier->id)
            ->whereNull('closed_at')
            ->when($origin->session !== null, fn ($query) => $query->whereKey($origin->session?->id))
            ->lockForUpdate()
            ->first();

        if ($session === null) {
            throw ValidationException::withMessages(['cart' => 'Buka shift terlebih dahulu.']);
        }

        $discount = $this->discount($cashier, $data['discount_id']);
        $quote = $this->pricer->quote($data['items'], $branch, $discount);
        $lines = $quote['lines'];
        // An accepted offline conflict keeps what the customer paid; the
        // difference with today's prices is recorded, not hidden.
        $grandTotal = $origin->acceptedTotal ?? $quote['grand_total'];
        $adjustment = $grandTotal - $quote['grand_total'];

        if ($discount !== null && $quote['discount_total'] === 0) {
            throw ValidationException::withMessages([
                'cart' => sprintf('Diskon %s berlaku untuk belanja minimal Rp %s.', $discount->name, number_format($discount->min_subtotal, 0, ',', '.')),
            ]);
        }

        if ($grandTotal <= 0) {
            throw ValidationException::withMessages(['cart' => 'Total transaksi harus lebih dari nol.']);
        }

        if ($origin->acceptedTotal === null && $grandTotal !== $data['expected_total']) {
            throw ValidationException::withMessages([
                'cart' => sprintf('Harga berubah: total sekarang Rp %s. Periksa keranjang lalu bayar lagi.', number_format($grandTotal, 0, ',', '.')),
            ]);
        }

        // Split: a card part (EDC) and the rest in cash.
        $card = $data['card_amount'];

        if ($card > $grandTotal) {
            throw ValidationException::withMessages(['card_amount' => 'Jumlah kartu melebihi total.']);
        }

        if ($card > 0 && $data['card_reference'] === null) {
            throw ValidationException::withMessages(['card_reference' => 'Isi kode approval dari struk EDC.']);
        }

        $cashDue = $grandTotal - $card;

        if ($data['tendered'] < $cashDue) {
            throw ValidationException::withMessages(['tendered' => 'Uang yang diterima kurang dari total.']);
        }

        if ($cashDue === 0 && $data['tendered'] > 0) {
            throw ValidationException::withMessages(['tendered' => 'Seluruh total dibayar dengan kartu; uang tunai tidak perlu diisi.']);
        }

        $change = $data['tendered'] - $cashDue;
        $now = CarbonImmutable::now();
        $soldAt = $origin->soldAt ?? $now;
        $businessDate = OrderNumbers::businessDate($branch, $this->context->requireTenant(), $soldAt);

        $order = new Order;
        $order->branch_id = $branch->id;
        $order->cash_session_id = $session->id;
        $order->number = OrderNumbers::next($branch, $businessDate);
        $order->business_date = $businessDate;
        $order->channel = $origin->isOffline() ? 'pos_offline' : 'pos';
        $order->device_id = $origin->deviceId;
        $order->offline_sold_at = $origin->isOffline() ? $soldAt : null;
        $order->synced_at = $origin->isOffline() ? $now : null;
        $order->adjustment_total = $adjustment;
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
        $order->completed_at = $soldAt;
        $this->service->apply($order, $branch, $session, $service, strict: ! $origin->isOffline());
        $order->save();

        // Stock first, so each line is stored with its cost of goods (order
        // items are append-only).
        $variantIds = array_values(array_unique(array_column($lines, 'product_variant_id')));
        $stockPlan = $this->stock->plan($variantIds);
        $kitchen = $this->service->kitchenVariants($branch, $variantIds);
        $hasKitchenLines = false;

        foreach ($lines as $position => $line) {
            $modifiers = $line['modifiers'];
            unset($line['modifiers']);

            $item = new OrderItem;
            $item->id = $item->newUniqueId();
            $cost = $this->stock->consume($stockPlan, $order, $item->id, $line['product_variant_id'], $line['quantity'], $cashier->id);
            $toKitchen = $kitchen[$line['product_variant_id']] ?? false;
            $hasKitchenLines = $hasKitchenLines || $toKitchen;
            $item->forceFill([...$line, 'order_id' => $order->id, 'position' => $position, 'created_at' => $now, 'cost_amount' => $cost, 'to_kitchen' => $toKitchen]);
            $item->save();

            foreach ($modifiers as $modifier) {
                $snapshot = new OrderItemModifier;
                $snapshot->forceFill([...$modifier, 'order_item_id' => $item->id, 'created_at' => $now]);
                $snapshot->save();
            }
        }

        $this->service->openTicket($order, $branch, $hasKitchenLines);

        if ($card > 0) {
            // Recorded from the EDC slip; the terminal is not connected.
            $payment = new Payment;
            $payment->order_id = $order->id;
            $payment->method = Payment::CARD;
            $payment->status = 'paid';
            $payment->amount = $card;
            $payment->reference = $data['card_reference'];
            $payment->confirmed_via = 'edc_slip';
            $payment->received_by_user_id = $cashier->id;
            $payment->paid_at = $now;
            $payment->save();
        }

        if ($cashDue > 0) {
            $payment = new Payment;
            $payment->order_id = $order->id;
            $payment->method = Payment::CASH;
            $payment->status = 'paid';
            $payment->amount = $cashDue;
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
            $movement->amount = $cashDue;
            $movement->order_id = $order->id;
            $movement->user_id = $cashier->id;
            $movement->save();
        }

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
