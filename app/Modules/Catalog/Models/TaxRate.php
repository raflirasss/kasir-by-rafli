<?php

namespace App\Modules\Catalog\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * A tax applied to product prices, e.g. PPN 11% or PB1 10%.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $name
 * @property int $rate_bp Basis points: 1100 = 11.00%.
 * @property bool $is_inclusive Price already contains the tax.
 */
#[Fillable(['name', 'rate_bp', 'is_inclusive'])]
class TaxRate extends Model
{
    use BelongsToTenant, HasUuids, SoftDeletes;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'rate_bp' => 'integer',
            'is_inclusive' => 'boolean',
        ];
    }

    /**
     * @return HasMany<Product, $this>
     */
    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }

    public function label(): string
    {
        $percent = rtrim(rtrim(number_format($this->rate_bp / 100, 2, ',', ''), '0'), ',');

        return "{$this->name} {$percent}%".($this->is_inclusive ? ' (termasuk)' : '');
    }
}
