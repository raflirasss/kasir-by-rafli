<?php

namespace App\Modules\Inventory\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Inventory\Actions\AdjustStock;
use App\Modules\Inventory\Http\Requests\AdjustStockRequest;
use App\Modules\Inventory\Http\Requests\SaveInventoryItemRequest;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Inventory\Models\RecipeLine;
use App\Modules\Inventory\Models\StockBalance;
use App\Modules\Inventory\Models\StockMovement;
use App\Modules\Inventory\Support\Quantity;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Stock of the current branch: items and ingredients with their balance,
 * value and low-stock state; adding items and adjusting stock.
 */
class InventoryController extends Controller
{
    public function index(Request $request, BranchContext $branches): Response
    {
        Gate::authorize('inventory.view');

        $branch = $branches->current();
        $filter = $request->string('filter')->toString();
        $search = trim($request->string('search')->toString());

        $balances = $branch === null ? collect() : StockBalance::query()
            ->where('branch_id', $branch->id)
            ->get()
            ->keyBy('inventory_item_id');

        $items = InventoryItem::query()
            ->with('variant.product:id,name')
            ->when($search !== '', fn ($q) => $q->where('name', 'ilike', '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%'))
            ->orderBy('name')
            ->get()
            ->map(function (InventoryItem $item) use ($balances): array {
                $balance = $balances->get($item->id);
                $quantity = $balance instanceof StockBalance ? $balance->quantity : Quantity::normalize(0);
                $avg = $balance instanceof StockBalance ? $balance->avg_cost : '0';

                return [
                    ...self::present($item),
                    'quantity' => $quantity,
                    'avg_cost' => (int) round((float) $avg),
                    'value' => Quantity::compare($quantity, '0') > 0 ? Quantity::value($quantity, $avg) : 0,
                    'low' => Quantity::compare($quantity, $item->min_stock) <= 0 && Quantity::compare($item->min_stock, '0') > 0
                        || Quantity::compare($quantity, '0') < 0,
                ];
            });

        $summary = [
            'items' => $items->count(),
            'value' => $items->sum('value'),
            'low' => $items->where('low', true)->count(),
        ];

        if ($filter === 'low') {
            $items = $items->where('low', true)->values();
        }

        return Inertia::render('inventory/index', [
            'branch' => $branch?->only(['id', 'name']),
            'items' => $items,
            'summary' => $summary,
            'filters' => ['filter' => $filter === 'low' ? 'low' : '', 'search' => $search],
            'trackable' => Gate::allows('inventory.manage') ? $this->trackableVariants() : [],
            'units' => InventoryItem::UNITS,
            'can' => ['manage' => Gate::allows('inventory.manage')],
        ]);
    }

