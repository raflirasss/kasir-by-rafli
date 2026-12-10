<?php

namespace App\Modules\Inventory\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Inventory\Actions\SaveRecipe;
use App\Modules\Inventory\Http\Requests\SaveInventoryItemRequest;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Inventory\Models\RecipeLine;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Recipes: which ingredients one sold unit of a variant uses.
 */
class RecipeController extends Controller
{
    public function index(): Response
    {
        Gate::authorize('inventory.manage');

        $recipes = RecipeLine::query()->with('item')->get()->groupBy('product_variant_id');
        $tracked = InventoryItem::query()->whereNotNull('product_variant_id')->pluck('product_variant_id')->all();

        $variants = ProductVariant::query()
            ->with('product:id,name')
            ->whereHas('product')
            ->get()
            ->map(fn (ProductVariant $variant): array => [
                'id' => $variant->id,
                'name' => $variant->name === null ? $variant->product->name : $variant->product->name.' · '.$variant->name,
                'tracked' => in_array($variant->id, $tracked, true),
                'lines' => ($recipes->get($variant->id) ?? collect())->map(fn (RecipeLine $line): array => [
                    'inventory_item_id' => $line->inventory_item_id,
                    'name' => $line->item->name,
                    'unit_label' => InventoryItem::UNITS[$line->item->unit] ?? $line->item->unit,
                    'quantity' => $line->quantity,
                    'archived' => $line->item->deleted_at !== null,
                ])->values(),
            ])
            ->sortBy('name')
            ->values();

        return Inertia::render('inventory/recipes', [
            'variants' => $variants,
            'ingredients' => InventoryItem::query()->whereNull('product_variant_id')->orderBy('name')->get()
                ->map(fn (InventoryItem $item): array => [
                    'id' => $item->id,
                    'name' => $item->name,
                    'unit_label' => InventoryItem::UNITS[$item->unit] ?? $item->unit,
                ]),
        ]);
    }

    public function update(Request $request, ProductVariant $variant, SaveRecipe $save, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('inventory.manage');

        $data = $request->validate([
            'lines' => ['present', 'array', 'max:30'],
            'lines.*.inventory_item_id' => ['required', 'uuid', 'distinct'],
            'lines.*.quantity' => ['required', 'string', 'regex:'.SaveInventoryItemRequest::QUANTITY, 'not_regex:/^0+(\.0+)?$/'],
        ], [
            'lines.*.quantity.regex' => 'Isi angka, maksimal 3 angka di belakang koma.',
            'lines.*.quantity.not_regex' => 'Jumlah harus lebih dari nol.',
            'lines.*.inventory_item_id.distinct' => 'Bahan ini sudah ada di resep.',
        ]);

        $lines = array_map(fn (array $line): array => [
            'inventory_item_id' => (string) $line['inventory_item_id'],
            'quantity' => (string) $line['quantity'],
        ], array_values($data['lines']));

        $save->handle($variant, $lines);
        $audit->record('recipe.updated', $variant, ['name' => $variant->product->name, 'lines' => count($lines)]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Resep disimpan.']);

        return back();
    }
}
