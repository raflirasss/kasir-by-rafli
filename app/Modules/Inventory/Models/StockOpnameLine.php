<?php

namespace App\Modules\Inventory\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

/**
 * @property string $id
 * @property string $tenant_id
 * @property string $stock_opname_id
 * @property string $inventory_item_id
 * @property string $system_quantity
 * @property string $counted_quantity
 * @property string $difference
 */
class StockOpnameLine extends Model
{
    use BelongsToTenant, HasUuids;

    public const UPDATED_AT = null;
}
