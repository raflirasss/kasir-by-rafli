<?php

namespace App\Modules\Sales\Support;

use App\Modules\Branches\Models\Branch;
use App\Modules\Catalog\Models\BranchVariantPrice;
use App\Modules\Catalog\Models\Discount;
use App\Modules\Catalog\Models\ModifierGroup;
use App\Modules\Catalog\Models\ModifierOption;
use App\Modules\Catalog\Models\ProductVariant;
use Illuminate\Validation\ValidationException;

/**
 * Prices a cart from the current catalog, for one branch. The single place
 * where a cart becomes money: checkout uses it to create the order, the
 * held-cart list to show an estimate. Mirrored in resources/js/lib/money.ts
 * for display only.
 *
 * Order of operations, all integer rupiah:
 *  1. unit price = branch price (or the variant price) + modifier deltas
 *  2. line amount = unit price × quantity (the "subtotal" of the line)
 *  3. the order discount is computed on the sum of line amounts and
 *     allocated to the lines in proportion to their amounts
 *  4. tax per line on (line amount − its discount share)
 *  5. service charge = branch rate × (subtotal − discount); not taxed
 *  6. grand total = Σ line totals + service charge
 *
 * @phpstan-type CartItem array{variant_id: string, quantity: int, note: string|null, modifier_option_ids?: list<string>}
 * @phpstan-type PricedModifier array{modifier_option_id: string, group_name: string, option_name: string, price_delta: int}
 * @phpstan-type PricedLine array{product_id: string, product_variant_id: string, product_name: string, variant_name: string|null, sku: string|null, unit_price: int, unit_cost: int|null, modifiers_amount: int, quantity: int, tax_name: string|null, tax_rate_bp: int, tax_inclusive: bool, line_subtotal: int, discount_amount: int, tax_amount: int, line_total: int, note: string|null, modifiers: list<PricedModifier>}
 * @phpstan-type Quote array{lines: list<PricedLine>, subtotal: int, discount_total: int, service_charge_bp: int, service_charge_total: int, tax_total: int, grand_total: int}
 */
final class CartPricer
{
    public const UNAVAILABLE = 'Ada produk yang sudah tidak dijual. Hapus dari keranjang.';

