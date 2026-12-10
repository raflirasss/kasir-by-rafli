<?php

namespace App\Modules\Catalog\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * A set of choices offered with a product, e.g. "Gula" (pick exactly one) or
 * "Tambahan" (pick up to three).
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $name
 * @property int $min_select
 * @property int $max_select
 * @property int $sort_order
 * @property-read Collection<int, ModifierOption> $options
 */
#[Fillable(['name', 'min_select', 'max_select', 'sort_order'])]
class ModifierGroup extends Model
{
    use BelongsToTenant, HasUuids, SoftDeletes;

    public const MAX_OPTIONS = 30;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'min_select' => 'integer',
            'max_select' => 'integer',
            'sort_order' => 'integer',
        ];
    }

    /**
     * @return HasMany<ModifierOption, $this>
     */
    public function options(): HasMany
    {
        return $this->hasMany(ModifierOption::class)->orderBy('sort_order')->orderBy('created_at');
    }

    /**
     * @return BelongsToMany<Product, $this>
     */
    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'product_modifier_groups');
    }

    /**
     * "Pilih 1", "Opsional, maks. 3", "Pilih 1–2".
     */
    public function ruleLabel(): string
    {
        if ($this->min_select === 0) {
            return $this->max_select === 1 ? 'Opsional' : "Opsional, maks. {$this->max_select}";
        }

        return $this->min_select === $this->max_select
            ? "Pilih {$this->min_select}"
            : "Pilih {$this->min_select}–{$this->max_select}";
    }
}
