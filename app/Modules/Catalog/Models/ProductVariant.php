<?php

namespace App\Modules\Catalog\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * The sellable unit (SKU). Prices are whole rupiah.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $product_id
 * @property string|null $name
 * @property string|null $sku
 * @property string|null $barcode
 * @property int $price
 * @property int|null $cost
 * @property int $sort_order
 * @property-read Product $product
 */
#[Fillable(['name', 'sku', 'barcode', 'price', 'cost', 'sort_order'])]
class ProductVariant extends Model
{
    use BelongsToTenant, HasUuids, SoftDeletes;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'cost' => 'integer',
            'sort_order' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
