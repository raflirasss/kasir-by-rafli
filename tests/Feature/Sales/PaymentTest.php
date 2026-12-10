<?php

use App\Models\User;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Sales\Models\CashMovement;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\Payment;
use App\Modules\Sales\Models\Refund;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;

/*
 * Card payments on a standalone EDC terminal, split cash + card, and refunds.
 */

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
    $this->meal = sellable($this->business, 'Paket', 50_000);
    openShift($this->owner, $this->business, 100_000);
});

/**
 * @param  array<string, mixed>  $payment
 */
function pay(Business $business, User $user, ProductVariant $variant, array $payment): TestResponse
{
    return actingInBusiness($user, $business)->post(route('pos.checkout'), [
        ...cart([[$variant, 1]], $variant->price),
        ...$payment,
    ]);
}

function orderIn(Business $business): Order
{
    return tenancy()->runAs($business->tenant, fn () => Order::query()->latest('id')->firstOrFail());
}

function shiftFor(Business $business, User $user): CashSession
{
    return tenancy()->runAs($business->tenant, fn () => CashSession::query()->where('opened_by_user_id', $user->id)->latest('opened_at')->firstOrFail());
}

test('a card payment is recorded from the EDC slip and never touches the drawer', function () {
    pay($this->business, $this->owner, $this->meal, ['tendered' => 0, 'card_amount' => 50_000, 'card_reference' => 'apv123'])
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('sale.card', 50_000);

    $order = orderIn($this->business);

    tenancy()->runAs($this->business->tenant, function () use ($order) {
        $payment = Payment::query()->where('order_id', $order->id)->sole();

        expect($payment->method)->toBe('card')
            ->and($payment->confirmed_via)->toBe('edc_slip')
            ->and($payment->reference)->toBe('APV123')
            ->and($payment->tendered)->toBeNull()
            ->and(CashMovement::query()->where('order_id', $order->id)->count())->toBe(0);
    });

    $shift = shiftFor($this->business, $this->owner);
    expect(tenancy()->runAs($this->business->tenant, fn () => $shift->summary()))
        ->toMatchArray(['card_sales' => 50_000, 'sales' => 0, 'orders' => 1])
        ->and(tenancy()->runAs($this->business->tenant, fn () => $shift->expectedCash()))->toBe(100_000);
});

test('a split payment puts only the cash part in the drawer', function () {
    // 20.000 on card, 50.000 cash handed over for the remaining 30.000.
    pay($this->business, $this->owner, $this->meal, ['tendered' => 50_000, 'card_amount' => 20_000, 'card_reference' => 'A1'])
        ->assertSessionHasNoErrors()
        ->assertInertiaFlash('sale.change', 20_000)
        ->assertInertiaFlash('sale.tendered', 50_000);

    $order = orderIn($this->business);

    tenancy()->runAs($this->business->tenant, function () use ($order) {
        expect(Payment::query()->where('order_id', $order->id)->orderBy('method')->pluck('amount', 'method')->all())
            ->toBe(['card' => 20_000, 'cash' => 30_000])
            ->and(CashMovement::query()->where('order_id', $order->id)->value('amount'))->toBe(30_000)
            ->and($order->change_amount)->toBe(20_000);
    });
});

test('card and split payments are validated', function (array $payment, string $field) {
    pay($this->business, $this->owner, $this->meal, $payment)->assertSessionHasErrors($field);

    expect(tenancy()->runAs($this->business->tenant, fn () => Order::query()->count()))->toBe(0);
})->with([
    'card without approval code' => [['tendered' => 0, 'card_amount' => 50_000], 'card_reference'],
    'card above total' => [['tendered' => 0, 'card_amount' => 60_000, 'card_reference' => 'A1'], 'card_amount'],
    'cash short of the rest' => [['tendered' => 10_000, 'card_amount' => 20_000, 'card_reference' => 'A1'], 'tendered'],
    'cash when card covers all' => [['tendered' => 5_000, 'card_amount' => 50_000, 'card_reference' => 'A1'], 'tendered'],
    'odd characters in the code' => [['tendered' => 0, 'card_amount' => 50_000, 'card_reference' => '12 34;'], 'card_reference'],
]);

test('the database refuses a card payment without a slip reference', function () {
    pay($this->business, $this->owner, $this->meal, ['tendered' => 50_000]);
    $order = orderIn($this->business);

    tenancy()->runAs($this->business->tenant, function () use ($order) {
        DB::transaction(function () use ($order) {
            expect(fn () => DB::table('payments')->insert([
                'id' => (string) Str::uuid(),
                'tenant_id' => $order->tenant_id,
                'order_id' => $order->id,
                'method' => 'card',
                'status' => 'paid',
                'amount' => 1,
                'confirmed_via' => 'cashier',
                'received_by_user_id' => $this->owner->id,
                'created_at' => now(),
                'updated_at' => now(),
            ]))->toThrow(QueryException::class);
        });
    });
});

test('voiding a split sale returns only the cash part from the drawer', function () {
    pay($this->business, $this->owner, $this->meal, ['tendered' => 30_000, 'card_amount' => 20_000, 'card_reference' => 'A1']);
    $order = orderIn($this->business);

    actingInBusiness($this->owner, $this->business)
        ->post(route('orders.void', $order), ['reason' => 'Salah input'])
        ->assertSessionHasNoErrors();

    tenancy()->runAs($this->business->tenant, function () use ($order) {
        expect(CashMovement::query()->where('order_id', $order->id)->where('type', 'void')->value('amount'))->toBe(-30_000)
            ->and(Payment::query()->where('order_id', $order->id)->where('status', 'refunded')->count())->toBe(2);
    });

    expect(tenancy()->runAs($this->business->tenant, fn () => shiftFor($this->business, $this->owner)->summary()['card_sales']))->toBe(0);
});

