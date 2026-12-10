<?php

namespace App\Modules\Catalog\Actions;

use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Catalog\Models\BranchVariantPrice;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Creates or updates a product together with its variants.
 *
 * Variants sent with an id are updated (they must belong to this product),
 * variants without an id are created, and variants that are no longer sent
 * are archived. Past order lines are unaffected: they keep their snapshots.
 */
class SaveProduct
{
    public function __construct(private readonly AuditLogger $audit) {}

    /**
     * @param  array{name: string, category_id: string|null, tax_rate_id: string|null, description: string|null, is_active: bool, sends_to_kitchen?: bool, has_variants: bool, modifier_group_ids?: list<string>, variants: list<array{id: string|null, name: string|null, sku: string|null, barcode: string|null, price: int, cost: int|null, branch_prices?: list<array{branch_id: string, price: int}>}>}  $data
     */
    public function handle(array $data, ?Product $product = null): Product
    {
        $this->ensureCodesAreFree($data['variants'], $product);

        try {
            return DB::transaction(function () use ($data, $product): Product {
                $creating = $product === null;
                $product ??= new Product;

                $product->fill([
                    'name' => $data['name'],
                    'description' => $data['description'],
                    'category_id' => $data['category_id'],
                    'tax_rate_id' => $data['tax_rate_id'],
                    'has_variants' => $data['has_variants'],
                    'is_active' => $data['is_active'],
                    'sends_to_kitchen' => $data['sends_to_kitchen'] ?? $product->sends_to_kitchen,
                ]);
                $product->save();

                $existing = $creating
                    ? collect()
                    : ProductVariant::query()->where('product_id', $product->id)->get()->keyBy('id');

                $kept = [];

                foreach ($data['variants'] as $position => $row) {
                    $variant = $row['id'] !== null ? $existing->get($row['id']) : null;

                    if ($row['id'] !== null && $variant === null) {
                        throw ValidationException::withMessages(['variants' => 'Varian tidak ditemukan pada produk ini.']);
                    }

                    $variant ??= new ProductVariant(['product_id' => $product->id]);
                    $variant->product_id = $product->id;
                    $variant->fill([
                        'name' => $row['name'],
                        'sku' => $row['sku'],
                        'barcode' => $row['barcode'],
                        'price' => $row['price'],
                        'cost' => $row['cost'],
                        'sort_order' => $position,
                    ]);
                    $variant->save();
                    $kept[] = $variant->id;

                    if (isset($row['branch_prices'])) {
                        $this->syncBranchPrices($variant, $row['branch_prices']);
                    }
                }

                // Archive variants that were removed from the form.
                $existing->except($kept)->each(fn (ProductVariant $variant) => $variant->delete());

                if (array_key_exists('modifier_group_ids', $data)) {
                    $product->syncModifierGroups($data['modifier_group_ids']);
                }

                $this->audit->record($creating ? 'product.created' : 'product.updated', $product, [
                    'name' => $product->name,
                    'prices' => array_map(fn (array $row): int => $row['price'], $data['variants']),
                ]);

                return $product->load('variants');
            });
        } catch (UniqueConstraintViolationException) {
            // Lost a race with another save of the same code.
            throw ValidationException::withMessages(['variants' => 'SKU atau barcode sudah dipakai produk lain.']);
        }
    }

    /**
     * Branch overrides of the variant's price: rows not sent are removed.
     *
     * @param  list<array{branch_id: string, price: int}>  $prices
     */
    private function syncBranchPrices(ProductVariant $variant, array $prices): void
    {
        $branchIds = array_column($prices, 'branch_id');

        BranchVariantPrice::query()
            ->where('product_variant_id', $variant->id)
            ->when($branchIds !== [], fn ($query) => $query->whereNotIn('branch_id', $branchIds))
            ->delete();

        foreach ($prices as $price) {
            BranchVariantPrice::query()->upsert(
                [[
                    'tenant_id' => $variant->tenant_id,
                    'branch_id' => $price['branch_id'],
                    'product_variant_id' => $variant->id,
                    'price' => $price['price'],
                    'created_at' => now(),
                    'updated_at' => now(),
                ]],
                ['branch_id', 'product_variant_id'],
                ['price', 'updated_at'],
            );
        }
    }

    /**
     * @param  list<array{id: string|null, sku: string|null, barcode: string|null}>  $variants
     */
    private function ensureCodesAreFree(array $variants, ?Product $product): void
    {
        foreach (['sku' => 'SKU', 'barcode' => 'Barcode'] as $column => $label) {
            $codes = array_values(array_filter(array_column($variants, $column)));

            if ($codes === []) {
                continue;
            }

            $taken = ProductVariant::query()
                ->when($product !== null, fn ($query) => $query->where('product_id', '!=', $product?->id))
                ->when(
                    $column === 'sku',
                    fn ($query) => $query->whereIn(DB::raw('lower(sku)'), array_map('mb_strtolower', $codes)),
                    fn ($query) => $query->whereIn('barcode', $codes),
                )
                ->value($column);

            if ($taken !== null) {
                throw ValidationException::withMessages(['variants' => "{$label} {$taken} sudah dipakai produk lain."]);
            }
        }
    }
}