    public function store(SaveInventoryItemRequest $request, BranchContext $branches, AdjustStock $adjust, AuditLogger $audit): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 403);
        $data = $request->item();

        $item = DB::transaction(function () use ($data, $branches, $adjust, $audit, $user): InventoryItem {
            $item = new InventoryItem;

            if ($data['kind'] === 'variant') {
                $variant = ProductVariant::query()->with('product')->findOrFail((string) $data['product_variant_id']);

                if (RecipeLine::query()->where('product_variant_id', $variant->id)->exists()) {
                    throw ValidationException::withMessages(['product_variant_id' => 'Produk ini sudah memakai resep. Hapus resepnya dulu jika stoknya mau dihitung per pcs.']);
                }

                $item->product_variant_id = $variant->id;
                $item->name = $variant->name === null ? $variant->product->name : $variant->product->name.' · '.$variant->name;
                $item->unit = 'pcs';
            } else {
                $item->name = (string) $data['name'];
                $item->unit = (string) $data['unit'];
            }

            $item->min_stock = $data['min_stock'] ?? '0';
            $item->save();

            $audit->record('inventory_item.created', $item, ['name' => $item->name]);

            $opening = $data['opening_quantity'];
            $branch = $branches->current();

            if ($opening !== null && ! Quantity::isZero($opening) && $branch !== null) {
                $adjust->handle($item, $branch->id, 'in', 'adjustment', $opening, $data['opening_unit_cost'], 'Stok awal', $user);
            }

            return $item;
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$item->name} ditambahkan ke stok."]);

        return back();
    }

    public function update(Request $request, InventoryItem $item, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('inventory.manage');

        $data = $request->validate([
            'name' => [$item->isIngredient() ? 'required' : 'prohibited', 'string', 'max:120'],
            'unit' => ['sometimes', 'string', 'in:'.implode(',', array_keys(InventoryItem::UNITS))],
            'min_stock' => ['required', 'string', 'regex:'.SaveInventoryItemRequest::QUANTITY],
        ], attributes: ['name' => 'nama', 'min_stock' => 'stok minimum']);

        if ($item->isIngredient()) {
            $duplicate = InventoryItem::query()->whereKeyNot($item->id)->whereRaw('lower(name) = ?', [mb_strtolower(trim($data['name']))])->exists();

            if ($duplicate) {
                throw ValidationException::withMessages(['name' => 'Nama ini sudah dipakai.']);
            }

            $item->name = trim($data['name']);
        }

        if (isset($data['unit']) && $data['unit'] !== $item->unit) {
            if (! $item->isIngredient() || StockMovement::query()->where('inventory_item_id', $item->id)->exists()) {
                throw ValidationException::withMessages(['unit' => 'Satuan tidak bisa diubah setelah ada pergerakan stok.']);
            }

            $item->unit = $data['unit'];
        }

        $item->min_stock = $data['min_stock'];
        $item->save();

        $audit->record('inventory_item.updated', $item, ['name' => $item->name]);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Barang diperbarui.']);

        return back();
    }

    public function destroy(InventoryItem $item, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('inventory.manage');

        // Archived, not deleted: its movements stay in the ledger.
        $item->delete();
        $audit->record('inventory_item.archived', $item, ['name' => $item->name]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$item->name} diarsipkan. Riwayat stoknya tetap tersimpan."]);

        return back();
    }

    public function adjust(AdjustStockRequest $request, InventoryItem $item, BranchContext $branches, AdjustStock $adjust): RedirectResponse
    {
        $user = $request->user();
        $branch = $branches->current();
        abort_if($user === null || $branch === null, 403);
        $data = $request->validated();

        $adjust->handle($item, $branch->id, $data['direction'], $data['type'], $data['quantity'], $data['unit_cost'] ?? null, $data['reason'], $user);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Stok '.$item->name.' disesuaikan.']);

        return back();
    }

    /**
     * @return array<string, mixed>
     */
    public static function present(InventoryItem $item): array
    {
        $variant = $item->variant;

        return [
            'id' => $item->id,
            'name' => $variant === null ? $item->name : ($variant->name === null ? $variant->product->name : $variant->product->name.' · '.$variant->name),
            'kind' => $item->isIngredient() ? 'ingredient' : 'variant',
            'unit' => $item->unit,
            'unit_label' => InventoryItem::UNITS[$item->unit] ?? $item->unit,
            'min_stock' => $item->min_stock,
        ];
    }

    /**
     * Sellable variants not counted yet and without a recipe.
     *
     * @return list<array{id: string, name: string}>
     */
    private function trackableVariants(): array
    {
        $tracked = InventoryItem::query()->whereNotNull('product_variant_id')->pluck('product_variant_id')->all();
        $withRecipe = RecipeLine::query()->distinct()->pluck('product_variant_id')->all();

        $variants = ProductVariant::query()
            ->with('product:id,name')
            ->whereHas('product')
            ->whereNotIn('id', [...$tracked, ...$withRecipe])
            ->get()
            ->map(fn (ProductVariant $variant): array => [
                'id' => $variant->id,
                'name' => $variant->name === null ? $variant->product->name : $variant->product->name.' · '.$variant->name,
            ])
            ->sortBy('name')
            ->values()
            ->all();

        return array_values($variants);
    }
}
