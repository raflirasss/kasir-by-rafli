<?php

namespace App\Modules\Inventory\Models;

use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Something whose stock is counted: a sellable variant (counted directly) or
 * an ingredient (used through recipes).
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $name
 * @property string $unit pcs | g | kg | ml | l
 * @property string|null $product_variant_id
 * @property string $min_stock decimal string
 * @property CarbonImmutable|null $deleted_at
 * @property-read ProductVariant|null $variant
 */
class InventoryItem extends Model
{
    use BelongsToTenant, HasUuids, SoftDeletes;

    public const UNITS = [
        'pcs' => 'pcs',
        'g' => 'gram',
        'kg' => 'kg',
        'ml' => 'ml',
        'l' => 'liter',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'min_stock' => 'decimal:3',
            'deleted_at' => 'immutable_datetime',
        ];
    }

    /**
     * @return BelongsTo<ProductVariant, $this>
     */
    public function variant(): BelongsTo
    {
        return $this->belongsTo(ProductVariant::class, 'product_variant_id')->withTrashed();
    }

    /**
     * @return HasMany<StockMovement, $this>
     */
    public function movements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    public function isIngredient(): bool
    {
        return $this->product_variant_id === null;
    }
}
