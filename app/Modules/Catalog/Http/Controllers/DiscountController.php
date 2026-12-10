<?php

namespace App\Modules\Catalog\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Catalog\Models\Discount;
use App\Modules\Catalog\Support\CatalogRules;
use App\Modules\Tenancy\Support\TenantContext;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/**
 * Predefined discounts. Changing one affects future sales only; orders keep
 * a snapshot of the discount they were sold with.
 */
class DiscountController extends Controller
{
    public function store(Request $request, AuditLogger $audit, TenantContext $context): RedirectResponse
    {
        Gate::authorize('catalog.manage');

        $discount = $this->save($request, new Discount, $context);
        $audit->record('discount.created', $discount, ['name' => $discount->label()]);

        return $this->back('Diskon ditambahkan.');
    }

    public function update(Request $request, Discount $discount, AuditLogger $audit, TenantContext $context): RedirectResponse
    {
        Gate::authorize('catalog.manage');

        $this->save($request, $discount, $context);
        $audit->record('discount.updated', $discount, ['name' => $discount->label()]);

        return $this->back('Diskon diperbarui.');
    }

    public function destroy(Discount $discount, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('catalog.manage');

        $discount->delete();
        $audit->record('discount.archived', $discount, ['name' => $discount->label()]);

        return $this->back('Diskon dihapus.');
    }

    private function save(Request $request, Discount $discount, TenantContext $context): Discount
    {
        $request->validate([
            'name' => ['required', 'string', 'max:60'],
            'type' => ['required', Rule::in([Discount::PERCENT, Discount::FIXED])],
            'value' => ['required', 'integer', 'min:1', 'max:'.CatalogRules::MAX_PRICE],
            'min_subtotal' => ['nullable', 'integer', 'min:0', 'max:'.CatalogRules::MAX_PRICE],
            'is_active' => ['required', 'boolean'],
            // Local wall-clock times of the business, e.g. 2026-12-24T07:00.
            'starts_at' => ['nullable', 'date_format:Y-m-d\TH:i'],
            'ends_at' => ['nullable', 'date_format:Y-m-d\TH:i', 'after:starts_at'],
        ], attributes: ['value' => 'nilai', 'starts_at' => 'mulai', 'ends_at' => 'selesai', 'min_subtotal' => 'minimal belanja']);

        if ($request->string('type')->toString() === Discount::PERCENT && $request->integer('value') > 10_000) {
            throw ValidationException::withMessages(['value' => 'Persentase maksimal 100%.']);
        }

        $zone = $context->requireTenant()->timezone;
        $time = fn (string $key): ?CarbonImmutable => $request->filled($key)
            ? CarbonImmutable::createFromFormat('Y-m-d\TH:i', $request->string($key)->toString(), $zone)?->utc()
            : null;

        $discount->fill([
            'name' => $request->string('name')->trim()->toString(),
            'type' => $request->string('type')->toString(),
            'value' => $request->integer('value'),
            'min_subtotal' => $request->integer('min_subtotal'),
            'is_active' => $request->boolean('is_active'),
            'starts_at' => $time('starts_at'),
            'ends_at' => $time('ends_at'),
        ]);

        try {
            $discount->save();
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['name' => 'Diskon dengan nama ini sudah ada.']);
        }

        return $discount;
    }

    private function back(string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return to_route('catalog.settings');
    }
}
