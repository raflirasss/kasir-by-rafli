<?php

use App\Modules\Catalog\Models\BranchVariantPrice;
use App\Modules\Catalog\Models\Discount;
use App\Modules\Catalog\Models\ModifierGroup;
use App\Modules\Catalog\Models\ModifierOption;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Sales\Models\HeldCart;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\OrderItem;
use App\Modules\Sales\Models\OrderItemModifier;
use App\Modules\Sales\Support\LineTotals;

/*
 * Modifiers, order discounts, service charge and branch prices: all priced on
 * the server inside checkout.
 */

/**
 * A modifier group with options (name => price delta) attached to the
 * variant's product.
 *
 * @param  array<string, int>  $options
 * @return array<string, ModifierOption>
 */
function modifierGroup(Business $business, ProductVariant $variant, string $name, array $options, int $min = 0, int $max = 1): array
{
    return tenancy()->runAs($business->tenant, function () use ($variant, $name, $options, $min, $max): array {
        $group = ModifierGroup::query()->create(['name' => $name, 'min_select' => $min, 'max_select' => $max]);
        $created = [];

        foreach (array_keys($options) as $position => $option) {
            $created[$option] = $group->options()->create(['name' => $option, 'price_delta' => $options[$option], 'sort_order' => $position]);
        }

        $product = Product::query()->findOrFail($variant->product_id);
        $product->syncModifierGroups([...$product->modifierGroups()->pluck('modifier_groups.id')->all(), $group->id]);

        return $created;
    });
}

/**
 * @param  array<string, mixed>  $attributes
 */
function discount(Business $business, array $attributes): Discount
{
    return tenancy()->runAs($business->tenant, fn () => Discount::query()->create([
        'name' => 'Promo '.Str::random(5),
        'type' => Discount::PERCENT,
        'value' => 1000,
        'min_subtotal' => 0,
        'is_active' => true,
        ...$attributes,
    ]));
}

/**
 * @param  list<array{0: ProductVariant, 1: int, 2?: list<ModifierOption>}>  $lines
 * @return array<string, mixed>
 */
function pricedCart(array $lines, int $expectedTotal, ?Discount $discount = null): array
{
    return [
        'client_uuid' => (string) Str::uuid(),
        'items' => array_map(fn (array $line): array => [
            'variant_id' => $line[0]->id,
            'quantity' => $line[1],
            'note' => null,
            'modifier_option_ids' => array_map(fn (ModifierOption $option): string => $option->id, $line[2] ?? []),
        ], $lines),
        'discount_id' => $discount?->id,
        'expected_total' => $expectedTotal,
        'tendered' => $expectedTotal,
    ];
}

function lastOrder(Business $business): Order
{
    return tenancy()->runAs($business->tenant, fn () => Order::query()->with(['items.modifiers'])->latest('id')->firstOrFail());
}

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
    openShift($this->owner, $this->business);
});

test('the discount allocation always adds up and favours the larger remainder', function (int $total, array $weights, array $expected) {
    expect(LineTotals::allocate($total, $weights))->toBe($expected)
        ->and(array_sum(LineTotals::allocate($total, $weights)))->toBe($total === 0 || array_sum($weights) === 0 ? 0 : $total);
})->with([
    'even' => [100, [50, 50], [50, 50]],
    'remainder to the earlier line on a tie' => [1, [10, 10], [1, 0]],
    'proportional' => [10, [20_000, 10_000], [7, 3]],
    'three lines' => [100, [1, 1, 1], [34, 33, 33]],
    'nothing to allocate' => [0, [5, 5], [0, 0]],
]);

test('modifiers add to the unit price and are snapshotted on the line', function () {
    $latte = sellable($this->business, 'Es Kopi Aren', 24_000, taxBp: 1000);
    $sugar = modifierGroup($this->business, $latte, 'Gula', ['Normal' => 0, 'Sedikit' => 0], min: 1);
    $extra = modifierGroup($this->business, $latte, 'Tambahan', ['Extra shot' => 5_000, 'Oat milk' => 7_000], max: 2);

    // (24.000 + 5.000 + 7.000) × 2 = 72.000, PB1 10% = 7.200.
    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), pricedCart([[$latte, 2, [$sugar['Sedikit'], $extra['Extra shot'], $extra['Oat milk']]]], 79_200))
        ->assertSessionHasNoErrors();

    $order = lastOrder($this->business);
    /** @var OrderItem $line */
    $line = $order->items->first();

    expect($order->grand_total)->toBe(79_200)
        ->and($line->unit_price)->toBe(36_000)
        ->and($line->modifiers_amount)->toBe(12_000)
        ->and($line->modifiers->pluck('option_name')->all())->toBe(['Sedikit', 'Extra shot', 'Oat milk'])
        ->and($line->modifiers->pluck('group_name')->unique()->values()->all())->toBe(['Gula', 'Tambahan']);

    // Renaming or repricing the option later does not touch the sale.
    tenancy()->runAs($this->business->tenant, fn () => $extra['Extra shot']->update(['name' => 'Double', 'price_delta' => 9_000]));
    expect(tenancy()->runAs($this->business->tenant, fn () => OrderItemModifier::query()->where('option_name', 'Extra shot')->value('price_delta')))->toBe(5_000);
});

