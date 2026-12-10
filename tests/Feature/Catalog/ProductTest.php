<?php

use App\Modules\Audit\Models\AuditLog;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Catalog\Models\TaxRate;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
});

/**
 * @param  array<string, mixed>  $override
 * @return array<string, mixed>
 */
function productForm(array $override = []): array
{
    return [
        'name' => 'Kopi Susu',
        'category_id' => null,
        'tax_rate_id' => null,
        'description' => null,
        'is_active' => true,
        'has_variants' => true,
        'variants' => [
            ['name' => 'Reguler', 'sku' => 'KS-R', 'barcode' => '899000001', 'price' => 22_000, 'cost' => 8_000],
            ['name' => 'Besar', 'sku' => 'KS-B', 'barcode' => null, 'price' => 28_000, 'cost' => null],
        ],
        ...$override,
    ];
}

function inBusiness(Business $business, Closure $callback): mixed
{
    return tenancy()->runAs($business->tenant, $callback);
}

test('a product is created with its variants', function () {
    $category = inBusiness($this->business, fn () => Category::query()->create(['name' => 'Kopi']));

    actingInBusiness($this->owner, $this->business)
        ->post(route('catalog.products.store'), productForm(['category_id' => $category->id]))
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('catalog.products.index'));

    inBusiness($this->business, function () use ($category) {
        $product = Product::query()->with('variants')->sole();

        expect($product->category_id)->toBe($category->id)
            ->and($product->variants->pluck('name')->all())->toBe(['Reguler', 'Besar'])
            ->and($product->variants->pluck('price')->all())->toBe([22_000, 28_000])
            ->and(AuditLog::query()->where('event', 'product.created')->exists())->toBeTrue();
    });
});

test('a product without variants has exactly one unnamed price', function () {
    actingInBusiness($this->owner, $this->business)
        ->post(route('catalog.products.store'), productForm(['has_variants' => false]))
        ->assertSessionHasErrors('variants');

    actingInBusiness($this->owner, $this->business)
        ->post(route('catalog.products.store'), productForm([
            'has_variants' => false,
            'variants' => [['name' => 'ignored', 'sku' => '', 'barcode' => '', 'price' => 15_000, 'cost' => null]],
        ]))
        ->assertSessionHasNoErrors();

    $variant = inBusiness($this->business, fn () => ProductVariant::query()->sole());
    expect($variant->name)->toBeNull()->and($variant->sku)->toBeNull();
});

test('SKU and barcode are unique within a business, not across businesses', function () {
    actingInBusiness($this->owner, $this->business)->post(route('catalog.products.store'), productForm())->assertSessionHasNoErrors();

    actingInBusiness($this->owner, $this->business)
        ->post(route('catalog.products.store'), productForm(['name' => 'Lain', 'variants' => [
            ['name' => 'X', 'sku' => 'ks-r', 'barcode' => null, 'price' => 1, 'cost' => null],
        ]]))
        ->assertSessionHasErrors(['variants' => 'SKU KS-R sudah dipakai produk lain.']);

    actingInBusiness($this->owner, $this->business)
        ->post(route('catalog.products.store'), productForm(['name' => 'Lain', 'variants' => [
            ['name' => 'X', 'sku' => null, 'barcode' => '899000001', 'price' => 1, 'cost' => null],
        ]]))
        ->assertSessionHasErrors('variants');

    $other = createBusiness('Toko Lain');
    actingInBusiness($other->owner, $other)->post(route('catalog.products.store'), productForm())->assertSessionHasNoErrors();
});

test('duplicate codes inside one form are refused', function () {
    actingInBusiness($this->owner, $this->business)
        ->post(route('catalog.products.store'), productForm(['variants' => [
            ['name' => 'A', 'sku' => 'SAMA', 'barcode' => null, 'price' => 1, 'cost' => null],
            ['name' => 'B', 'sku' => 'sama', 'barcode' => null, 'price' => 2, 'cost' => null],
        ]]))
        ->assertSessionHasErrors('variants');
});

test('categories and taxes of another business are refused', function () {
    $other = createBusiness('Toko Lain');
    $foreignCategory = inBusiness($other, fn () => Category::query()->create(['name' => 'Asing']));
    $foreignTax = inBusiness($other, fn () => TaxRate::query()->create(['name' => 'PPN', 'rate_bp' => 1100]));

    actingInBusiness($this->owner, $this->business)
        ->post(route('catalog.products.store'), productForm(['category_id' => $foreignCategory->id, 'tax_rate_id' => $foreignTax->id]))
        ->assertSessionHasErrors(['category_id', 'tax_rate_id']);
});

