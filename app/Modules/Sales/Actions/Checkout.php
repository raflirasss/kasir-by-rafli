<?php

namespace App\Modules\Sales\Actions;

use App\Models\User;
use App\Modules\Branches\Models\Branch;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Sales\Models\CashMovement;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\OrderItem;
use App\Modules\Sales\Models\Payment;
use App\Modules\Sales\Support\LineTotals;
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

    public function __construct(private readonly TenantContext $context) {}

    /**
     * @param  array{client_uuid: string, expected_total: int, tendered: int, items: list<array{variant_id: string, quantity: int, note: string|null}>}  $data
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
     * @param  array{client_uuid: string, expected_total: int, tendered: int, items: list<array{variant_id: string, quantity: int, note: string|null}>}  $data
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

        $lines = $this->priceLines($data['items']);

        $subtotal = array_sum(array_column($lines, 'line_subtotal'));
        $taxTotal = array_sum(array_column($lines, 'tax_amount'));
        $grandTotal = array_sum(array_column($lines, 'line_total'));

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
        $order->subtotal = $subtotal;
        $order->tax_total = $taxTotal;
        $order->grand_total = $grandTotal;
        $order->paid_total = $grandTotal;
        $order->change_amount = $change;
        $order->items_count = array_sum(array_column($lines, 'quantity'));
        $order->client_uuid = $data['client_uuid'];
        $order->cashier_user_id = $cashier->id;
        $order->completed_at = $now;
        $order->save();

        foreach ($lines as $position => $line) {
            $item = new OrderItem;
            $item->forceFill([...$line, 'order_id' => $order->id, 'position' => $position, 'created_at' => $now]);
            $item->save();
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
     * @param  list<array{variant_id: string, quantity: int, note: string|null}>  $items
     * @return list<array<string, mixed>>
     */
    private function priceLines(array $items): array
    {
        $variants = ProductVariant::query()
            ->with(['product' => fn ($query) => $query->with('taxRate')])
            ->whereIn('id', array_unique(array_column($items, 'variant_id')))
            ->get()
            ->keyBy('id');

        $lines = [];

        foreach ($items as $item) {
            $variant = $variants->get($item['variant_id']);
            // `product` is null when the product was archived (soft-deleted).
            $product = $variant?->product;

            if ($variant === null || $product === null || ! $product->is_active) {
                throw ValidationException::withMessages(['cart' => 'Ada produk yang sudah tidak dijual. Hapus dari keranjang.']);
            }

            $tax = $product->taxRate;
            $totals = LineTotals::compute($variant->price, $item['quantity'], $tax->rate_bp ?? 0, $tax->is_inclusive ?? false);

            $lines[] = [
                'product_id' => $product->id,
                'product_variant_id' => $variant->id,
                'product_name' => $product->name,
                'variant_name' => $variant->name,
                'sku' => $variant->sku,
                'unit_price' => $variant->price,
                'unit_cost' => $variant->cost,
                'quantity' => $item['quantity'],
                'tax_name' => $tax?->name,
                'tax_rate_bp' => $tax->rate_bp ?? 0,
                'tax_inclusive' => $tax->is_inclusive ?? false,
                'line_subtotal' => $totals->subtotal,
                'tax_amount' => $totals->tax,
                'line_total' => $totals->total,
                'note' => $item['note'],
            ];
        }

        return $lines;
    }
}