test('modifier rules are enforced on the server', function () {
    $latte = sellable($this->business, 'Es Kopi Aren', 24_000);
    $sugar = modifierGroup($this->business, $latte, 'Gula', ['Normal' => 0, 'Sedikit' => 0], min: 1);
    $tea = sellable($this->business, 'Teh', 8_000);
    $other = modifierGroup($this->business, $tea, 'Es', ['Banyak' => 0]);
    $foreign = createBusiness('Toko Lain');
    $foreignOption = modifierGroup($foreign, sellable($foreign, 'Kopi', 1_000), 'Gula', ['Normal' => 0]);

    $attempts = [
        'required group missing' => [[$latte, 1, []], 24_000],
        'two picks in a pick-one group' => [[$latte, 1, [$sugar['Normal'], $sugar['Sedikit']]], 24_000],
        'option of another product' => [[$latte, 1, [$sugar['Normal'], $other['Banyak']]], 24_000],
        'option of another business' => [[$latte, 1, [$sugar['Normal'], $foreignOption['Normal']]], 24_000],
    ];

    foreach ($attempts as $line) {
        actingInBusiness($this->owner, $this->business)
            ->post(route('pos.checkout'), pricedCart([$line[0]], $line[1]))
            ->assertSessionHasErrors('cart');
    }

    tenancy()->runAs($this->business->tenant, fn () => $sugar['Sedikit']->delete());
    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), pricedCart([[$latte, 1, [$sugar['Sedikit']]]], 24_000))
        ->assertSessionHasErrors('cart');

    expect(tenancy()->runAs($this->business->tenant, fn () => Order::query()->count()))->toBe(0);
});

test('an order discount is allocated to lines and tax is charged on the discounted amount', function () {
    $coffee = sellable($this->business, 'Kopi', 30_000, taxBp: 1000);
    $cake = sellable($this->business, 'Kue', 20_000);
    $member = discount($this->business, ['type' => Discount::PERCENT, 'value' => 1000]);

    // Subtotal 50.000, discount 5.000 split 3.000 / 2.000.
    // Coffee taxed on 27.000 → 2.700. Total 45.000 + 2.700 = 47.700.
    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), pricedCart([[$coffee, 1], [$cake, 1]], 47_700, $member))
        ->assertSessionHasNoErrors();

    $order = lastOrder($this->business);

    expect($order->subtotal)->toBe(50_000)
        ->and($order->discount_total)->toBe(5_000)
        ->and($order->tax_total)->toBe(2_700)
        ->and($order->grand_total)->toBe(47_700)
        ->and($order->discount_name)->toBe($member->name)
        ->and($order->discount_value)->toBe(1000)
        ->and($order->items->pluck('discount_amount')->all())->toBe([3_000, 2_000])
        ->and($order->items->sum('line_total'))->toBe(47_700);
});

test('a fixed discount respects its minimum spend and never exceeds the subtotal', function () {
    $coffee = sellable($this->business, 'Kopi', 30_000);
    $fixed = discount($this->business, ['type' => Discount::FIXED, 'value' => 5_000, 'min_subtotal' => 50_000]);

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), pricedCart([[$coffee, 1]], 30_000, $fixed))
        ->assertSessionHasErrors('cart');

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), pricedCart([[$coffee, 2]], 55_000, $fixed))
        ->assertSessionHasNoErrors();

    $big = discount($this->business, ['type' => Discount::FIXED, 'value' => 999_999]);
    $amount = tenancy()->runAs($this->business->tenant, fn () => $big->amountFor(30_000));
    expect($amount)->toBe(30_000);
});

