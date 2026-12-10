<?php

use App\Modules\Audit\Models\AuditLog;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Sales\Models\HeldCart;

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
    $this->tea = sellable($this->business, 'Teh', 10_000, taxBp: 1000);
});

/**
 * @return array<string, mixed>
 */
function holdPayload(ProductVariant $variant, int $quantity = 2, ?string $label = 'Meja 3'): array
{
    return [
        'label' => $label,
        'items' => [['variant_id' => $variant->id, 'quantity' => $quantity, 'note' => 'tanpa gula']],
    ];
}

function heldIn(Business $business): int
{
    return tenancy()->runAs($business->tenant, fn () => HeldCart::query()->count());
}

test('a cart is held for the branch and listed at today\'s prices', function () {
    openShift($this->owner, $this->business);

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.held.store'), holdPayload($this->tea))
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('pos'));

    // Price changes after holding; the list shows the current price.
    tenancy()->runAs($this->business->tenant, fn () => $this->tea->update(['price' => 12_000]));

    actingInBusiness($this->owner, $this->business)->get(route('pos'))
        ->assertInertia(fn ($page) => $page->component('pos/index')
            ->has('held', 1)
            ->where('held.0.label', 'Meja 3')
            ->where('held.0.items_count', 2)
            ->where('held.0.total', 26_400));
});

test('resuming returns the items once and removes the held cart', function () {
    openShift($this->owner, $this->business);
    $cashier = $this->business->addMember('cashier');
    openShift($cashier, $this->business);

    actingInBusiness($this->owner, $this->business)->post(route('pos.held.store'), holdPayload($this->tea));
    $cart = tenancy()->runAs($this->business->tenant, fn () => HeldCart::query()->sole());

    // Another cashier of the same branch picks it up.
    actingInBusiness($cashier, $this->business)
        ->post(route('pos.held.resume', $cart))
        ->assertRedirect(route('pos'))
        ->assertInertiaFlash('resumed.label', 'Meja 3')
        ->assertInertiaFlash('resumed.items.0.variant_id', $this->tea->id)
        ->assertInertiaFlash('resumed.items.0.quantity', 2)
        ->assertInertiaFlash('resumed.items.0.note', 'tanpa gula');

    expect(heldIn($this->business))->toBe(0);

    actingInBusiness($this->owner, $this->business)->post(route('pos.held.resume', $cart))->assertNotFound();
});

test('a held cart can be discarded and the discard is logged', function () {
    actingInBusiness($this->owner, $this->business)->post(route('pos.held.store'), holdPayload($this->tea));
    $cart = tenancy()->runAs($this->business->tenant, fn () => HeldCart::query()->sole());

    actingInBusiness($this->owner, $this->business)->delete(route('pos.held.destroy', $cart))->assertRedirect(route('pos'));

    expect(heldIn($this->business))->toBe(0)
        ->and(tenancy()->runAs($this->business->tenant, fn () => AuditLog::query()->where('event', 'cart.discarded')->count()))->toBe(1);
});

test('held carts stay in their branch', function () {
    $dago = $this->business->addBranch('Cabang Dago', 'DAGO');
    $dagoCashier = $this->business->addMember('cashier', [$dago]);
    openShift($dagoCashier, $this->business);

    actingInBusiness($this->owner, $this->business)->post(route('pos.held.store'), holdPayload($this->tea));
    $cart = tenancy()->runAs($this->business->tenant, fn () => HeldCart::query()->sole());

    actingInBusiness($dagoCashier, $this->business)->get(route('pos'))->assertInertia(fn ($page) => $page->has('held', 0));
    actingInBusiness($dagoCashier, $this->business)->post(route('pos.held.resume', $cart))->assertSessionHasErrors('cart');
    actingInBusiness($dagoCashier, $this->business)->delete(route('pos.held.destroy', $cart))->assertForbidden();

    expect(heldIn($this->business))->toBe(1);
});

test('held carts of another business are not found', function () {
    $other = createBusiness('Toko Lain');
    actingInBusiness($other->owner, $other)->post(route('pos.held.store'), holdPayload(sellable($other, 'Kopi', 5_000)));
    $foreign = tenancy()->runAs($other->tenant, fn () => HeldCart::query()->sole());

    actingInBusiness($this->owner, $this->business)->post(route('pos.held.resume', $foreign))->assertNotFound();
    actingInBusiness($this->owner, $this->business)->delete(route('pos.held.destroy', $foreign))->assertNotFound();
    expect(heldIn($other))->toBe(1);
});

test('only sellable products can be held', function () {
    $other = createBusiness('Toko Lain');

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.held.store'), holdPayload(sellable($other, 'Asing', 1_000)))
        ->assertSessionHasErrors('cart');

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.held.store'), ['label' => null, 'items' => []])
        ->assertSessionHasErrors('items');

    expect(heldIn($this->business))->toBe(0);
});

test('the number of held carts per branch is capped', function () {
    tenancy()->runAs($this->business->tenant, function () {
        $branch = $this->business->mainBranch();

        foreach (range(1, HeldCart::MAX_PER_BRANCH) as $i) {
            $cart = new HeldCart;
            $cart->branch_id = $branch->id;
            $cart->items = [['variant_id' => $this->tea->id, 'quantity' => 1, 'note' => null]];
            $cart->held_by_user_id = $this->owner->id;
            $cart->save();
        }
    });

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.held.store'), holdPayload($this->tea))
        ->assertSessionHasErrors('cart');
});

test('holding needs pos.use', function () {
    $member = $this->business->addMember('manager');
    $this->business->role('manager')->syncPermissionKeys(['order.view']);

    actingInBusiness($member, $this->business)->post(route('pos.held.store'), holdPayload($this->tea))->assertForbidden();
});
