<?php

namespace App\Modules\Inventory\Models;

use App\Models\User;
use App\Modules\Branches\Models\Branch;
use App\Modules\Sales\Models\Order;
use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use LogicException;

/**
 * One change of stock. Append-only; the balance follows by trigger.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $branch_id
 * @property string $inventory_item_id
 * @property string $type
 * @property string $quantity decimal string, signed
 * @property int|null $cost_total
 * @property string|null $balance_after decimal string
 * @property string|null $order_id
 * @property string|null $order_item_id
 * @property string|null $source_type
 * @property string|null $source_id
 * @property string|null $reason
 * @property string|null $user_id
 * @property CarbonImmutable $created_at
 * @property-read InventoryItem $item
 * @property-read Branch $branch
 * @property-read User|null $user
 * @property-read Order|null $order
 */
class StockMovement extends Model
{
    use BelongsToTenant, HasUuids;

    public const UPDATED_AT = null;

    public const TYPES = [
        'sale' => 'Penjualan',
        'void' => 'Pembatalan',
        'refund' => 'Refund',
        'purchase' => 'Pembelian',
        'adjustment' => 'Penyesuaian',
        'opname' => 'Stok opname',
        'wastage' => 'Rusak/terbuang',
        'transfer_in' => 'Transfer masuk',
        'transfer_out' => 'Transfer keluar',
    ];

    protected static function booted(): void
    {
        static::updating(fn () => throw new LogicException('Stock movements are append-only.'));
        static::deleting(fn () => throw new LogicException('Stock movements are append-only.'));
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'quantity' => 'decimal:3',
            'balance_after' => 'decimal:3',
            'cost_total' => 'integer',
            'created_at' => 'immutable_datetime',
        ];
    }

    /**
     * @return BelongsTo<InventoryItem, $this>
     */
    public function item(): BelongsTo
    {
        return $this->belongsTo(InventoryItem::class, 'inventory_item_id')->withTrashed();
    }

    /**
     * @return BelongsTo<Branch, $this>
     */
    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class)->withTrashed();
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
