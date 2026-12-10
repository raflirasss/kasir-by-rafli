<?php

namespace App\Modules\Catalog\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * A product as shown in the catalog. What is actually sold is always a
 * variant: a product without variants has exactly one, unnamed variant.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string|null $category_id
 * @property string|null $tax_rate_id
 * @property string $name
 * @property string|null $description
 * @property bool $has_variants
 * @property bool $is_active
 * @property bool $sends_to_kitchen
 * @property-read Category|null $category
 * @property-read TaxRate|null $taxRate
 * @property-read Collection<int, ProductVariant> $variants
 * @property-read Collection<int, ModifierGroup> $modifierGroups
 */
#[Fillable(['name', 'description', 'category_id', 'tax_rate_id', 'has_variants', 'is_active', 'sends_to_kitchen'])]
class Product extends Model
{
    use BelongsToTenant, HasUuids, SoftDeletes;

    protected $attributes = [
        'has_variants' => false,
        'is_active' => true,
        'sends_to_kitchen' => true,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'has_variants' => 'boolean',
            'is_active' => 'boolean',
            'sends_to_kitchen' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Category, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * @return BelongsTo<TaxRate, $this>
     */
    public function taxRate(): BelongsTo
    {
        return $this->belongsTo(TaxRate::class);
    }

    /**
     * @return BelongsToMany<ModifierGroup, $this>
     */
    public function modifierGroups(): BelongsToMany
    {
        return $this->belongsToMany(ModifierGroup::class, 'product_modifier_groups')
            ->withPivot('sort_order')
            ->orderByPivot('sort_order');
    }

    /**
     * @param  list<string>  $groupIds  in display order
     */
    public function syncModifierGroups(array $groupIds): void
    {
        $this->modifierGroups()->sync(collect($groupIds)->values()->mapWithKeys(
            fn (string $id, int $position): array => [$id => ['tenant_id' => $this->tenant_id, 'sort_order' => $position]],
        )->all());

        $this->unsetRelation('modifierGroups');
    }

    /**
     * @return HasMany<ProductVariant, $this>
     */
    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class)->orderBy('sort_order')->orderBy('created_at');
    }
}
