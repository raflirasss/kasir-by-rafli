<?php

namespace App\Modules\Catalog\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Catalog\Actions\SaveProduct;
use App\Modules\Catalog\Http\Requests\SaveProductRequest;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Catalog\Models\TaxRate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('catalog.view');

        $search = trim($request->string('search')->toString());
        $categoryId = $request->string('category')->toString();

        $products = Product::query()
            ->with(['category:id,name', 'taxRate', 'variants:id,product_id,name,sku,barcode,price'])
            ->when($search !== '', function ($query) use ($search): void {
                $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], mb_strtolower($search)).'%';
                $query->where(fn ($inner) => $inner
                    ->whereRaw('lower(name) LIKE ?', [$like])
                    ->orWhereHas('variants', fn ($variant) => $variant
                        ->whereRaw('lower(sku) LIKE ?', [$like])
                        ->orWhere('barcode', $search)));
            })
            ->when($categoryId !== '', fn ($query) => $query->where('category_id', $categoryId))
            ->orderBy('name')
            ->paginate(25)
            ->withQueryString()
            ->through(fn (Product $product): array => [
                'id' => $product->id,
                'name' => $product->name,
                'category' => $product->category?->name,
                'tax' => $product->taxRate?->label(),
                'is_active' => $product->is_active,
                'has_variants' => $product->has_variants,
                'variants' => $product->variants->map(fn (ProductVariant $variant): array => [
                    'id' => $variant->id,
                    'name' => $variant->name,
                    'sku' => $variant->sku,
                    'price' => $variant->price,
                ])->all(),
            ]);

        return Inertia::render('catalog/products/index', [
            'products' => $products,
            'categories' => Category::query()->orderBy('sort_order')->orderBy('name')->get(['id', 'name']),
            'filters' => ['search' => $search, 'category' => $categoryId],
            'can' => ['manage' => $request->user()?->can('catalog.manage') ?? false],
        ]);
    }

    public function create(): Response
    {
        Gate::authorize('catalog.manage');

        return Inertia::render('catalog/products/form', [
            'product' => null,
            ...$this->formOptions(),
        ]);
    }

    public function store(SaveProductRequest $request, SaveProduct $saveProduct): RedirectResponse
    {
        $product = $saveProduct->handle($request->payload());

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$product->name} ditambahkan."]);

        return to_route('catalog.products.index');
    }

    public function edit(Product $product): Response
    {
        Gate::authorize('catalog.manage');

        $product->load('variants');

        return Inertia::render('catalog/products/form', [
            'product' => [
                'id' => $product->id,
                'name' => $product->name,
                'description' => $product->description,
                'category_id' => $product->category_id,
                'tax_rate_id' => $product->tax_rate_id,
                'is_active' => $product->is_active,
                'has_variants' => $product->has_variants,
                'variants' => $product->variants->map(fn (ProductVariant $variant): array => [
                    'id' => $variant->id,
                    'name' => $variant->name,
                    'sku' => $variant->sku,
                    'barcode' => $variant->barcode,
                    'price' => $variant->price,
                    'cost' => $variant->cost,
                ])->all(),
            ],
            ...$this->formOptions(),
        ]);
    }

    public function update(SaveProductRequest $request, Product $product, SaveProduct $saveProduct): RedirectResponse
    {
        $saveProduct->handle($request->payload(), $product);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$product->name} diperbarui."]);

        return to_route('catalog.products.index');
    }

    /**
     * Archive. Products are never hard-deleted: order lines refer to them.
     */
    public function destroy(Product $product, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('catalog.manage');

        DB::transaction(function () use ($product, $audit): void {
            ProductVariant::query()->where('product_id', $product->id)->get()->each(fn (ProductVariant $variant) => $variant->delete());
            $product->delete();
            $audit->record('product.archived', $product, ['name' => $product->name]);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$product->name} diarsipkan."]);

        return to_route('catalog.products.index');
    }

    /**
     * @return array{categories: mixed, taxRates: mixed}
     */
    private function formOptions(): array
    {
        return [
            'categories' => Category::query()->orderBy('sort_order')->orderBy('name')->get(['id', 'name']),
            'taxRates' => TaxRate::query()->orderBy('name')->get()->map(fn (TaxRate $tax): array => [
                'id' => $tax->id,
                'label' => $tax->label(),
            ]),
        ];
    }
}
