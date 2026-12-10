<?php

namespace App\Modules\Sales\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use LogicException;

/**
 * Snapshot of a modifier sold on an order line. Append-only.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $order_item_id
 * @property string $modifier_option_id
 * @property string $group_name
 * @property string $option_name
 * @property int $price_delta
 */
class OrderItemModifier extends Model
{
    use BelongsToTenant, HasUuids;

    public const UPDATED_AT = null;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['price_delta' => 'integer'];
    }

    protected static function booted(): void
    {
        static::updating(fn () => throw new LogicException('Order line modifiers are append-only.'));
        static::deleting(fn () => throw new LogicException('Order line modifiers are append-only.'));
    }
}
