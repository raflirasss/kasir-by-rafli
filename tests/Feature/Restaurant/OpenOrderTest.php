<?php

use App\Models\User;
use App\Modules\Branches\Models\Branch;
use App\Modules\Restaurant\Models\DiningTable;
use App\Modules\Restaurant\Support\TableQr;
use App\Modules\Sales\Models\CashMovement;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\Payment;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia;

/*
 * Restaurant, part 2: bills paid later and ordering from a table's QR code.
 */

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
    $this->branch = $this->business->mainBranch();
    $this->latte = sellable($this->business, 'Latte', 30_000);
    tenancy()->runAs($this->business->tenant, fn () => Branch::query()->whereKey($this->branch->id)->update([
        'kitchen_enabled' => true,
        'queue_enabled' => true,
        'qr_ordering_enabled' => true,
    ]));
    $this->table = tenancy()->runAs($this->business->tenant, function (): DiningTable {
        $table = new DiningTable;
        $table->branch_id = $this->branch->id;
        $table->name = 'A1';
        $table->save();

        return $table;
    });
    $this->token = tenancy()->runAs($this->business->tenant, fn () => app(TableQr::class)->token($this->table));
});

function openBill(Business $business, User $user, array $lines, int $total, array $extra = []): TestResponse
{
    $payload = cart($lines, $total);
    unset($payload['tendered']);

    return actingInBusiness($user, $business)->post(route('pos.bills.store'), [...$payload, ...$extra]);
}

function guestOrder(string $token, array $lines, int $total, string $name = 'Rina', array $extra = []): TestResponse
{
    return test()->post(route('guest.orders.store', $token), [
        'client_uuid' => (string) Str::uuid(),
        'customer_name' => $name,
        'items' => array_map(fn (array $line): array => ['variant_id' => $line[0]->id, 'quantity' => $line[1]], $lines),
        'expected_total' => $total,
        ...$extra,
    ]);
}

function lastOpenOrder(Business $business): Order
{
    return tenancy()->runAs($business->tenant, fn () => Order::query()->latest('created_at')->latest('number')->firstOrFail());
}

function reload(Business $business, Order $order): Order
{
    return tenancy()->runAs($business->tenant, fn () => Order::query()->with('kitchenTicket')->findOrFail($order->id));
}

test('a bill goes to the kitchen now and is paid later into the shift that takes the money', function () {
    openShift($this->owner, $this->business, 0);

    openBill($this->business, $this->owner, [[$this->latte, 2]], 60_000, ['service_type' => 'dine_in', 'table_id' => $this->table->id])
        ->assertRedirect(route('pos'))
        ->assertSessionHasNoErrors();
    $bill = reload($this->business, lastOpenOrder($this->business));

    expect($bill->status)->toBe('open')
        ->and($bill->payment_status)->toBe('unpaid')
        ->and($bill->paid_total)->toBe(0)
        ->and($bill->cash_session_id)->toBeNull()
        ->and($bill->cashier_user_id)->toBeNull()
        ->and($bill->placed_by_user_id)->toBe($this->owner->id)
        ->and($bill->queue_number)->toBe(1)
        ->and($bill->table_name)->toBe('A1')
        ->and($bill->kitchenTicket->status)->toBe('new');

    // The shift that opened it closes; it is still open and owed.
    $shift = tenancy()->runAs($this->business->tenant, fn () => CashSession::query()->whereNull('closed_at')->sole());
    actingInBusiness($this->owner, $this->business)->post(route('shifts.close', $shift), ['counted_amount' => 0])->assertSessionHasNoErrors();
    expect(reload($this->business, $bill)->status)->toBe('open');

    // Without a shift, nobody can take the money.
    actingInBusiness($this->owner, $this->business)->post(route('open-orders.settle', $bill), ['tendered' => 60_000])
        ->assertSessionHasErrors('order');

    // A cashier in the next shift takes it.
    $cashier = $this->business->addMember('cashier');
    openShift($cashier, $this->business, 0);
    actingInBusiness($cashier, $this->business)->post(route('open-orders.settle', $bill), ['tendered' => 100_000])
        ->assertSessionHasNoErrors();

    $paid = reload($this->business, $bill);
    $next = tenancy()->runAs($this->business->tenant, fn () => CashSession::query()->whereNull('closed_at')->sole());
    expect($paid->status)->toBe('completed')
        ->and($paid->payment_status)->toBe('paid')
        ->and($paid->paid_total)->toBe(60_000)
        ->and($paid->change_amount)->toBe(40_000)
        ->and($paid->cashier_user_id)->toBe($cashier->id)
        ->and($paid->cash_session_id)->toBe($next->id);

    tenancy()->runAs($this->business->tenant, function () use ($paid, $next) {
        expect((int) Payment::query()->where('order_id', $paid->id)->sum('amount'))->toBe(60_000)
            ->and((int) CashMovement::query()->where('cash_session_id', $next->id)->where('type', 'sale')->sum('amount'))->toBe(60_000);
    });

    // Paid once only.
    actingInBusiness($cashier, $this->business)->post(route('open-orders.settle', $bill), ['tendered' => 60_000])
        ->assertSessionHasErrors('order');
});

