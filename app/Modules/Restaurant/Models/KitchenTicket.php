<?php

namespace App\Modules\Restaurant\Models;

use App\Modules\Sales\Models\Order;
use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use LogicException;

/**
 * What the kitchen has to make for one order, and how far it is.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $branch_id
 * @property string $order_id
 * @property string $status new | preparing | ready | served | cancelled
 * @property CarbonImmutable|null $started_at
 * @property CarbonImmutable|null $ready_at
 * @property CarbonImmutable|null $served_at
 * @property CarbonImmutable|null $cancelled_at
 * @property CarbonImmutable $created_at
 * @property-read Order $order
 */
class KitchenTicket extends Model
{
    use BelongsToTenant, HasUuids;

    public const STATUSES = [
        'new' => 'Baru',
        'preparing' => 'Diproses',
        'ready' => 'Siap',
        'served' => 'Selesai',
        'cancelled' => 'Dibatalkan',
    ];

    /** Each status can only move to the next one. */
    public const NEXT = [
        'new' => 'preparing',
        'preparing' => 'ready',
        'ready' => 'served',
    ];

    protected static function booted(): void
    {
        static::deleting(fn () => throw new LogicException('Kitchen tickets are kept.'));
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'started_at' => 'immutable_datetime',
            'ready_at' => 'immutable_datetime',
            'served_at' => 'immutable_datetime',
            'cancelled_at' => 'immutable_datetime',
            'created_at' => 'immutable_datetime',
        ];
    }

    /**
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
