<?php

namespace App\Modules\Sales\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use LogicException;

/**
 * A sold line with snapshots of name, SKU, price, cost and tax, so the sale
 * reads the same after the catalog changes. Append-only.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $order_id
 * @property string $product_id
 * @property string $product_variant_id
 * @property string $product_name
 * @property string|null $variant_name
 * @property string|null $sku
 * @property int $unit_price
 * @property int|null $unit_cost
 * @property int|null $cost_amount Cost of goods from stock movements; null when nothing is tracked.
 * @property int $quantity
 * @property string|null $tax_name
 * @property int $tax_rate_bp
 * @property bool $tax_inclusive
 * @property int $line_subtotal
 * @property int $tax_amount
 * @property int $line_total
 * @property string|null $note
 * @property int $position
 * @property int $modifiers_amount Per unit, included in unit_price.
 * @property int $discount_amount Share of the order discount.
 * @property bool $to_kitchen Shown on the kitchen ticket.
 * @property-read Collection<int, OrderItemModifier> $modifiers
 */
class OrderItem extends Model
{
    use BelongsToTenant, HasUuids;

    public const UPDATED_AT = null;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'unit_price' => 'integer',
            'unit_cost' => 'integer',
            'cost_amount' => 'integer',
            'quantity' => 'integer',
            'tax_rate_bp' => 'integer',
            'tax_inclusive' => 'boolean',
            'to_kitchen' => 'boolean',
            'line_subtotal' => 'integer',
            'tax_amount' => 'integer',
            'line_total' => 'integer',
            'position' => 'integer',
            'modifiers_amount' => 'integer',
            'discount_amount' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::updating(fn () => throw new LogicException('Order lines are append-only.'));
        static::deleting(fn () => throw new LogicException('Order lines are append-only.'));
    }

    /**
     * @return HasMany<OrderItemModifier, $this>
     */
    public function modifiers(): HasMany
    {
        return $this->hasMany(OrderItemModifier::class)->orderBy('created_at')->orderBy('id');
    }

    public function displayName(): string
    {
        return $this->variant_name === null ? $this->product_name : "{$this->product_name} — {$this->variant_name}";
    }
}
