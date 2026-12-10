<?php

use App\Modules\Audit\Models\AuditLog;
use App\Modules\Catalog\Models\BranchVariantPrice;
use App\Modules\Catalog\Models\Discount;
use App\Modules\Catalog\Models\ModifierGroup;
use App\Modules\Catalog\Models\ModifierOption;
use App\Modules\Catalog\Models\Product;

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
});

/**
 * @return array<string, mixed>
 */
function groupPayload(array $overrides = []): array
{
    return [
        'name' => 'Gula',
        'min_select' => 1,
        'max_select' => 1,
        'options' => [
            ['id' => null, 'name' => 'Normal', 'price_delta' => 0],
            ['id' => null, 'name' => 'Sedikit', 'price_delta' => 0],
        ],
        ...$overrides,
    ];
}

test('a manager creates and edits a modifier group; removed options are archived', function () {
    actingInBusiness($this->owner, $this->business)
        ->post(route('catalog.modifier-groups.store'), groupPayload())
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('catalog.settings'));

    $group = tenancy()->runAs($this->business->tenant, fn () => ModifierGroup::query()->with('options')->sole());
    $normal = $group->options->firstWhere('name', 'Normal');

    actingInBusiness($this->owner, $this->business)
        ->put(route('catalog.modifier-groups.update', $group), groupPayload([
            'options' => [
                ['id' => $normal?->id, 'name' => 'Normal', 'price_delta' => 0],
                ['id' => null, 'name' => 'Tanpa gula', 'price_delta' => 0],
            ],
        ]))
        ->assertSessionHasNoErrors();

    tenancy()->runAs($this->business->tenant, function () {
        expect(ModifierOption::query()->pluck('name')->sort()->values()->all())->toBe(['Normal', 'Tanpa gula'])
            ->and(ModifierOption::withTrashed()->whereNotNull('deleted_at')->pluck('name')->all())->toBe(['Sedikit'])
            ->and(AuditLog::query()->where('event', 'like', 'modifier_group.%')->count())->toBe(2);
    });

    actingInBusiness($this->owner, $this->business)->get(route('catalog.settings'))
        ->assertInertia(fn ($page) => $page->has('modifierGroups', 1)->where('modifierGroups.0.rule', 'Pilih 1'));
});

test('modifier group input is validated', function (array $overrides, string $field) {
    actingInBusiness($this->owner, $this->business)
        ->post(route('catalog.modifier-groups.store'), groupPayload($overrides))
        ->assertSessionHasErrors($field);
})->with([
    'max below min' => [['min_select' => 2, 'max_select' => 1], 'max_select'],
    'min above options' => [['min_select' => 3, 'max_select' => 3], 'min_select'],
    'duplicate option names' => [['options' => [['name' => 'A', 'price_delta' => 0], ['name' => 'a', 'price_delta' => 0]]], 'options'],
    'negative price' => [['options' => [['name' => 'A', 'price_delta' => -1]]], 'options.0.price_delta'],
    'no options' => [['options' => []], 'options'],
]);

test('an option id from another group cannot be hijacked', function () {
    actingInBusiness($this->owner, $this->business)->post(route('catalog.modifier-groups.store'), groupPayload());
    actingInBusiness($this->owner, $this->business)->post(route('catalog.modifier-groups.store'), groupPayload(['name' => 'Es']));

    $groups = tenancy()->runAs($this->business->tenant, fn () => ModifierGroup::query()->with('options')->get()->keyBy('name'));
    $sugar = $groups['Gula'];
    $ice = $groups['Es'];

    actingInBusiness($this->owner, $this->business)
        ->put(route('catalog.modifier-groups.update', $sugar), groupPayload(['name' => 'Es', 'options' => [['id' => $sugar->options->first()?->id, 'name' => 'X', 'price_delta' => 0]]]))
        ->assertSessionHasErrors('name');

    actingInBusiness($this->owner, $this->business)
        ->put(route('catalog.modifier-groups.update', $ice), groupPayload(['name' => 'Es', 'options' => [['id' => $sugar->options->first()?->id, 'name' => 'X', 'price_delta' => 0]]]))
        ->assertSessionHasErrors('options');
});

test('discounts are created with local schedule times stored in UTC', function () {
    actingInBusiness($this->owner, $this->business)
        ->post(route('catalog.discounts.store'), [
            'name' => 'Promo Pagi',
            'type' => 'percent',
            'value' => 1500,
            'min_subtotal' => 0,
            'is_active' => true,
            'starts_at' => '2026-12-24T07:00',
            'ends_at' => '2026-12-24T10:00',
        ])
        ->assertSessionHasNoErrors();

    $discount = tenancy()->runAs($this->business->tenant, fn () => Discount::query()->sole());

    // Asia/Jakarta is UTC+7.
    expect($discount->starts_at?->utc()->format('Y-m-d H:i'))->toBe('2026-12-24 00:00')
        ->and($discount->label())->toBe('Promo Pagi 15%');

    actingInBusiness($this->owner, $this->business)->get(route('catalog.settings'))
        ->assertInertia(fn ($page) => $page->where('discounts.0.starts_at', '2026-12-24T07:00'));
});