test('cancelling a bill needs the void permission and takes it off the kitchen display', function () {
    $cashier = $this->business->addMember('cashier');
    openShift($cashier, $this->business, 0);
    openBill($this->business, $cashier, [[$this->latte, 1]], 30_000)->assertSessionHasNoErrors();
    $bill = lastOpenOrder($this->business);

    actingInBusiness($cashier, $this->business)->post(route('open-orders.cancel', $bill), ['reason' => 'Tamu batal'])->assertForbidden();

    actingInBusiness($this->owner, $this->business)->post(route('open-orders.cancel', $bill), ['reason' => 'Tamu batal'])
        ->assertSessionHasNoErrors();

    $cancelled = reload($this->business, $bill);
    expect($cancelled->status)->toBe('voided')
        ->and($cancelled->void_reason)->toBe('Tamu batal')
        ->and($cancelled->kitchenTicket->status)->toBe('cancelled');

    // Nothing to pay for any more.
    actingInBusiness($cashier, $this->business)->post(route('open-orders.settle', $bill), ['tendered' => 30_000])
        ->assertSessionHasErrors('order');
});

test('a guest orders from the table code; staff confirm it before the kitchen sees it', function () {
    $this->get(route('guest.menu', $this->token))
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->component('guest/menu')
            ->where('table', 'A1')
            ->has('products', 1)
            ->missing('products.0.variants.0.sku')
            ->where('tenancy.tenant', null)
            ->where('auth.user', null));

    // The table comes from the code; ids sent along are ignored.
    guestOrder($this->token, [[$this->latte, 2]], 60_000, 'Rina', ['table_id' => (string) Str::uuid(), 'branch_id' => (string) Str::uuid(), 'tenant_id' => (string) Str::uuid()])
        ->assertSessionHasNoErrors();
    $order = reload($this->business, lastOpenOrder($this->business));

    expect($order->channel)->toBe('qr')
        ->and($order->status)->toBe('open')
        ->and($order->confirmed_at)->toBeNull()
        ->and($order->placed_by_user_id)->toBeNull()
        ->and($order->dining_table_id)->toBe($this->table->id)
        ->and($order->branch_id)->toBe($this->branch->id)
        ->and($order->customer_name)->toBe('Rina')
        ->and($order->queue_number)->toBeNull()
        ->and($order->kitchenTicket)->toBeNull()
        ->and($order->public_ref)->toHaveLength(24);

    $status = fn () => $this->get(route('guest.order', ['token' => $this->token, 'ref' => $order->public_ref]));
    $status()->assertInertia(fn (AssertableInertia $page) => $page->component('guest/order')->where('order.state', 'waiting'));

    // Not payable before staff accept it.
    openShift($this->owner, $this->business, 0);
    actingInBusiness($this->owner, $this->business)->post(route('open-orders.settle', $order), ['tendered' => 60_000])
        ->assertSessionHasErrors('order');

    actingInBusiness($this->owner, $this->business)->get(route('open-orders.index'))
        ->assertInertia(fn (AssertableInertia $page) => $page->component('orders/open')->has('orders', 1)->where('orders.0.confirmed', false));

    actingInBusiness($this->owner, $this->business)->post(route('open-orders.confirm', $order))->assertSessionHasNoErrors();
    actingInBusiness($this->owner, $this->business)->post(route('open-orders.confirm', $order))->assertSessionHasErrors('order');
    $confirmed = reload($this->business, $order);
    expect($confirmed->queue_number)->toBe(1)
        ->and($confirmed->confirmed_by_user_id)->toBe($this->owner->id)
        ->and($confirmed->kitchenTicket->status)->toBe('new');
    $status()->assertInertia(fn (AssertableInertia $page) => $page->where('order.state', 'confirmed')->where('order.queue_number', 1));

    actingInBusiness($this->owner, $this->business)->post(route('open-orders.settle', $order), ['tendered' => 60_000])->assertSessionHasNoErrors();
    $status()->assertInertia(fn (AssertableInertia $page) => $page->where('order.state', 'paid'));
});