test('a sale from a closed shift is refunded from the refunder\'s open drawer', function () {
    $cashier = $this->business->addMember('cashier');
    openShift($cashier, $this->business, 0);
    pay($this->business, $cashier, $this->meal, ['tendered' => 30_000, 'card_amount' => 20_000, 'card_reference' => 'A1']);
    $order = orderIn($this->business);

    // Refund is refused while the sale's shift is still open.
    actingInBusiness($this->owner, $this->business)
        ->post(route('orders.refund', $order), ['reason' => 'Pesanan salah', 'card_reference' => 'RF1'])
        ->assertSessionHasErrors('reason');

    $cashierShift = shiftFor($this->business, $cashier);
    actingInBusiness($cashier, $this->business)->post(route('shifts.close', $cashierShift), ['counted_amount' => 30_000]);

    // Cashiers may not refund.
    actingInBusiness($cashier, $this->business)
        ->post(route('orders.refund', $order), ['reason' => 'Pesanan salah'])
        ->assertForbidden();

    // The card part needs the terminal's refund code.
    actingInBusiness($this->owner, $this->business)
        ->post(route('orders.refund', $order), ['reason' => 'Pesanan salah'])
        ->assertSessionHasErrors('card_reference');

    actingInBusiness($this->owner, $this->business)
        ->post(route('orders.refund', $order), ['reason' => 'Pesanan salah', 'card_reference' => 'rf1'])
        ->assertSessionHasNoErrors();

    $ownerShift = shiftFor($this->business, $this->owner);

    tenancy()->runAs($this->business->tenant, function () use ($order, $ownerShift) {
        $refund = Refund::query()->sole();
        $fresh = $order->fresh();

        expect($refund->cash_amount)->toBe(30_000)
            ->and($refund->card_amount)->toBe(20_000)
            ->and($refund->card_reference)->toBe('RF1')
            ->and($refund->cash_session_id)->toBe($ownerShift->id)
            ->and($fresh?->status)->toBe(Order::STATUS_COMPLETED)
            ->and($fresh?->payment_status)->toBe(Order::PAYMENT_REFUNDED)
            ->and($ownerShift->expectedCash())->toBe(70_000)
            ->and($ownerShift->summary()['refunds'])->toBe(-30_000);
    });

    actingInBusiness($this->owner, $this->business)
        ->post(route('orders.refund', $order), ['reason' => 'Lagi', 'card_reference' => 'RF2'])
        ->assertSessionHasErrors('reason');

    actingInBusiness($this->owner, $this->business)->get(route('orders.show', $order))
        ->assertInertia(fn ($page) => $page->where('order.refund.cash_amount', 30_000)->where('can.refund', false));

    // Refunded sales leave the revenue total and have their own filter.
    actingInBusiness($this->owner, $this->business)->get(route('orders.index'))
        ->assertInertia(fn ($page) => $page->where('summary.revenue', 0));
    actingInBusiness($this->owner, $this->business)->get(route('orders.index', ['status' => 'refunded']))
        ->assertInertia(fn ($page) => $page->has('orders.data', 1));
});

test('a cash refund needs an open drawer with enough cash', function () {
    $cashier = $this->business->addMember('cashier');
    openShift($cashier, $this->business, 0);
    pay($this->business, $cashier, $this->meal, ['tendered' => 50_000]);
    $order = orderIn($this->business);
    actingInBusiness($cashier, $this->business)->post(route('shifts.close', shiftFor($this->business, $cashier)), ['counted_amount' => 50_000]);

    // The owner's drawer holds 100.000; take most of it out first.
    actingInBusiness($this->owner, $this->business)->post(route('shifts.movements.store', shiftFor($this->business, $this->owner)), [
        'type' => 'cash_out', 'amount' => 80_000, 'reason' => 'Setor bank',
    ]);

    actingInBusiness($this->owner, $this->business)
        ->post(route('orders.refund', $order), ['reason' => 'Pesanan salah'])
        ->assertSessionHasErrors('reason');

    $manager = $this->business->addMember('manager');
    actingInBusiness($manager, $this->business)
        ->post(route('orders.refund', $order), ['reason' => 'Pesanan salah'])
        ->assertSessionHasErrors('reason');

    expect(tenancy()->runAs($this->business->tenant, fn () => Refund::query()->count()))->toBe(0);
});

test('refunds cannot be changed or deleted, even by the system', function () {
    $cashier = $this->business->addMember('cashier');
    openShift($cashier, $this->business, 0);
    pay($this->business, $cashier, $this->meal, ['tendered' => 0, 'card_amount' => 50_000, 'card_reference' => 'A1']);
    $order = orderIn($this->business);
    actingInBusiness($cashier, $this->business)->post(route('shifts.close', shiftFor($this->business, $cashier)), ['counted_amount' => 0]);
    actingInBusiness($this->owner, $this->business)->post(route('orders.refund', $order), ['reason' => 'Batal', 'card_reference' => 'R9']);

    tenancy()->runAs($this->business->tenant, function () {
        expect(DB::table('refunds')->update(['amount' => 1]))->toBe(0)
            ->and(DB::table('refunds')->delete())->toBe(0)
            ->and(Refund::query()->value('amount'))->toBe(50_000);
    });
});
