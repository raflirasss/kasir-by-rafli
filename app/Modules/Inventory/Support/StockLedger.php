<?php

namespace App\Modules\Inventory\Support;

use App\Modules\Inventory\Models\StockBalance;
use App\Modules\Inventory\Models\StockMovement;
use Carbon\CarbonImmutable;

/**
 * The only way stock changes: append a movement. The database trigger
 * updates the balance, values outgoing stock at the moving average and
 * fills `cost_total` and `balance_after`, which are read back here.
 */
final class StockLedger
{
    /**
     * @param  array{cost_total?: int|null, order_id?: string|null, order_item_id?: string|null, source_type?: string|null, source_id?: string|null, reason?: string|null, user_id?: string|null}  $context
     */
    public function post(string $branchId, string $itemId, string $type, string $quantity, array $context = []): StockMovement
    {
        $movement = new StockMovement;
        $movement->branch_id = $branchId;
        $movement->inventory_item_id = $itemId;
        $movement->type = $type;
        $movement->quantity = Quantity::normalize($quantity);
        $movement->cost_total = $context['cost_total'] ?? null;
        $movement->order_id = $context['order_id'] ?? null;
        $movement->order_item_id = $context['order_item_id'] ?? null;
        $movement->source_type = $context['source_type'] ?? null;
        $movement->source_id = $context['source_id'] ?? null;
        $movement->reason = $context['reason'] ?? null;
        $movement->user_id = $context['user_id'] ?? null;
        $movement->created_at = CarbonImmutable::now();
        $movement->save();

        // Values set by the trigger.
        $written = StockMovement::query()->whereKey($movement->id)->firstOrFail(['cost_total', 'balance_after']);
        $movement->setRawAttributes([...$movement->getAttributes(), 'cost_total' => $written->cost_total, 'balance_after' => $written->balance_after], true);

        return $movement;
    }

    /**
     * Current quantity, locking the balance row until the transaction ends so
     * a check (enough stock?) and the movement that follows cannot race.
     */
    public function lockedQuantity(string $branchId, string $itemId): string
    {
        $balance = StockBalance::query()
            ->where('branch_id', $branchId)
            ->where('inventory_item_id', $itemId)
            ->lockForUpdate()
            ->first();

        return $balance === null ? Quantity::normalize(0) : $balance->quantity;
    }
}