test('a cashier can reject a QR order; a table can have only a few waiting at once', function () {
    $cashier = $this->business->addMember('cashier');

    foreach (range(1, 3) as $i) {
        guestOrder($this->token, [[$this->latte, 1]], 30_000)->assertSessionHasNoErrors();
    }
    guestOrder($this->token, [[$this->latte, 1]], 30_000)->assertSessionHasErrors('cart');

    $first = tenancy()->runAs($this->business->tenant, fn () => Order::query()->orderBy('created_at')->orderBy('number')->firstOrFail());
    actingInBusiness($cashier, $this->business)->post(route('open-orders.cancel', $first), ['reason' => 'Pesanan iseng'])
        ->assertSessionHasNoErrors();
    expect(reload($this->business, $first)->status)->toBe('voided');

    // A place freed up.
    guestOrder($this->token, [[$this->latte, 1]], 30_000)->assertSessionHasNoErrors();
});

test('a guest cannot change prices, and a retried order is not placed twice', function () {
    guestOrder($this->token, [[$this->latte, 1]], 1_000)->assertSessionHasErrors('cart');

    $uuid = (string) Str::uuid();
    $send = fn () => $this->post(route('guest.orders.store', $this->token), [
        'client_uuid' => $uuid, 'customer_name' => 'Rina', 'expected_total' => 30_000,
        'items' => [['variant_id' => $this->latte->id, 'quantity' => 1]],
    ]);
    $send()->assertSessionHasNoErrors();
    $send()->assertSessionHasNoErrors();

    expect(tenancy()->runAs($this->business->tenant, fn () => Order::query()->count()))->toBe(1);
});

