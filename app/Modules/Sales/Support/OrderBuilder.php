<?php

namespace App\Modules\Sales\Support;

use App\Modules\Branches\Models\Branch;
use App\Modules\Catalog\Models\Discount;
use App\Modules\Inventory\Actions\SaleStock;
use App\Modules\Restaurant\Support\OrderService;
use App\Modules\Restaurant\Support\ServiceDetails;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\OrderItem;
use App\Modules\Sales\Models\OrderItemModifier;
use App\Modules\Tenancy\Support\TenantContext;
use Carbon\CarbonImmutable;
use Illuminate\Validation\ValidationException;

/**
 * Turns picked items into a priced order with its lines, stock movements,
 * table, queue number and kitchen ticket. Payment is not part of it: a sale
 * at the till is paid at once (PaymentRecorder), a bill or a QR order later.
 *
 * Runs inside the caller's transaction.
 */
final class OrderBuilder
{
    public function __construct(
        private readonly TenantContext $context,
        private readonly CartPricer $pricer,
        private readonly SaleStock $stock,
        private readonly OrderService $service,
    ) {}

    /**
     * @param  list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>  $items
     * @param  'pos'|'pos_offline'|'qr'  $channel
     * @param  ?int  $expectedTotal  the total the client showed; null skips the comparison
     * @param  ?int  $acceptedTotal  an accepted offline conflict keeps what the customer paid
     * @param  ?CashSession  $session  the shift, for a sale paid at once and for queue numbers per shift
     * @param  bool  $open  placed now, paid later
     * @param  bool  $confirmed  false for a QR order waiting for staff (no queue number, no ticket yet)
     */
    public function build(
        Branch $branch,
        array $items,
        ?Discount $discount,
        string $clientUuid,
        string $channel,
        ?int $expectedTotal,
        ServiceDetails $service,
        ?string $placedBy,
        ?CashSession $session = null,
        bool $open = false,
        bool $confirmed = true,
        ?int $acceptedTotal = null,
        ?CarbonImmutable $soldAt = null,
        ?string $deviceId = null,
        ?string $publicRef = null,
    ): Order {
        $quote = $this->pricer->quote($items, $branch, $discount);
        $lines = $quote['lines'];
        // The difference with today's prices is recorded, not hidden.
        $grandTotal = $acceptedTotal ?? $quote['grand_total'];

        if ($discount !== null && $quote['discount_total'] === 0) {
            throw ValidationException::withMessages([
                'cart' => sprintf('Diskon %s berlaku untuk belanja minimal Rp %s.', $discount->name, number_format($discount->min_subtotal, 0, ',', '.')),
            ]);
        }

        if ($grandTotal <= 0) {
            throw ValidationException::withMessages(['cart' => 'Total transaksi harus lebih dari nol.']);
        }

        if ($acceptedTotal === null && $expectedTotal !== null && $grandTotal !== $expectedTotal) {
            throw ValidationException::withMessages([
                'cart' => sprintf('Harga berubah: total sekarang Rp %s. Periksa keranjang lalu bayar lagi.', number_format($grandTotal, 0, ',', '.')),
            ]);
        }

        $now = CarbonImmutable::now();
        $soldAt ??= $now;
        $offline = $channel === 'pos_offline';
        $businessDate = OrderNumbers::businessDate($branch, $this->context->requireTenant(), $soldAt);

        $order = new Order;
        $order->branch_id = $branch->id;
        $order->cash_session_id = $open ? null : $session?->id;
        $order->number = OrderNumbers::next($branch, $businessDate);
        $order->business_date = $businessDate;
        $order->channel = $channel;
        $order->device_id = $deviceId;
        $order->offline_sold_at = $offline ? $soldAt : null;
        $order->synced_at = $offline ? $now : null;
        $order->adjustment_total = $grandTotal - $quote['grand_total'];
        $order->status = $open ? Order::STATUS_OPEN : Order::STATUS_COMPLETED;
        $order->payment_status = Order::PAYMENT_UNPAID;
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
        $order->paid_total = 0;
        $order->change_amount = 0;
        $order->items_count = array_sum(array_column($lines, 'quantity'));
        $order->client_uuid = $clientUuid;
        $order->public_ref = $publicRef;
        $order->placed_by_user_id = $placedBy;
        // A sale paid at once is completed by its cashier at the time of sale.
        $order->cashier_user_id = $open ? null : $placedBy;
        $order->completed_at = $open ? null : $soldAt;
        $order->confirmed_at = $confirmed ? $now : null;
        $order->confirmed_by_user_id = $confirmed ? $placedBy : null;
        $this->service->apply($order, $branch, $service, strict: ! $offline);

        if ($confirmed) {
            $this->service->assignQueueNumber($order, $branch, $session);
        }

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
            $cost = $this->stock->consume($stockPlan, $order, $item->id, $line['product_variant_id'], $line['quantity'], $placedBy);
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

        if ($confirmed) {
            $this->service->openTicket($order, $branch, $hasKitchenLines);
        }

        return $order;
    }
}
