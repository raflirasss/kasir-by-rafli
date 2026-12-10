<?php

namespace App\Modules\Catalog\Support;

use App\Modules\Branches\Models\Branch;
use App\Modules\Catalog\Models\BranchVariantPrice;
use App\Modules\Catalog\Models\ModifierGroup;
use App\Modules\Catalog\Models\ModifierOption;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;

/**
 * What a branch sells right now, at the branch's prices: active products
 * with at least one variant, their tax and their modifier groups. Shown at
 * the till and on a table's QR menu; the server prices every order again.
 */
final class SellableProducts
{
    /**
     * @return array<int, array<string, mixed>>
     */
    public static function for(Branch $branch, bool $withCodes = true): array
    {
        $branchPrices = BranchVariantPrice::query()->where('branch_id', $branch->id)->pluck('price', 'product_variant_id');

        return Product::query()
            ->where('is_active', true)
            ->with(['taxRate', 'variants', 'modifierGroups.options'])
            ->orderBy('name')
            ->get()
            ->filter(fn (Product $product): bool => $product->variants->isNotEmpty())
            ->map(fn (Product $product): array => [
                'id' => $product->id,
                'name' => $product->name,
                'category_id' => $product->category_id,
                'tax' => $product->taxRate === null ? null : [
                    'name' => $product->taxRate->name,
                    'rate_bp' => $product->taxRate->rate_bp,
                    'inclusive' => $product->taxRate->is_inclusive,
                ],
                'variants' => $product->variants->map(fn (ProductVariant $variant): array => [
                    'id' => $variant->id,
                    'name' => $variant->name,
                    ...($withCodes ? ['sku' => $variant->sku, 'barcode' => $variant->barcode] : []),
                    'price' => (int) ($branchPrices[$variant->id] ?? $variant->price),
                ])->all(),
                'modifier_groups' => $product->modifierGroups
                    ->filter(fn (ModifierGroup $group): bool => $group->options->isNotEmpty())
                    ->map(fn (ModifierGroup $group): array => [
                        'id' => $group->id,
                        'name' => $group->name,
                        'min' => $group->min_select,
                        'max' => $group->max_select,
                        'rule' => $group->ruleLabel(),
                        'options' => $group->options->map(fn (ModifierOption $option): array => [
                            'id' => $option->id,
                            'name' => $option->name,
                            'price_delta' => $option->price_delta,
                        ])->all(),
                    ])->values()->all(),
            ])
            ->values()
            ->all();
    }
}
