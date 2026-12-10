<?php

namespace App\Modules\Catalog\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\TaxRate;
use Closure;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Categories and tax rates: small lists edited in dialogs on one page.
 */
class CatalogSettingsController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('catalog.view');

        return Inertia::render('catalog/settings', [
            'categories' => Category::query()->withCount('products')->orderBy('sort_order')->orderBy('name')->get()
                ->map(fn (Category $category): array => [
                    'id' => $category->id,
                    'name' => $category->name,
                    'sort_order' => $category->sort_order,
                    'products_count' => (int) $category->getAttribute('products_count'),
                ]),
            'taxRates' => TaxRate::query()->withCount('products')->orderBy('name')->get()
                ->map(fn (TaxRate $tax): array => [
                    'id' => $tax->id,
                    'name' => $tax->name,
                    'rate_bp' => $tax->rate_bp,
                    'is_inclusive' => $tax->is_inclusive,
                    'label' => $tax->label(),
                    'products_count' => (int) $tax->getAttribute('products_count'),
                ]),
            'can' => ['manage' => $request->user()?->can('catalog.manage') ?? false],
        ]);
    }

    public function storeCategory(Request $request, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('catalog.manage');

        $data = $this->validateCategory($request);

        $category = $this->unique(fn (): Category => Category::query()->create($data), 'name', 'Kategori dengan nama ini sudah ada.');
        $audit->record('category.created', $category, ['name' => $category->name]);

        return $this->back('Kategori ditambahkan.');
    }

    public function updateCategory(Request $request, Category $category, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('catalog.manage');

        $data = $this->validateCategory($request);

        $this->unique(fn (): bool => $category->update($data), 'name', 'Kategori dengan nama ini sudah ada.');
        $audit->record('category.updated', $category, ['name' => $category->name]);

        return $this->back('Kategori diperbarui.');
    }

    /**
     * Archiving a category leaves its products uncategorised.
     */
    public function destroyCategory(Category $category, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('catalog.manage');

        DB::transaction(function () use ($category, $audit): void {
            Product::withTrashed()->where('category_id', $category->id)->update(['category_id' => null]);
            $category->delete();
            $audit->record('category.archived', $category, ['name' => $category->name]);
        });

        return $this->back('Kategori dihapus.');
    }

    public function storeTaxRate(Request $request, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('catalog.manage');

        $data = $this->validateTaxRate($request);

        $tax = $this->unique(fn (): TaxRate => TaxRate::query()->create($data), 'name', 'Pajak dengan nama ini sudah ada.');
        $audit->record('tax_rate.created', $tax, ['name' => $tax->label()]);

        return $this->back('Pajak ditambahkan.');
    }

    /**
     * Changing a rate affects future sales only; completed orders keep the
     * rate they were sold with.
     */
    public function updateTaxRate(Request $request, TaxRate $taxRate, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('catalog.manage');

        $data = $this->validateTaxRate($request);

        $this->unique(fn (): bool => $taxRate->update($data), 'name', 'Pajak dengan nama ini sudah ada.');
        $audit->record('tax_rate.updated', $taxRate, ['name' => $taxRate->label()]);

        return $this->back('Pajak diperbarui.');
    }

    /**
     * A tax still used by products cannot be removed: silently selling those
     * products without tax would be worse than asking the owner to choose.
     */
    public function destroyTaxRate(TaxRate $taxRate, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('catalog.manage');

        $inUse = Product::query()->where('tax_rate_id', $taxRate->id)->count();

        if ($inUse > 0) {
            throw ValidationException::withMessages(['tax_rate' => "Pajak masih dipakai {$inUse} produk. Ganti pajak produk tersebut terlebih dahulu."]);
        }

        $taxRate->delete();
        $audit->record('tax_rate.archived', $taxRate, ['name' => $taxRate->label()]);

        return $this->back('Pajak dihapus.');
    }

    /**
     * @return array{name: string, sort_order: int}
     */
    private function validateCategory(Request $request): array
    {
        $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
        ]);

        return [
            'name' => $request->string('name')->trim()->toString(),
            'sort_order' => $request->integer('sort_order'),
        ];
    }

    /**
     * @return array{name: string, rate_bp: int, is_inclusive: bool}
     */
    private function validateTaxRate(Request $request): array
    {
        $request->validate([
            'name' => ['required', 'string', 'max:60'],
            'rate_bp' => ['required', 'integer', 'min:0', 'max:10000'],
            'is_inclusive' => ['required', 'boolean'],
        ], attributes: ['rate_bp' => 'tarif']);

        return [
            'name' => $request->string('name')->trim()->toString(),
            'rate_bp' => $request->integer('rate_bp'),
            'is_inclusive' => $request->boolean('is_inclusive'),
        ];
    }

    /**
     * @template T
     *
     * @param  Closure(): T  $write
     * @return T
     */
    private function unique(Closure $write, string $field, string $message): mixed
    {
        try {
            return DB::transaction(fn () => $write());
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([$field => $message]);
        }
    }

    private function back(string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return to_route('catalog.settings');
    }
}
