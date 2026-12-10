<?php

namespace App\Modules\Catalog\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;

/**
 * A branch's own price for a variant, overriding the variant's price there.
 *
 * @property string $tenant_id
 * @property string $branch_id
 * @property string $product_variant_id
 * @property int $price
 */
class BranchVariantPrice extends Model
{
    use BelongsToTenant;

    public $incrementing = false;

    protected $primaryKey = 'product_variant_id';

    protected $keyType = 'string';

    protected $fillable = ['branch_id', 'product_variant_id', 'price'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['price' => 'integer'];
    }
}
