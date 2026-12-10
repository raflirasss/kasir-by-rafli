<?php

use App\Modules\Sales\Models\CashMovement;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\OrderItem;
use App\Modules\Sales\Models\Payment;
use Illuminate\Support\Str;

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
    $this->latte = sellable($this->business, 'Kopi Susu', 22_000, taxBp: 1000);
    $this->croissant = sellable($this->business, 'Croissant', 21_000);
});

function ordersOf(Business $business): int
{
    return tenancy()->runAs($business->tenant, fn () => Order::query()->count());
}

test('a cash sale is priced on the server and recorded completely', function () {
    openShift($this->owner, $this->business, 50_000);

    // 2 × 22.000 + 10% = 48.400, plus 21.000 = 69.400.
    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), cart([[$this->latte, 2], [$this->croissant, 1]], 69_400, tendered: 100_000))
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('pos'))
        ->assertInertiaFlash('sale.change', 30_600);

    tenancy()->runAs($this->business->tenant, function () {
        $order = Order::query()->sole();

        expect($order->status)->toBe('completed')
            ->and($order->payment_status)->toBe('paid')
            ->and($order->subtotal)->toBe(65_000)
            ->and($order->tax_total)->toBe(4_400)
            ->and($order->grand_total)->toBe(69_400)
            ->and($order->change_amount)->toBe(30_600)
            ->and($order->items_count)->toBe(3)
            ->and($order->number)->toMatch('/^PUSAT-\d{6}-0001$/')
            ->and($order->cashier_user_id)->toBe($this->owner->id);

        $line = OrderItem::query()->where('product_variant_id', $this->latte->id)->sole();
        expect($line->product_name)->toBe('Kopi Susu')
            ->and($line->unit_price)->toBe(22_000)
            ->and($line->tax_rate_bp)->toBe(1000)
            ->and($line->tax_amount)->toBe(4_400)
            ->and($line->line_total)->toBe(48_400);

        $payment = Payment::query()->sole();
        expect($payment->method)->toBe('cash')
            ->and($payment->amount)->toBe(69_400)
            ->and($payment->tendered)->toBe(100_000)
            ->and($payment->change_amount)->toBe(30_600)
            ->and($payment->confirmed_via)->toBe('cashier');

        // Only the net amount stays in the drawer.
        expect((int) CashMovement::query()->where('type', 'sale')->sum('amount'))->toBe(69_400);
    });
});

test('the line keeps its snapshot after the catalog changes', function () {
    openShift($this->owner, $this->business);

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), cart([[$this->croissant, 1]], 21_000))
        ->assertSessionHasNoErrors();

    tenancy()->runAs($this->business->tenant, function () {
        $this->croissant->update(['price' => 30_000]);
        $this->croissant->product->update(['name' => 'Croissant Baru']);

        $line = OrderItem::query()->sole();
        expect($line->product_name)->toBe('Croissant')->and($line->unit_price)->toBe(21_000);
    });
});

test('prices sent by the client are ignored and a stale total is refused', function () {
    openShift($this->owner, $this->business);

    $payload = cart([[$this->croissant, 1]], 1_000);
    $payload['items'][0]['unit_price'] = 1_000;
    $payload['grand_total'] = 1_000;

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), $payload)
        ->assertSessionHasErrors(['cart' => 'Harga berubah: total sekarang Rp 21.000. Periksa keranjang lalu bayar lagi.']);

    expect(ordersOf($this->business))->toBe(0);
});

test('a retried checkout returns the same order instead of charging twice', function () {
    openShift($this->owner, $this->business);
    $payload = cart([[$this->croissant, 1]], 21_000, clientUuid: (string) Str::uuid());

    actingInBusiness($this->owner, $this->business)->post(route('pos.checkout'), $payload)->assertInertiaFlash('sale.replayed', false);
    actingInBusiness($this->owner, $this->business)->post(route('pos.checkout'), $payload)->assertInertiaFlash('sale.replayed', true);

    expect(ordersOf($this->business))->toBe(1);
    expect(tenancy()->runAs($this->business->tenant, fn () => CashMovement::query()->where('type', 'sale')->count()))->toBe(1);
});

