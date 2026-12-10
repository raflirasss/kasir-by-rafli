<?php

namespace App\Modules\Inventory\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Inventory\Models\PurchaseOrder;
use App\Modules\Inventory\Models\Supplier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Suppliers of the business (shared by all branches).
 */
class SupplierController extends Controller
{
    public function index(): Response
    {
        Gate::authorize('purchasing.manage');

        $orders = PurchaseOrder::query()
            ->selectRaw('supplier_id, count(*) AS orders_count')
            ->groupBy('supplier_id')
            ->pluck('orders_count', 'supplier_id');

        return Inertia::render('inventory/suppliers', [
            'suppliers' => Supplier::query()->orderBy('name')->get()->map(fn (Supplier $supplier): array => [
                ...$supplier->only(['id', 'name', 'contact_name', 'phone', 'email', 'address', 'note']),
                'orders' => (int) ($orders->get($supplier->id) ?? 0),
            ]),
        ]);
    }

    public function store(Request $request, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('purchasing.manage');
        $data = $this->validated($request);

        DB::transaction(function () use ($data, $audit): void {
            $this->ensureUniqueName($data['name']);
            $supplier = new Supplier;
            $supplier->forceFill($data)->save();
            $audit->record('supplier.created', $supplier, ['name' => $supplier->name]);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "Supplier {$data['name']} ditambahkan."]);

        return back();
    }

    public function update(Request $request, Supplier $supplier, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('purchasing.manage');
        $data = $this->validated($request);

        DB::transaction(function () use ($supplier, $data, $audit): void {
            $this->ensureUniqueName($data['name'], $supplier->id);
            $supplier->forceFill($data)->save();
            $audit->record('supplier.updated', $supplier, ['name' => $supplier->name]);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Supplier diperbarui.']);

        return back();
    }

    public function destroy(Supplier $supplier, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('purchasing.manage');

        if (PurchaseOrder::query()->where('supplier_id', $supplier->id)->whereIn('status', ['ordered', 'partial'])->exists()) {
            throw ValidationException::withMessages(['supplier' => 'Supplier ini masih punya purchase order yang belum selesai.']);
        }

        DB::transaction(function () use ($supplier, $audit): void {
            $supplier->delete();
            $audit->record('supplier.archived', $supplier, ['name' => $supplier->name]);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "Supplier {$supplier->name} diarsipkan."]);

        return back();
    }

    /**
     * @return array{name: string, contact_name: string|null, phone: string|null, email: string|null, address: string|null, note: string|null}
     */
    private function validated(Request $request): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'contact_name' => ['nullable', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:32', 'regex:/^[0-9+()\-\s]+$/'],
            'email' => ['nullable', 'email', 'max:160'],
            'address' => ['nullable', 'string', 'max:500'],
            'note' => ['nullable', 'string', 'max:500'],
        ], ['phone.regex' => 'Nomor telepon hanya boleh berisi angka, spasi, +, -, dan tanda kurung.'], [
            'name' => 'nama supplier', 'contact_name' => 'nama kontak', 'phone' => 'telepon', 'address' => 'alamat', 'note' => 'catatan',
        ]);

        $clean = function (string $key) use ($data): ?string {
            $value = trim((string) ($data[$key] ?? ''));

            return $value === '' ? null : $value;
        };

        return [
            'name' => trim((string) $data['name']),
            'contact_name' => $clean('contact_name'),
            'phone' => $clean('phone'),
            'email' => $clean('email'),
            'address' => $clean('address'),
            'note' => $clean('note'),
        ];
    }

    private function ensureUniqueName(string $name, ?string $except = null): void
    {
        $taken = Supplier::query()
            ->whereRaw('lower(name) = lower(?)', [$name])
            ->when($except !== null, fn ($q) => $q->whereKeyNot($except))
            ->exists();

        if ($taken) {
            throw ValidationException::withMessages(['name' => 'Supplier dengan nama ini sudah ada.']);
        }
    }
}
