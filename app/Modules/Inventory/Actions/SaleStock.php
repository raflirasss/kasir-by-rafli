<?php

namespace App\Modules\Inventory\Actions;

use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Inventory\Models\RecipeLine;
use App\Modules\Inventory\Models\StockMovement;
use App\Modules\Inventory\Support\Quantity;
use App\Modules\Inventory\Support\StockLedger;
use App\Modules\Sales\Models\Order;

/**
 * Stock taken by sales, and given back by voids and refunds.
 *
 * A sold variant uses stock in two ways: directly, if the variant itself is
 * an inventory item, and through its recipe (ingredients per unit). Sales
 * never wait for stock: a balance may go below zero, which the stock page
 * shows, rather than stopping a customer at the till.
 */
final class SaleStock
{
    public function __construct(private readonly StockLedger $ledger) {}

    /**
     * What each variant consumes per sold unit.
     *
     * @param  list<string>  $variantIds
     * @return array<string, list<array{item: string, per_unit: string}>>
     */
    public function plan(array $variantIds): array
    {
        if ($variantIds === []) {
            return [];
        }

        $plan = [];

        foreach (InventoryItem::query()->whereIn('product_variant_id', $variantIds)->get(['id', 'product_variant_id']) as $item) {
            $plan[(string) $item->product_variant_id][] = ['item' => $item->id, 'per_unit' => Quantity::normalize(1)];
        }

        $recipes = RecipeLine::query()
            ->whereIn('product_variant_id', $variantIds)
            ->whereHas('item', fn ($query) => $query->whereNull('deleted_at'))
            ->orderBy('id')
            ->get(['product_variant_id', 'inventory_item_id', 'quantity']);

        foreach ($recipes as $line) {
            $plan[$line->product_variant_id][] = ['item' => $line->inventory_item_id, 'per_unit' => $line->quantity];
        }

        return $plan;
    }

    /**
     * Post the movements for one sold line. Returns its cost of goods, or
     * null when nothing it uses is tracked.
     *
     * @param  array<string, list<array{item: string, per_unit: string}>>  $plan
     */
    public function consume(array $plan, Order $order, string $orderItemId, string $variantId, int $quantity, ?string $userId): ?int
    {
        $uses = $plan[$variantId] ?? [];

        if ($uses === []) {
            return null;
        }

        $cost = 0;

        foreach ($uses as $use) {
            $movement = $this->ledger->post($order->branch_id, $use['item'], 'sale', Quantity::negate(Quantity::mul($use['per_unit'], (string) $quantity)), [
                'order_id' => $order->id,
                'order_item_id' => $orderItemId,
                'source_type' => 'order',
                'source_id' => $order->id,
                'user_id' => $userId,
            ]);
            $cost += $movement->cost_total ?? 0;
        }

        return $cost;
    }

    /**
     * Put back what a sale took, at the value it left with.
     *
     * @param  'void'|'refund'  $type
     */
    public function giveBack(Order $order, string $type, ?string $userId, string $reason): void
    {
        $taken = StockMovement::query()
            ->where('order_id', $order->id)
            ->where('type', 'sale')
            ->orderBy('created_at')
            ->orderBy('id')
            ->get();

        foreach ($taken as $movement) {
            $this->ledger->post($movement->branch_id, $movement->inventory_item_id, $type, Quantity::negate($movement->quantity), [
                'cost_total' => $movement->cost_total,
                'order_id' => $order->id,
                'order_item_id' => $movement->order_item_id,
                'source_type' => 'order',
                'source_id' => $order->id,
                'reason' => mb_substr($reason, 0, 255),
                'user_id' => $userId,
            ]);
        }
    }
}