test('unknown, rotated and switched-off codes all lead nowhere', function () {
    $this->get(route('guest.menu', Str::random(40)))->assertNotFound();
    $this->get('/t/short')->assertNotFound();

    // Another table's code cannot read this table's order.
    guestOrder($this->token, [[$this->latte, 1]], 30_000);
    $order = lastOpenOrder($this->business);
    $other = tenancy()->runAs($this->business->tenant, function () {
        $table = new DiningTable;
        $table->branch_id = $this->branch->id;
        $table->name = 'A2';
        $table->save();

        return app(TableQr::class)->token($table);
    });
    $this->get(route('guest.order', ['token' => $other, 'ref' => $order->public_ref]))->assertNotFound();

    // Rotating the code kills the printed one.
    actingInBusiness($this->owner, $this->business)->post(route('restaurant.tables.rotate', $this->table))->assertSessionHasNoErrors();
    $this->get(route('guest.menu', $this->token))->assertNotFound();
    $fresh = tenancy()->runAs($this->business->tenant, fn () => app(TableQr::class)->token(DiningTable::query()->findOrFail($this->table->id)));
    $this->get(route('guest.menu', $fresh))->assertOk();

    // Switched off for the branch, or the table is not in use: gone.
    tenancy()->runAs($this->business->tenant, fn () => Branch::query()->whereKey($this->branch->id)->update(['qr_ordering_enabled' => false]));
    $this->get(route('guest.menu', $fresh))->assertNotFound();
    tenancy()->runAs($this->business->tenant, fn () => Branch::query()->whereKey($this->branch->id)->update(['qr_ordering_enabled' => true]));
    tenancy()->runAs($this->business->tenant, fn () => DiningTable::query()->whereKey($this->table->id)->update(['is_active' => false]));
    $this->get(route('guest.menu', $fresh))->assertNotFound();
});

test('open orders stay inside their business and branch', function () {
    guestOrder($this->token, [[$this->latte, 1]], 30_000);
    $order = lastOpenOrder($this->business);

    // Another business.
    $other = createBusiness('Warung Lain');
    openShift($other->owner, $other, 0);
    foreach (['open-orders.confirm', 'open-orders.settle'] as $route) {
        actingInBusiness($other->owner, $other)->post(route($route, $order), ['tendered' => 30_000])->assertNotFound();
    }
    actingInBusiness($other->owner, $other)->get(route('open-orders.index'))
        ->assertInertia(fn (AssertableInertia $page) => $page->has('orders', 0));

    // Another branch of the same business.
    $dago = $this->business->addBranch('Cabang Dago', 'DAGO');
    $dagoCashier = $this->business->addMember('cashier', [$dago]);
    actingInBusiness($dagoCashier, $this->business)->post(route('open-orders.confirm', $order))->assertNotFound();
    actingInBusiness($dagoCashier, $this->business)->get(route('open-orders.index'))
        ->assertInertia(fn (AssertableInertia $page) => $page->has('orders', 0));

    expect(reload($this->business, $order)->confirmed_at)->toBeNull();
});

test('printing and replacing table codes is for managers', function () {
    $cashier = $this->business->addMember('cashier');
    actingInBusiness($cashier, $this->business)->get(route('restaurant.qr'))->assertForbidden();
    actingInBusiness($cashier, $this->business)->post(route('restaurant.tables.rotate', $this->table))->assertForbidden();

    actingInBusiness($this->owner, $this->business)->get(route('restaurant.qr'))
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->component('restaurant/qr')
            ->has('tables', 1)
            ->where('tables.0.url', route('guest.menu', $this->token))
            ->where('tables.0.svg', fn (string $svg) => str_contains($svg, '<svg')));

    // A new table gets a code at once; the token itself is never stored in the clear.
    actingInBusiness($this->owner, $this->business)->post(route('restaurant.tables.store'), ['name' => 'B1', 'seats' => 2, 'is_active' => true])
        ->assertSessionHasNoErrors();
    $b1 = tenancy()->runAs($this->business->tenant, fn () => DiningTable::query()->where('name', 'B1')->sole());
    expect($b1->qr_token_hash)->toHaveLength(64)
        ->and($b1->qr_token_encrypted)->not->toContain(app(TableQr::class)->token($b1));
});

test('the order list shows open bills as unpaid and does not count them as revenue', function () {
    openShift($this->owner, $this->business, 0);
    openBill($this->business, $this->owner, [[$this->latte, 1]], 30_000)->assertSessionHasNoErrors();

    actingInBusiness($this->owner, $this->business)->get(route('orders.index', ['status' => 'open']))
        ->assertInertia(fn (AssertableInertia $page) => $page->has('orders.data', 1)
            ->where('orders.data.0.status', 'open')
            ->where('summary.revenue', 0));
});
