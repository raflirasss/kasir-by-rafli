<?php

namespace App\Modules\Inventory\Actions;

use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Inventory\Models\RecipeLine;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Replace a variant's recipe. A variant counted directly as an inventory
 * item has no recipe: one or the other, so a sale never deducts twice by
 * accident.
 */
final class SaveRecipe
{
    /**
     * @param  list<array{inventory_item_id: string, quantity: string}>  $lines
     */
    public function handle(ProductVariant $variant, array $lines): void
    {
        if ($lines !== [] && InventoryItem::query()->where('product_variant_id', $variant->id)->exists()) {
            throw ValidationException::withMessages(['lines' => 'Stok produk ini dihitung langsung per pcs, jadi tidak memakai resep.']);
        }

        $items = InventoryItem::query()->whereIn('id', array_column($lines, 'inventory_item_id'))->pluck('id')->all();

        foreach ($lines as $index => $line) {
            if (! in_array($line['inventory_item_id'], $items, true)) {
                throw ValidationException::withMessages(["lines.{$index}.inventory_item_id" => 'Bahan tidak ditemukan.']);
            }
        }

        DB::transaction(function () use ($variant, $lines): void {
            RecipeLine::query()->where('product_variant_id', $variant->id)->delete();

            foreach ($lines as $line) {
                $recipe = new RecipeLine;
                $recipe->product_variant_id = $variant->id;
                $recipe->inventory_item_id = $line['inventory_item_id'];
                $recipe->quantity = $line['quantity'];
                $recipe->save();
            }
        });
    }
}