test('another cashier cannot replay someone else\'s checkout id', function () {
    $cashier = $this->business->addMember('cashier');
    openShift($this->owner, $this->business);
    openShift($cashier, $this->business);
    $payload = cart([[$this->croissant, 1]], 21_000);

    actingInBusiness($this->owner, $this->business)->post(route('pos.checkout'), $payload)->assertSessionHasNoErrors();
    actingInBusiness($cashier, $this->business)->post(route('pos.checkout'), $payload)->assertSessionHasErrors('cart');

    expect(ordersOf($this->business))->toBe(1);
});

test('checkout needs an open shift', function () {
    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), cart([[$this->croissant, 1]], 21_000))
        ->assertSessionHasErrors(['cart' => 'Buka shift terlebih dahulu.']);

    expect(ordersOf($this->business))->toBe(0);
});

test('cash short of the total is refused', function () {
    openShift($this->owner, $this->business);

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), cart([[$this->croissant, 1]], 21_000, tendered: 20_000))
        ->assertSessionHasErrors('tendered');

    expect(ordersOf($this->business))->toBe(0);
});

test('products of another business cannot be sold', function () {
    $other = createBusiness('Toko Lain');
    $foreign = sellable($other, 'Barang Lain', 5_000);
    openShift($this->owner, $this->business);

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), cart([[$foreign, 1]], 5_000))
        ->assertSessionHasErrors('cart');

    expect(ordersOf($this->business))->toBe(0)->and(ordersOf($other))->toBe(0);
});

test('inactive and archived products cannot be sold', function (string $change) {
    openShift($this->owner, $this->business);

    tenancy()->runAs($this->business->tenant, function () use ($change) {
        $product = $this->croissant->product;
        $change === 'inactive' ? $product->update(['is_active' => false]) : $product->delete();
    });

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), cart([[$this->croissant, 1]], 21_000))
        ->assertSessionHasErrors('cart');

    expect(ordersOf($this->business))->toBe(0);
})->with(['inactive', 'archived']);

test('order numbers run per branch and business day', function () {
    $dago = $this->business->addBranch('Cabang Dago', 'DAGO');
    $cashier = $this->business->addMember('cashier', [$dago]);
    openShift($this->owner, $this->business);
    openShift($cashier, $this->business);

    foreach ([$this->owner, $this->owner, $cashier] as $user) {
        actingInBusiness($user, $this->business)
            ->post(route('pos.checkout'), cart([[$this->croissant, 1]], 21_000))
            ->assertSessionHasNoErrors();
    }

    $numbers = tenancy()->runAs($this->business->tenant, fn () => Order::query()->orderBy('number')->pluck('number')->all());

    expect($numbers)->toHaveCount(3)
        ->and($numbers[0])->toMatch('/^DAGO-\d{6}-0001$/')
        ->and($numbers[1])->toMatch('/^PUSAT-\d{6}-0001$/')
        ->and($numbers[2])->toMatch('/^PUSAT-\d{6}-0002$/');
});

test('the cart is validated', function (array $override, string $field) {
    openShift($this->owner, $this->business);

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), [...cart([[$this->croissant, 1]], 21_000), ...$override])
        ->assertSessionHasErrors($field);
})->with([
    'empty cart' => [['items' => []], 'items'],
    'zero quantity' => [['items' => [['variant_id' => (string) Str::uuid(), 'quantity' => 0]]], 'items.0.quantity'],
    'not a uuid' => [['client_uuid' => 'abc'], 'client_uuid'],
    'negative cash' => [['tendered' => -1], 'tendered'],
]);

test('a member without pos.use cannot sell', function () {
    $member = $this->business->addMember('manager');
    $this->business->role('manager')->syncPermissionKeys(['order.view']);

    actingInBusiness($member, $this->business)
        ->post(route('pos.checkout'), cart([[$this->croissant, 1]], 21_000))
        ->assertForbidden();

    actingInBusiness($member, $this->business)->get(route('pos'))->assertForbidden();
});
