<?php

use App\Models\User;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Sales\Models\CashMovement;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\Payment;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
    $this->item = sellable($this->business, 'Teh', 10_000);
});

function sell(User $user, Business $business, ProductVariant $variant, int $qty = 1): Order
{
    $payload = cart([[$variant, $qty]], $variant->price * $qty);

    actingInBusiness($user, $business)
        ->post(route('pos.checkout'), $payload)
        ->assertSessionHasNoErrors();

    return tenancy()->runAs($business->tenant, fn () => Order::query()->where('client_uuid', $payload['client_uuid'])->sole());
}

test('history shows the branch\'s orders with totals of completed sales', function () {
    openShift($this->owner, $this->business);
    sell($this->owner, $this->business, $this->item, 2);
    sell($this->owner, $this->business, $this->item);

    actingInBusiness($this->owner, $this->business)->get(route('orders.index'))
        ->assertInertia(fn ($page) => $page->component('orders/index')
            ->has('orders.data', 2)
            ->where('summary.orders', 2)
            ->where('summary.revenue', 30_000));
});

test('a member limited to one branch sees only that branch\'s orders', function () {
    $dago = $this->business->addBranch('Cabang Dago', 'DAGO');
    $cashier = $this->business->addMember('cashier', [$dago]);
    openShift($this->owner, $this->business);
    openShift($cashier, $this->business);
    $mainOrder = sell($this->owner, $this->business, $this->item);
    $dagoOrder = sell($cashier, $this->business, $this->item);

    actingInBusiness($cashier, $this->business)->get(route('orders.index'))
        ->assertInertia(fn ($page) => $page->has('orders.data', 1)->where('orders.data.0.id', $dagoOrder->id));

    actingInBusiness($cashier, $this->business)->get(route('orders.show', $mainOrder))->assertForbidden();
    actingInBusiness($cashier, $this->business)->get(route('orders.receipt', $mainOrder))->assertForbidden();
    actingInBusiness($cashier, $this->business)->get(route('orders.receipt', $dagoOrder))->assertOk();
});

test('orders of another business are not found', function () {
    $other = createBusiness('Toko Lain');
    openShift($other->owner, $other);
    $foreign = sell($other->owner, $other, sellable($other, 'Kopi', 5_000));

    actingInBusiness($this->owner, $this->business)->get(route('orders.show', $foreign))->assertNotFound();
    actingInBusiness($this->owner, $this->business)->post(route('orders.void', $foreign), ['reason' => 'Coba'])->assertNotFound();
});

test('voiding returns the cash and keeps the record', function () {
    openShift($this->owner, $this->business, 50_000);
    $order = sell($this->owner, $this->business, $this->item, 2);

    actingInBusiness($this->owner, $this->business)
        ->post(route('orders.void', $order), ['reason' => 'Pelanggan batal'])
        ->assertRedirect(route('orders.show', $order));

    tenancy()->runAs($this->business->tenant, function () use ($order) {
        $order->refresh();
        expect($order->status)->toBe('voided')
            ->and($order->payment_status)->toBe('refunded')
            ->and($order->void_reason)->toBe('Pelanggan batal')
            ->and($order->grand_total)->toBe(20_000)
            ->and($order->items()->count())->toBe(1)
            ->and(Payment::query()->sole()->status)->toBe('refunded');

        expect(CashMovement::query()->where('type', 'void')->sole()->amount)->toBe(-20_000);
        expect(CashSession::query()->sole()->expectedCash())->toBe(50_000);
    });

    // Not twice.
    actingInBusiness($this->owner, $this->business)
        ->post(route('orders.void', $order), ['reason' => 'Lagi'])
        ->assertSessionHasErrors('reason');

    // Voided sales do not count as revenue.
    actingInBusiness($this->owner, $this->business)->get(route('orders.index'))
        ->assertInertia(fn ($page) => $page->where('summary.orders', 0)->where('summary.revenue', 0));
});

test('a void needs a reason and the order.void permission', function () {
    $cashier = $this->business->addMember('cashier');
    openShift($cashier, $this->business);
    $order = sell($cashier, $this->business, $this->item);

    actingInBusiness($cashier, $this->business)->post(route('orders.void', $order), ['reason' => 'Salah input'])->assertForbidden();
    actingInBusiness($this->owner, $this->business)->post(route('orders.void', $order), ['reason' => ''])->assertSessionHasErrors('reason');
    actingInBusiness($this->owner, $this->business)->post(route('orders.void', $order), ['reason' => 'Salah input'])->assertSessionHasNoErrors();
});

test('an order cannot be voided after its shift was closed', function () {
    openShift($this->owner, $this->business);
    $order = sell($this->owner, $this->business, $this->item);
    $shift = tenancy()->runAs($this->business->tenant, fn () => CashSession::query()->sole());

    actingInBusiness($this->owner, $this->business)->post(route('shifts.close', $shift), ['counted_amount' => 110_000]);

    actingInBusiness($this->owner, $this->business)
        ->post(route('orders.void', $order), ['reason' => 'Terlambat'])
        ->assertSessionHasErrors('reason');

    actingInBusiness($this->owner, $this->business)->get(route('orders.show', $order))
        ->assertInertia(fn ($page) => $page->where('can.void', false));
});

test('financial rows cannot be deleted, and lines and cash movements cannot be changed', function () {
    openShift($this->owner, $this->business);
    sell($this->owner, $this->business, $this->item);

    // Even in system mode (RLS bypass) there is no policy that allows these.
    expect(DB::table('orders')->delete())->toBe(0)
        ->and(DB::table('payments')->delete())->toBe(0)
        ->and(DB::table('cash_sessions')->delete())->toBe(0)
        ->and(DB::table('order_items')->delete())->toBe(0)
        ->and(DB::table('order_items')->update(['unit_price' => 1]))->toBe(0)
        ->and(DB::table('cash_movements')->update(['amount' => 1]))->toBe(0)
        ->and(DB::table('cash_movements')->delete())->toBe(0)
        ->and(DB::table('orders')->count())->toBe(1);
});

test('the receipt shows the sale in the branch\'s time zone', function () {
    openShift($this->owner, $this->business);
    $this->travelTo(now()->setTimezone('UTC')->setTime(23, 30));
    $order = sell($this->owner, $this->business, $this->item);

    actingInBusiness($this->owner, $this->business)->get(route('orders.receipt', [$order, 'width' => 80]))
        ->assertInertia(fn ($page) => $page->component('orders/receipt')
            ->where('width', 80)
            ->where('business.name', 'Kopi Senja')
            ->where('order.completed_at', fn (string $at) => str_ends_with($at, '06.30'))
            ->where('order.items.0.name', 'Teh'));
});