test('discounts need discount.apply and must be active and in schedule', function () {
    $coffee = sellable($this->business, 'Kopi', 30_000);
    $cashier = $this->business->addMember('cashier');
    openShift($cashier, $this->business);
    $member = discount($this->business, []);

    actingInBusiness($cashier, $this->business)
        ->post(route('pos.checkout'), pricedCart([[$coffee, 1]], 27_000, $member))
        ->assertSessionHasErrors('cart');

    $cases = [
        discount($this->business, ['is_active' => false]),
        discount($this->business, ['starts_at' => now()->addDay()]),
        discount($this->business, ['starts_at' => now()->subDays(2), 'ends_at' => now()->subDay()]),
    ];

    foreach ($cases as $unavailable) {
        actingInBusiness($this->owner, $this->business)
            ->post(route('pos.checkout'), pricedCart([[$coffee, 1]], 27_000, $unavailable))
            ->assertSessionHasErrors('cart');
    }

    $foreign = createBusiness('Toko Lain');
    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), pricedCart([[$coffee, 1]], 27_000, discount($foreign, [])))
        ->assertSessionHasErrors('cart');

    expect(tenancy()->runAs($this->business->tenant, fn () => Order::query()->count()))->toBe(0);

    // Cashiers do not even see the discount list.
    actingInBusiness($cashier, $this->business)->get(route('pos'))->assertInertia(fn ($page) => $page->where('discounts', []));
    actingInBusiness($this->owner, $this->business)->get(route('pos'))->assertInertia(fn ($page) => $page->has('discounts', 1));
});

test('the branch service charge is added after discount and is not taxed', function () {
    tenancy()->runAs($this->business->tenant, fn () => $this->business->mainBranch()->update(['service_charge_bp' => 500]));
    $coffee = sellable($this->business, 'Kopi', 40_000, taxBp: 1000);
    $member = discount($this->business, ['value' => 1000]);

    // 40.000 − 4.000 = 36.000; tax 3.600; service 5% of 36.000 = 1.800.
    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), pricedCart([[$coffee, 1]], 41_400, $member))
        ->assertSessionHasNoErrors();

    $order = lastOrder($this->business);

    expect($order->service_charge_bp)->toBe(500)
        ->and($order->service_charge_total)->toBe(1_800)
        ->and($order->tax_total)->toBe(3_600)
        ->and($order->grand_total)->toBe(41_400);

    actingInBusiness($this->owner, $this->business)
        ->get(route('orders.show', $order))
        ->assertInertia(fn ($page) => $page->where('order.service_charge_total', 1_800)->where('order.discount_total', 4_000));
});

test('a branch price overrides the variant price in that branch only', function () {
    $coffee = sellable($this->business, 'Kopi', 20_000);
    $dago = $this->business->addBranch('Cabang Dago', 'DAGO');
    tenancy()->runAs($this->business->tenant, fn () => BranchVariantPrice::query()->create([
        'branch_id' => $dago->id, 'product_variant_id' => $coffee->id, 'price' => 25_000,
    ]));

    // Main branch keeps 20.000.
    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), pricedCart([[$coffee, 1]], 20_000))
        ->assertSessionHasNoErrors();

    $cashier = $this->business->addMember('cashier', [$dago]);
    openShift($cashier, $this->business);

    actingInBusiness($cashier, $this->business)->get(route('pos'))
        ->assertInertia(fn ($page) => $page->where('products.0.variants.0.price', 25_000));

    actingInBusiness($cashier, $this->business)
        ->post(route('pos.checkout'), pricedCart([[$coffee, 1]], 20_000))
        ->assertSessionHasErrors('cart');

    actingInBusiness($cashier, $this->business)
        ->post(route('pos.checkout'), pricedCart([[$coffee, 1]], 25_000))
        ->assertSessionHasNoErrors();

    expect(lastOrder($this->business)->items->first()?->unit_price)->toBe(25_000);
});

test('held carts keep modifier choices', function () {
    $latte = sellable($this->business, 'Es Kopi Aren', 24_000);
    $sugar = modifierGroup($this->business, $latte, 'Gula', ['Normal' => 0, 'Sedikit' => 0], min: 1);

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.held.store'), ['label' => null, 'items' => [['variant_id' => $latte->id, 'quantity' => 1, 'modifier_option_ids' => []]]])
        ->assertSessionHasErrors('cart');

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.held.store'), ['label' => 'Meja 1', 'items' => [['variant_id' => $latte->id, 'quantity' => 1, 'modifier_option_ids' => [$sugar['Sedikit']->id]]]])
        ->assertSessionHasNoErrors();

    $held = tenancy()->runAs($this->business->tenant, fn () => HeldCart::query()->sole());

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.held.resume', $held))
        ->assertInertiaFlash('resumed.items.0.modifier_option_ids', [$sugar['Sedikit']->id]);
});
