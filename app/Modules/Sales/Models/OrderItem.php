<?php

namespace App\Modules\Sales\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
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
 * @property int $quantity
 * @property string|null $tax_name
 * @property int $tax_rate_bp
 * @property bool $tax_inclusive
 * @property int $line_subtotal
 * @property int $tax_amount
 * @property int $line_total
 * @property string|null $note
 * @property int $position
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
            'quantity' => 'integer',
            'tax_rate_bp' => 'integer',
            'tax_inclusive' => 'boolean',
            'line_subtotal' => 'integer',
            'tax_amount' => 'integer',
            'line_total' => 'integer',
            'position' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::updating(fn () => throw new LogicException('Order lines are append-only.'));
        static::deleting(fn () => throw new LogicException('Order lines are append-only.'));
    }

    public function displayName(): string
    {
        return $this->variant_name === null ? $this->product_name : "{$this->product_name} — {$this->variant_name}";
    }
}