test('updating keeps, changes, adds and archives variants', function () {
    actingInBusiness($this->owner, $this->business)->post(route('catalog.products.store'), productForm());
    [$product, $regular, $large] = inBusiness($this->business, function () {
        $product = Product::query()->with('variants')->sole();

        return [$product, $product->variants[0], $product->variants[1]];
    });

    actingInBusiness($this->owner, $this->business)
        ->put(route('catalog.products.update', $product), productForm(['variants' => [
            ['id' => $regular->id, 'name' => 'Reguler', 'sku' => 'KS-R', 'barcode' => null, 'price' => 23_000, 'cost' => null],
            ['name' => 'Jumbo', 'sku' => 'KS-J', 'barcode' => null, 'price' => 32_000, 'cost' => null],
        ]]))
        ->assertSessionHasNoErrors();

    inBusiness($this->business, function () use ($regular, $large, $product) {
        expect($regular->fresh()->price)->toBe(23_000)
            ->and(ProductVariant::query()->find($large->id))->toBeNull()
            ->and(ProductVariant::withTrashed()->find($large->id)?->trashed())->toBeTrue()
            ->and($product->variants()->pluck('name')->all())->toBe(['Reguler', 'Jumbo']);
    });
});

test('a variant of another product cannot be hijacked through the form', function () {
    actingInBusiness($this->owner, $this->business)->post(route('catalog.products.store'), productForm());
    actingInBusiness($this->owner, $this->business)->post(route('catalog.products.store'), productForm([
        'name' => 'Teh', 'variants' => [['name' => 'A', 'sku' => 'T-A', 'barcode' => null, 'price' => 5_000, 'cost' => null]],
    ]));

    [$coffee, $tea] = inBusiness($this->business, fn () => [
        Product::query()->where('name', 'Kopi Susu')->sole(),
        Product::query()->where('name', 'Teh')->with('variants')->sole(),
    ]);

    actingInBusiness($this->owner, $this->business)
        ->put(route('catalog.products.update', $coffee), productForm(['variants' => [
            ['id' => $tea->variants[0]->id, 'name' => 'Curian', 'sku' => null, 'barcode' => null, 'price' => 1, 'cost' => null],
        ]]))
        ->assertSessionHasErrors('variants');

    expect(inBusiness($this->business, fn () => $tea->variants[0]->fresh()->product_id))->toBe($tea->id);
});

test('archiving a product keeps it for past sales', function () {
    $variant = sellable($this->business, 'Teh', 10_000);

    actingInBusiness($this->owner, $this->business)
        ->delete(route('catalog.products.destroy', $variant->product_id))
        ->assertRedirect(route('catalog.products.index'));

    expect(DB::table('products')->where('id', $variant->product_id)->whereNotNull('deleted_at')->exists())->toBeTrue()
        ->and(DB::table('product_variants')->where('id', $variant->id)->whereNotNull('deleted_at')->exists())->toBeTrue();
});

test('a tax still used by products cannot be removed', function () {
    $variant = sellable($this->business, 'Teh', 10_000, taxBp: 1000);
    $taxId = inBusiness($this->business, fn () => $variant->product->tax_rate_id);

    actingInBusiness($this->owner, $this->business)
        ->delete(route('catalog.tax-rates.destroy', $taxId))
        ->assertSessionHasErrors('tax_rate');
});

test('removing a category leaves its products uncategorised', function () {
    $category = inBusiness($this->business, fn () => Category::query()->create(['name' => 'Kopi']));
    actingInBusiness($this->owner, $this->business)->post(route('catalog.products.store'), productForm(['category_id' => $category->id]));

    actingInBusiness($this->owner, $this->business)->delete(route('catalog.categories.destroy', $category))->assertSessionHasNoErrors();

    expect(inBusiness($this->business, fn () => Product::query()->sole()->category_id))->toBeNull();
});

test('category and tax names are unique per business', function () {
    actingInBusiness($this->owner, $this->business)->post(route('catalog.categories.store'), ['name' => 'Kopi'])->assertSessionHasNoErrors();
    actingInBusiness($this->owner, $this->business)->post(route('catalog.categories.store'), ['name' => 'kopi'])->assertSessionHasErrors('name');

    actingInBusiness($this->owner, $this->business)->post(route('catalog.tax-rates.store'), ['name' => 'PPN', 'rate_bp' => 1100, 'is_inclusive' => false])->assertSessionHasNoErrors();
    actingInBusiness($this->owner, $this->business)->post(route('catalog.tax-rates.store'), ['name' => 'Lain', 'rate_bp' => 10_001, 'is_inclusive' => false])->assertSessionHasErrors('rate_bp');
});

test('cashiers cannot see or change the catalog', function () {
    $cashier = $this->business->addMember('cashier');
    $variant = sellable($this->business, 'Teh', 10_000);

    actingInBusiness($cashier, $this->business)->get(route('catalog.products.index'))->assertForbidden();
    actingInBusiness($cashier, $this->business)->post(route('catalog.products.store'), productForm())->assertForbidden();
    actingInBusiness($cashier, $this->business)->delete(route('catalog.products.destroy', $variant->product_id))->assertForbidden();
    actingInBusiness($cashier, $this->business)->post(route('catalog.categories.store'), ['name' => 'X'])->assertForbidden();
});

test('products of another business are not found', function () {
    $other = createBusiness('Toko Lain');
    $foreign = sellable($other, 'Asing', 1_000);

    actingInBusiness($this->owner, $this->business)->get(route('catalog.products.edit', $foreign->product_id))->assertNotFound();
    actingInBusiness($this->owner, $this->business)->delete(route('catalog.products.destroy', $foreign->product_id))->assertNotFound();
});
