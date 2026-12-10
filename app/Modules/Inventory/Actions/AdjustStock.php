<?php

namespace App\Modules\Inventory\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Inventory\Models\StockMovement;
use App\Modules\Inventory\Support\Quantity;
use App\Modules\Inventory\Support\StockLedger;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * A manual change of stock with a reason: stock that arrived outside a
 * purchase (opening stock, a gift), stock that went (wastage), or a
 * correction. Taking out more than is there is refused; sales are the only
 * movements allowed to drive a balance below zero.
 */
final class AdjustStock
{
    public function __construct(
        private readonly StockLedger $ledger,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  'in'|'out'  $direction
     * @param  'adjustment'|'wastage'  $type
     */
    public function handle(InventoryItem $item, string $branchId, string $direction, string $type, string $quantity, ?int $unitCost, string $reason, User $user): StockMovement
    {
        if ($type === 'wastage' && $direction === 'in') {
            throw ValidationException::withMessages(['direction' => 'Barang rusak hanya bisa mengurangi stok.']);
        }

        return DB::transaction(function () use ($item, $branchId, $direction, $type, $quantity, $unitCost, $reason, $user): StockMovement {
            $current = $this->ledger->lockedQuantity($branchId, $item->id);

            if ($direction === 'out' && Quantity::compare($quantity, $current) > 0) {
                throw ValidationException::withMessages([
                    'quantity' => sprintf('Stok saat ini hanya %s %s.', rtrim(rtrim($current, '0'), '.'), InventoryItem::UNITS[$item->unit] ?? $item->unit),
                ]);
            }

            $costTotal = $direction === 'in' && $unitCost !== null
                ? Quantity::value($quantity, (string) $unitCost)
                : null;

            $movement = $this->ledger->post($branchId, $item->id, $type, $direction === 'out' ? Quantity::negate($quantity) : $quantity, [
                'cost_total' => $costTotal,
                'source_type' => 'manual',
                'reason' => $reason,
                'user_id' => $user->id,
            ]);

            $this->audit->record($type === 'wastage' ? 'stock.wasted' : 'stock.adjusted', $item, [
                'name' => $item->name,
                'quantity' => $movement->quantity,
                'reason' => $reason,
            ], $branchId);

            return $movement;
        });
    }
}
