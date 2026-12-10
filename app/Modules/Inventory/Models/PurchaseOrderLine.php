<?php

namespace App\Modules\Inventory\Models;

use App\Modules\Inventory\Support\Quantity;
use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property string $id
 * @property string $tenant_id
 * @property string $purchase_order_id
 * @property string $inventory_item_id
 * @property string $item_name
 * @property string $unit
 * @property string $quantity decimal string
 * @property int $total_cost
 * @property string $received_quantity decimal string
 * @property int $received_cost
 * @property-read InventoryItem $item
 */
class PurchaseOrderLine extends Model
{
    use BelongsToTenant, HasUuids;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'quantity' => 'decimal:3',
            'received_quantity' => 'decimal:3',
            'total_cost' => 'integer',
            'received_cost' => 'integer',
        ];
    }

    /**
     * @return numeric-string
     */
    public function remaining(): string
    {
        return Quantity::sub($this->quantity, $this->received_quantity);
    }

    /**
     * @return BelongsTo<InventoryItem, $this>
     */
    public function item(): BelongsTo
    {
        return $this->belongsTo(InventoryItem::class, 'inventory_item_id')->withTrashed();
    }
}
