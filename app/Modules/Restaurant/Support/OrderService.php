<?php

namespace App\Modules\Restaurant\Support;

use App\Modules\Branches\Models\Branch;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Restaurant\Models\DiningTable;
use App\Modules\Restaurant\Models\KitchenTicket;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The restaurant side of a sale, called from checkout inside its
 * transaction: table and queue number on the order, which lines go to the
 * kitchen, and the kitchen ticket.
 */
final class OrderService
{
    /**
     * Sets service type, table, name and queue number on an unsaved order.
     * Offline sales are not `strict`: a table removed since the sale is
     * dropped instead of refusing a sale that already happened.
     */
    public function apply(Order $order, Branch $branch, ServiceDetails $service, bool $strict = true): void
    {
        $order->service_type = $service->type;
        $order->customer_name = $service->customerName;
        $order->dining_table_id = null;
        $order->table_name = null;

        if ($service->tableId !== null) {
            $table = DiningTable::query()
                ->where('branch_id', $branch->id)
                ->where('is_active', true)
                ->whereKey($service->tableId)
                ->first();

            if ($table === null && $strict) {
                throw ValidationException::withMessages(['table_id' => 'Meja tidak ditemukan di cabang ini. Pilih meja lagi.']);
            }

            $order->dining_table_id = $table?->id;
            $order->table_name = $table?->name;
        }

    }

    /**
     * A queue number for an order on its way to the kitchen. Per shift when
     * the branch says so and a shift is at hand; otherwise per business day.
     */
    public function assignQueueNumber(Order $order, Branch $branch, ?CashSession $session): void
    {
        if (! $branch->queue_enabled || $order->queue_number !== null) {
            return;
        }

        $order->queue_number = $this->nextQueueNumber($branch, $branch->queue_reset === 'shift' && $session !== null
            ? 's:'.$session->id
            : 'd:'.$order->business_date->toDateString());
    }

    /**
     * A QR order confirmed by staff: it gets its queue number and goes to the
     * kitchen now.
     */
    public function confirm(Order $order, Branch $branch, ?CashSession $session, string $userId): void
    {
        $order->confirmed_at = CarbonImmutable::now();
        $order->confirmed_by_user_id = $userId;
        $this->assignQueueNumber($order, $branch, $session);
        $order->save();

        $this->openTicket($order, $branch, $order->items()->where('to_kitchen', true)->exists());
    }

    /**
     * Variant id => whether its product goes to the kitchen.
     *
     * @param  list<string>  $variantIds
     * @return array<string, bool>
     */
    public function kitchenVariants(Branch $branch, array $variantIds): array
    {
        if (! $branch->kitchen_enabled || $variantIds === []) {
            return [];
        }

        return ProductVariant::query()
            ->withTrashed()
            ->whereIn('product_variants.id', $variantIds)
            ->join('products', 'products.id', '=', 'product_variants.product_id')
            ->pluck('products.sends_to_kitchen', 'product_variants.id')
            ->map(fn (mixed $value): bool => (bool) $value)
            ->all();
    }

    /**
     * Opens a ticket when the branch uses the kitchen display and at least
     * one line is for the kitchen.
     */
    public function openTicket(Order $order, Branch $branch, bool $hasKitchenLines): ?KitchenTicket
    {
        if (! $branch->kitchen_enabled || ! $hasKitchenLines) {
            return null;
        }

        $ticket = new KitchenTicket;
        $ticket->branch_id = $branch->id;
        $ticket->order_id = $order->id;
        $ticket->status = 'new';
        $ticket->save();

        return $ticket;
    }

    /**
     * A voided order is taken off the kitchen display unless it was already
     * served.
     */
    public function cancelTicket(Order $order): void
    {
        KitchenTicket::query()
            ->where('order_id', $order->id)
            ->whereIn('status', ['new', 'preparing', 'ready'])
            ->update(['status' => 'cancelled', 'cancelled_at' => CarbonImmutable::now(), 'updated_at' => CarbonImmutable::now()]);
    }

    private function nextQueueNumber(Branch $branch, string $scope): int
    {
        return (int) DB::scalar(<<<'SQL'
            INSERT INTO queue_sequences (tenant_id, branch_id, scope, last_value)
            VALUES (?, ?, ?, 1)
            ON CONFLICT (tenant_id, branch_id, scope)
            DO UPDATE SET last_value = queue_sequences.last_value + 1
            RETURNING last_value
        SQL, [$branch->tenant_id, $branch->id, $scope]);
    }
}
