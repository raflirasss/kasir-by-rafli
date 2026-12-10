<?php

namespace App\Modules\Inventory\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

/**
 * @property string $id
 * @property string $tenant_id
 * @property string $stock_transfer_id
 * @property string $inventory_item_id
 * @property string $item_name
 * @property string $unit
 * @property string $quantity decimal string
 * @property int $cost_total
 */
class StockTransferLine extends Model
{
    use BelongsToTenant, HasUuids;

    public const UPDATED_AT = null;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['quantity' => 'decimal:3', 'cost_total' => 'integer'];
    }
}