    /**
     * @param  list<CartItem>  $items
     * @return Quote
     *
     * @throws ValidationException when an item can no longer be sold or its
     *                             modifier choices are invalid
     */
    public function quote(array $items, Branch $branch, ?Discount $discount = null): array
    {
        $variantIds = array_values(array_unique(array_column($items, 'variant_id')));

        $variants = ProductVariant::query()
            ->with(['product' => fn ($query) => $query->with(['taxRate', 'modifierGroups.options'])])
            ->whereIn('id', $variantIds)
            ->get()
            ->keyBy('id');

        $branchPrices = BranchVariantPrice::query()
            ->where('branch_id', $branch->id)
            ->whereIn('product_variant_id', $variantIds)
            ->pluck('price', 'product_variant_id');

        $lines = [];

        foreach ($items as $item) {
            $variant = $variants->get($item['variant_id']);
            // `product` is null when the product was archived (soft-deleted).
            $product = $variant?->product;

            if ($variant === null || $product === null || ! $product->is_active) {
                throw ValidationException::withMessages(['cart' => self::UNAVAILABLE]);
            }

            if ($item['quantity'] < 1 || $item['quantity'] > LineTotals::MAX_QUANTITY) {
                throw ValidationException::withMessages(['cart' => 'Jumlah tidak valid.']);
            }

            $modifiers = $this->modifiers($product->name, $product->modifierGroups, $item['modifier_option_ids'] ?? []);
            $modifiersAmount = array_sum(array_column($modifiers, 'price_delta'));
            $basePrice = (int) ($branchPrices[$variant->id] ?? $variant->price);
            $unitPrice = $basePrice + $modifiersAmount;
            $tax = $product->taxRate;

            $lines[] = [
                'product_id' => $product->id,
                'product_variant_id' => $variant->id,
                'product_name' => $product->name,
                'variant_name' => $variant->name,
                'sku' => $variant->sku,
                'unit_price' => $unitPrice,
                'unit_cost' => $variant->cost,
                'modifiers_amount' => $modifiersAmount,
                'quantity' => $item['quantity'],
                'tax_name' => $tax?->name,
                'tax_rate_bp' => $tax->rate_bp ?? 0,
                'tax_inclusive' => $tax->is_inclusive ?? false,
                'line_subtotal' => $unitPrice * $item['quantity'],
                'discount_amount' => 0,
                'tax_amount' => 0,
                'line_total' => 0,
                'note' => $item['note'],
                'modifiers' => $modifiers,
            ];
        }

        $subtotal = array_sum(array_column($lines, 'line_subtotal'));
        $discountTotal = $discount?->amountFor($subtotal) ?? 0;
        $shares = LineTotals::allocate($discountTotal, array_column($lines, 'line_subtotal'));

        foreach ($lines as $index => $line) {
            $charged = LineTotals::forAmount($line['line_subtotal'] - $shares[$index], $line['tax_rate_bp'], $line['tax_inclusive']);
            $lines[$index]['discount_amount'] = $shares[$index];
            $lines[$index]['tax_amount'] = $charged->tax;
            $lines[$index]['line_total'] = $charged->total;
        }

        $serviceChargeBp = $branch->service_charge_bp;
        $serviceCharge = LineTotals::percentOf($subtotal - $discountTotal, $serviceChargeBp);

        return [
            'lines' => $lines,
            'subtotal' => $subtotal,
            'discount_total' => $discountTotal,
            'service_charge_bp' => $serviceChargeBp,
            'service_charge_total' => $serviceCharge,
            'tax_total' => array_sum(array_column($lines, 'tax_amount')),
            'grand_total' => array_sum(array_column($lines, 'line_total')) + $serviceCharge,
        ];
    }

    /**
     * Grand total at today's prices (no discount), or null when the cart
     * cannot be sold as it is.
     *
     * @param  list<CartItem>  $items
     */
    public function estimate(array $items, Branch $branch): ?int
    {
        try {
            return $this->quote($items, $branch)['grand_total'];
        } catch (ValidationException) {
            return null;
        }
    }

    /**
     * Validate the chosen options against the product's groups and return
     * their snapshots, in group order.
     *
     * @param  iterable<ModifierGroup>  $groups
     * @param  list<string>  $optionIds
     * @return list<PricedModifier>
     */
    private function modifiers(string $productName, iterable $groups, array $optionIds): array
    {
        if (count($optionIds) !== count(array_unique($optionIds))) {
            throw ValidationException::withMessages(['cart' => "Pilihan tambahan untuk {$productName} tidak valid."]);
        }

        $remaining = array_flip($optionIds);
        $chosen = [];

        foreach ($groups as $group) {
            $picked = $group->options->filter(fn (ModifierOption $option): bool => isset($remaining[$option->id]));

            if ($picked->count() < $group->min_select || $picked->count() > $group->max_select) {
                throw ValidationException::withMessages([
                    'cart' => "{$productName}: {$group->name} — {$group->ruleLabel()}.",
                ]);
            }

            foreach ($picked as $option) {
                unset($remaining[$option->id]);
                $chosen[] = [
                    'modifier_option_id' => $option->id,
                    'group_name' => $group->name,
                    'option_name' => $option->name,
                    'price_delta' => $option->price_delta,
                ];
            }
        }

        // Options that are archived, of another product or another tenant.
        if ($remaining !== []) {
            throw ValidationException::withMessages(['cart' => "Ada pilihan tambahan {$productName} yang sudah tidak tersedia. Hapus dari keranjang."]);
        }

        return $chosen;
    }
}
