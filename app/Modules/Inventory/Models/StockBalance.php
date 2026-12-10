<?php

namespace App\Modules\Inventory\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use LogicException;

/**
 * Read-only projection of the ledger, kept by the database trigger.
 *
 * @property string $tenant_id
 * @property string $branch_id
 * @property string $inventory_item_id
 * @property string $quantity decimal string
 * @property string $avg_cost decimal string
 * @property CarbonImmutable|null $updated_at
 */
class StockBalance extends Model
{
    use BelongsToTenant;

    protected $primaryKey = 'inventory_item_id';

    public $incrementing = false;

    protected $keyType = 'string';

    public const CREATED_AT = null;

    protected static function booted(): void
    {
        static::saving(fn () => throw new LogicException('Stock balances are written by the ledger trigger only.'));
        static::deleting(fn () => throw new LogicException('Stock balances are written by the ledger trigger only.'));
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'quantity' => 'decimal:3',
            'avg_cost' => 'decimal:4',
            'updated_at' => 'immutable_datetime',
        ];
    }
}