test('discount input is validated', function (array $overrides, string $field) {
    actingInBusiness($this->owner, $this->business)
        ->post(route('catalog.discounts.store'), [
            'name' => 'Promo', 'type' => 'percent', 'value' => 1000, 'min_subtotal' => 0, 'is_active' => true, ...$overrides,
        ])
        ->assertSessionHasErrors($field);
})->with([
    'percent above 100' => [['value' => 10_001], 'value'],
    'zero' => [['value' => 0], 'value'],
    'unknown type' => [['type' => 'bogo'], 'type'],
    'end before start' => [['starts_at' => '2026-12-24T10:00', 'ends_at' => '2026-12-24T07:00'], 'ends_at'],
]);

test('catalog extras need catalog.manage and stay inside the business', function () {
    $cashier = $this->business->addMember('cashier');

    actingInBusiness($cashier, $this->business)->post(route('catalog.modifier-groups.store'), groupPayload())->assertForbidden();
    actingInBusiness($cashier, $this->business)->post(route('catalog.discounts.store'), ['name' => 'X'])->assertForbidden();

    $other = createBusiness('Toko Lain');
    actingInBusiness($other->owner, $other)->post(route('catalog.modifier-groups.store'), groupPayload());
    $foreign = tenancy()->runAs($other->tenant, fn () => ModifierGroup::query()->sole());

    actingInBusiness($this->owner, $this->business)->put(route('catalog.modifier-groups.update', $foreign), groupPayload())->assertNotFound();
    actingInBusiness($this->owner, $this->business)->delete(route('catalog.modifier-groups.destroy', $foreign))->assertNotFound();
});

test('a product stores its modifier groups and branch prices, refusing other businesses\' ids', function () {
    actingInBusiness($this->owner, $this->business)->post(route('catalog.modifier-groups.store'), groupPayload());
    $group = tenancy()->runAs($this->business->tenant, fn () => ModifierGroup::query()->sole());
    $dago = $this->business->addBranch('Cabang Dago', 'DAGO');

    $payload = fn (array $overrides = []): array => [
        'name' => 'Es Kopi Aren',
        'category_id' => null,
        'tax_rate_id' => null,
        'is_active' => true,
        'has_variants' => false,
        'modifier_group_ids' => [$group->id],
        'variants' => [[
            'id' => null, 'name' => null, 'sku' => null, 'barcode' => null, 'price' => 24_000, 'cost' => null,
            'branch_prices' => [['branch_id' => $dago->id, 'price' => 26_000]],
        ]],
        ...$overrides,
    ];

    actingInBusiness($this->owner, $this->business)->post(route('catalog.products.store'), $payload())->assertSessionHasNoErrors();

    $product = tenancy()->runAs($this->business->tenant, fn () => Product::query()->with(['modifierGroups', 'variants'])->sole());
    expect($product->modifierGroups->pluck('id')->all())->toBe([$group->id])
        ->and(tenancy()->runAs($this->business->tenant, fn () => BranchVariantPrice::query()->value('price')))->toBe(26_000);

    actingInBusiness($this->owner, $this->business)->get(route('catalog.products.edit', $product))
        ->assertInertia(fn ($page) => $page->where('product.modifier_group_ids', [$group->id])
            ->where('product.variants.0.branch_prices.0.price', 26_000));

    // Clearing the branch price removes the override.
    $variant = $product->variants->first();
    actingInBusiness($this->owner, $this->business)->put(route('catalog.products.update', $product), $payload([
        'modifier_group_ids' => [],
        'variants' => [['id' => $variant?->id, 'name' => null, 'sku' => null, 'barcode' => null, 'price' => 24_000, 'cost' => null, 'branch_prices' => []]],
    ]))->assertSessionHasNoErrors();

    expect(tenancy()->runAs($this->business->tenant, fn () => BranchVariantPrice::query()->count()))->toBe(0);

    $other = createBusiness('Toko Lain');
    actingInBusiness($other->owner, $other)->post(route('catalog.modifier-groups.store'), groupPayload());
    $foreignGroup = tenancy()->runAs($other->tenant, fn () => ModifierGroup::query()->sole());

    actingInBusiness($this->owner, $this->business)
        ->post(route('catalog.products.store'), $payload(['name' => 'A', 'modifier_group_ids' => [$foreignGroup->id]]))
        ->assertSessionHasErrors('modifier_group_ids.0');

    actingInBusiness($this->owner, $this->business)
        ->post(route('catalog.products.store'), $payload([
            'name' => 'B',
            'variants' => [['id' => null, 'name' => null, 'sku' => null, 'barcode' => null, 'price' => 1, 'cost' => null,
                'branch_prices' => [['branch_id' => $other->mainBranch()->id, 'price' => 1]]]],
        ]))
        ->assertSessionHasErrors('variants.0.branch_prices.0.branch_id');
});

test('branches store a service charge', function () {
    $branch = $this->business->mainBranch();

    actingInBusiness($this->owner, $this->business)
        ->patch(route('branches.update', $branch), [
            'name' => $branch->name, 'code' => $branch->code, 'is_active' => true, 'service_charge_bp' => 500,
        ])
        ->assertSessionHasNoErrors();

    expect(tenancy()->runAs($this->business->tenant, fn () => $branch->fresh()?->service_charge_bp))->toBe(500);

    actingInBusiness($this->owner, $this->business)
        ->patch(route('branches.update', $branch), ['name' => $branch->name, 'code' => $branch->code, 'is_active' => true, 'service_charge_bp' => 3_001])
        ->assertSessionHasErrors('service_charge_bp');
});
