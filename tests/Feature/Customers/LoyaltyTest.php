<?php

use App\Modules\Audit\Models\AuditLog;
use App\Modules\Customers\Models\Customer;
use App\Modules\Customers\Models\LoyaltyEntry;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\Payment;
use App\Modules\Sales\Models\Refund;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia;

/*
 * Customers and loyalty points: registration with consent, points through a
 * ledger, earned on what was spent, used as a payment, given back on void or
 * refund; and the customer's data rights (correct, download, erase).
 */

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
    $tenant = $this->business->tenant;
    $tenant->loyalty_enabled = true;
    $tenant->loyalty_spend_per_point = 10_000;
    $tenant->loyalty_point_value = 100;
    $tenant->save();
    // 30.000 + 10% tax.
    $this->latte = sellable($this->business, 'Latte', 30_000, 1_000);
});

function registerCustomer(Business $business, string $name = 'Dewi', string $phone = '0812-3456-7890'): string
{
    return actingInBusiness($business->owner, $business)
        ->postJson(route('pos.customers.store'), ['name' => $name, 'phone' => $phone, 'consent' => true])
        ->assertCreated()
        ->json('customer.id');
}

function loyaltyBalance(Business $business, string $customerId): int
{
    return tenancy()->runAs($business->tenant, fn () => Customer::query()->findOrFail($customerId)->points_balance);
}

function giftPoints(Business $business, string $customerId, int $points): void
{
    actingInBusiness($business->owner, $business)
        ->post(route('customers.points', $customerId), ['points' => $points, 'note' => 'Hadiah pembukaan'])
        ->assertSessionHasNoErrors();
}

function loyaltySale(Business $business, array $payload): Order
{
    actingInBusiness($business->owner, $business)->post(route('pos.checkout'), $payload)->assertRedirect(route('pos'))->assertSessionHasNoErrors();

    return tenancy()->runAs($business->tenant, fn () => Order::query()->latest('created_at')->latest('number')->firstOrFail());
}

test('a cashier registers a customer only with their consent, one record per phone number', function () {
    $pos = actingInBusiness($this->owner, $this->business);

    $pos->postJson(route('pos.customers.store'), ['name' => 'Dewi', 'phone' => '081234567890'])
        ->assertUnprocessable()->assertJsonValidationErrors('consent');
    $pos->postJson(route('pos.customers.store'), ['name' => 'Dewi', 'phone' => '12345', 'consent' => true])
        ->assertUnprocessable()->assertJsonValidationErrors('phone');

    $card = $pos->postJson(route('pos.customers.store'), ['name' => 'Dewi', 'phone' => '+62 812-3456-7890', 'consent' => true])
        ->assertCreated()->json('customer');
    expect($card['phone'])->toBe('0812****7890')->and($card['points'])->toBe(0);

    // The same number written another way is the same person.
    $pos->postJson(route('pos.customers.store'), ['name' => 'Dewi K', 'phone' => '0812 3456 7890', 'consent' => true])
        ->assertUnprocessable()->assertJsonValidationErrors('phone');

    tenancy()->runAs($this->business->tenant, function () use ($card) {
        $customer = Customer::query()->findOrFail($card['id']);
        expect($customer->phone)->toBe('6281234567890')
            ->and($customer->consented_at)->not->toBeNull()
            ->and($customer->marketing_consent)->toBeFalse();
        // The permanent audit trail never holds the person's name or number.
        $log = AuditLog::query()->where('event', 'customer.created')->sole();
        expect(json_encode($log->properties))->not->toContain('Dewi')->not->toContain('3456');
    });
});

test('the till finds a customer by full phone number or a few name matches, never another business\'s', function () {
    registerCustomer($this->business, 'Dewi Lestari', '081234567890');
    $other = createBusiness('Warung Lain');
    registerCustomer($other, 'Dewi Rahayu', '081299998888');
    $pos = actingInBusiness($this->owner, $this->business);

    expect($pos->getJson(route('pos.customers.search', ['q' => '0812 3456 7890']))->json('customers'))->toHaveCount(1)
        ->and($pos->getJson(route('pos.customers.search', ['q' => '0812']))->json('customers'))->toBe([])     // partial numbers list nobody
        ->and($pos->getJson(route('pos.customers.search', ['q' => 'de']))->json('customers'))->toBe([])       // too short
        ->and($pos->getJson(route('pos.customers.search', ['q' => 'dewi']))->json('customers.*.name'))->toBe(['Dewi Lestari'])
        ->and($pos->getJson(route('pos.customers.search', ['q' => '081299998888']))->json('customers'))->toBe([]);
});

test('points are earned on what was spent, without tax', function () {
    $customer = registerCustomer($this->business);
    openShift($this->owner, $this->business);

    // 2 × 33.000 = 66.000, of which 6.000 tax: 60.000 spent, 6 points.
    $order = loyaltySale($this->business, [...cart([[$this->latte, 2]], 66_000), 'customer_id' => $customer]);

    expect($order->customer_id)->toBe($customer)
        ->and($order->points_earned)->toBe(6)
        ->and(loyaltyBalance($this->business, $customer))->toBe(6);

    tenancy()->runAs($this->business->tenant, function () use ($order) {
        $entry = LoyaltyEntry::query()->where('order_id', $order->id)->sole();
        expect($entry->type)->toBe('earn')->and($entry->points)->toBe(6)->and($entry->balance_after)->toBe(6);
    });
});

test('points pay part of a sale, and the payments still add up to the total', function () {
    $customer = registerCustomer($this->business);
    giftPoints($this->business, $customer, 100);
    openShift($this->owner, $this->business);

    // 50 points × Rp 100 = Rp 5.000 off a 33.000 sale; 28.000 in cash.
    $payload = [...cart([[$this->latte, 1]], 33_000, 28_000), 'customer_id' => $customer, 'points' => 50];
    $order = loyaltySale($this->business, $payload);

    tenancy()->runAs($this->business->tenant, function () use ($order) {
        $payments = Payment::query()->where('order_id', $order->id)->get()->keyBy('method');
        expect($payments['points']->amount)->toBe(5_000)
            ->and($payments['points']->points)->toBe(50)
            ->and($payments['points']->confirmed_via)->toBe('loyalty')
            ->and($payments['cash']->amount)->toBe(28_000)
            ->and($payments->sum('amount'))->toBe($order->grand_total);
    });

    // Earned on 33.000 − 3.000 tax − 5.000 paid with points = 25.000: 2 points.
    expect($order->points_redeemed)->toBe(50)
        ->and($order->points_earned)->toBe(2)
        ->and(loyaltyBalance($this->business, $customer))->toBe(52);

    // The report counts points as a payment method and still reconciles.
    actingInBusiness($this->owner, $this->business)->get(route('reports.index'))
        ->assertInertia(fn (AssertableInertia $page) => $page
            ->where('summary.unreconciled', 0)
            ->where('payments.2.method', 'points')
            ->where('payments.2.received', 5_000));
});

test('points cannot be overspent, exceed the total, or be used without a customer or programme', function () {
    $customer = registerCustomer($this->business);
    giftPoints($this->business, $customer, 100);
    openShift($this->owner, $this->business);
    $pos = actingInBusiness($this->owner, $this->business);

    $pos->post(route('pos.checkout'), [...cart([[$this->latte, 1]], 33_000, 23_000), 'customer_id' => $customer, 'points' => 101])
        ->assertSessionHasErrors('points');
    $pos->post(route('pos.checkout'), [...cart([[$this->latte, 1]], 33_000, 0), 'customer_id' => $customer, 'points' => 400])
        ->assertSessionHasErrors('points');      // Rp 40.000 of points on a 33.000 sale
    $pos->post(route('pos.checkout'), [...cart([[$this->latte, 1]], 33_000, 28_000), 'points' => 50])
        ->assertSessionHasErrors('points');      // no customer

    $tenant = $this->business->tenant;
    $tenant->loyalty_enabled = false;
    $tenant->save();
    $pos->post(route('pos.checkout'), [...cart([[$this->latte, 1]], 33_000, 28_000), 'customer_id' => $customer, 'points' => 50])
        ->assertSessionHasErrors('points');

    // Programme off: a customer can still be on the sale, but earns nothing.
    $order = loyaltySale($this->business, [...cart([[$this->latte, 1]], 33_000), 'customer_id' => $customer]);
    expect($order->points_earned)->toBe(0)
        ->and(loyaltyBalance($this->business, $customer))->toBe(100)
        ->and(tenancy()->runAs($this->business->tenant, fn () => Order::query()->count()))->toBe(1);
});

test('another business\'s or an erased customer cannot be put on a sale', function () {
    $other = createBusiness('Warung Lain');
    $stranger = registerCustomer($other, 'Budi', '081311112222');
    openShift($this->owner, $this->business);

    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), [...cart([[$this->latte, 1]], 33_000), 'customer_id' => $stranger])
        ->assertSessionHasErrors('customer_id');

    $customer = registerCustomer($this->business);
    actingInBusiness($this->owner, $this->business)->post(route('customers.erase', $customer), ['confirm' => 'HAPUS'])->assertSessionHasNoErrors();
    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), [...cart([[$this->latte, 1]], 33_000), 'customer_id' => $customer])
        ->assertSessionHasErrors('customer_id');
});

test('a void gives the points used back and takes the points earned back', function () {
    $customer = registerCustomer($this->business);
    giftPoints($this->business, $customer, 100);
    openShift($this->owner, $this->business);
    $order = loyaltySale($this->business, [...cart([[$this->latte, 1]], 33_000, 28_000), 'customer_id' => $customer, 'points' => 50]);
    expect(loyaltyBalance($this->business, $customer))->toBe(52);

    actingInBusiness($this->owner, $this->business)->post(route('orders.void', $order), ['reason' => 'Salah input'])->assertSessionHasNoErrors();

    expect(loyaltyBalance($this->business, $customer))->toBe(100);
    tenancy()->runAs($this->business->tenant, function () use ($order) {
        expect(LoyaltyEntry::query()->where('order_id', $order->id)->orderBy('created_at')->pluck('points', 'type')->all())
            ->toMatchArray(['redeem' => -50, 'earn' => 2, 'redeem_returned' => 50, 'earn_reversed' => -2]);
    });
});

test('a refund pays the cash back, returns the points part as points, and takes earned points back', function () {
    $customer = registerCustomer($this->business);
    giftPoints($this->business, $customer, 100);
    openShift($this->owner, $this->business);
    $order = loyaltySale($this->business, [...cart([[$this->latte, 1]], 33_000, 28_000), 'customer_id' => $customer, 'points' => 50]);

    $shift = tenancy()->runAs($this->business->tenant, fn () => CashSession::query()->whereNull('closed_at')->sole());
    actingInBusiness($this->owner, $this->business)->post(route('shifts.close', $shift), ['counted_amount' => 128_000])->assertSessionHasNoErrors();
    openShift($this->owner, $this->business);
    actingInBusiness($this->owner, $this->business)->post(route('orders.refund', $order), ['reason' => 'Pelanggan komplain'])->assertSessionHasNoErrors();

    tenancy()->runAs($this->business->tenant, function () use ($order) {
        $refund = Refund::query()->where('order_id', $order->id)->sole();
        expect($refund->amount)->toBe(33_000)
            ->and($refund->cash_amount)->toBe(28_000)
            ->and($refund->points_amount)->toBe(5_000);
    });
    expect(loyaltyBalance($this->business, $customer))->toBe(100);
});

test('earned points already spent are taken back only as far as the balance goes', function () {
    $customer = registerCustomer($this->business);
    openShift($this->owner, $this->business);
    $first = loyaltySale($this->business, [...cart([[$this->latte, 2]], 66_000), 'customer_id' => $customer]);   // +6
    // Spend 5 of them right away on the next sale (Rp 500 off).
    loyaltySale($this->business, [...cart([[$this->latte, 1]], 33_000, 32_500), 'customer_id' => $customer, 'points' => 5]);
    $balance = loyaltyBalance($this->business, $customer);   // 6 − 5 + 2 = 3
    expect($balance)->toBe(3);

    actingInBusiness($this->owner, $this->business)->post(route('orders.void', $first), ['reason' => 'Salah input'])->assertSessionHasNoErrors();

    // 6 were earned, only 3 are left to take: the balance stops at zero.
    expect(loyaltyBalance($this->business, $customer))->toBe(0);
});

test('managers see, correct, download and erase customer data; cashiers cannot', function () {
    $customer = registerCustomer($this->business);
    giftPoints($this->business, $customer, 40);
    $cashier = $this->business->addMember('cashier');

    actingInBusiness($cashier, $this->business)->get(route('customers.index'))->assertForbidden();
    actingInBusiness($cashier, $this->business)->get(route('customers.export', $customer))->assertForbidden();
    actingInBusiness($cashier, $this->business)->post(route('customers.points', $customer), ['points' => 10, 'note' => 'Coba'])->assertForbidden();

    $manager = actingInBusiness($this->owner, $this->business);
    $manager->get(route('customers.index', ['search' => 'dew']))->assertInertia(fn (AssertableInertia $page) => $page
        ->component('customers/index')->where('customers.data.0.name', 'Dewi')->where('program.enabled', true));
    $manager->get(route('customers.show', $customer))->assertInertia(fn (AssertableInertia $page) => $page
        ->component('customers/show')->where('customer.points', 40)->where('entries.0.note', 'Hadiah pembukaan'));

    $manager->patch(route('customers.update', $customer), ['name' => 'Dewi Lestari', 'phone' => '0812 3456 7890', 'marketing_consent' => true])
        ->assertSessionHasNoErrors();
    $manager->post(route('customers.points', $customer), ['points' => -41, 'note' => 'Koreksi'])->assertSessionHasErrors('points');

    $export = $manager->get(route('customers.export', $customer));
    $export->assertOk();
    $data = json_decode($export->streamedContent(), true);
    expect($data['pelanggan']['nama'])->toBe('Dewi Lestari')
        ->and($data['pelanggan']['nomor_hp'])->toBe('081234567890')
        ->and($data['riwayat_poin'])->toHaveCount(1);

    $manager->post(route('customers.erase', $customer), ['confirm' => 'hapus'])->assertSessionHasErrors('confirm');
    $manager->post(route('customers.erase', $customer), ['confirm' => 'HAPUS'])->assertRedirect(route('customers.index'));

    tenancy()->runAs($this->business->tenant, function () use ($customer) {
        $erased = Customer::query()->findOrFail($customer);
        expect($erased->name)->toBeNull()
            ->and($erased->phone)->toBeNull()
            ->and($erased->anonymized_at)->not->toBeNull()
            ->and($erased->points_balance)->toBe(0);
        // Nothing in the audit trail names them.
        $trail = json_encode(AuditLog::query()->where('subject_id', $customer)->pluck('properties'));
        expect($trail)->not->toContain('Dewi')->not->toContain('3456');
    });

    $manager->get(route('customers.export', $customer))->assertNotFound();
    // The number is free to register again (a new, separate record).
    registerCustomer($this->business, 'Dewi', '081234567890');
});

test('the points ledger cannot be edited and customers cannot be deleted', function () {
    $customer = registerCustomer($this->business);
    giftPoints($this->business, $customer, 10);

    // Row Level Security has no update or delete policy for these: the
    // statements touch nothing.
    tenancy()->runAs($this->business->tenant, function () use ($customer) {
        expect(DB::table('loyalty_entries')->update(['points' => 999]))->toBe(0)
            ->and(DB::table('loyalty_entries')->delete())->toBe(0)
            ->and(DB::table('customers')->where('id', $customer)->delete())->toBe(0)
            ->and(DB::table('loyalty_entries')->value('points'))->toBe(10);
    });
    tenancy()->runAs($this->business->tenant, function () use ($customer) {
        expect(fn () => DB::table('customers')->where('id', $customer)->update(['points_balance' => -1]))->toThrow(Exception::class);
    });
});

test('only managers change the points programme, within limits', function () {
    $cashier = $this->business->addMember('cashier');
    actingInBusiness($cashier, $this->business)
        ->put(route('customers.program'), ['enabled' => true, 'spend_per_point' => 5_000, 'point_value' => 50])
        ->assertForbidden();

    actingInBusiness($this->owner, $this->business)
        ->put(route('customers.program'), ['enabled' => true, 'spend_per_point' => 5, 'point_value' => 50])
        ->assertSessionHasErrors('spend_per_point');
    actingInBusiness($this->owner, $this->business)
        ->put(route('customers.program'), ['enabled' => false, 'spend_per_point' => 5_000, 'point_value' => 50])
        ->assertSessionHasNoErrors();

    $tenant = $this->business->tenant->fresh();
    expect($tenant->loyalty_enabled)->toBeFalse()
        ->and($tenant->loyalty_spend_per_point)->toBe(5_000)
        ->and($tenant->loyalty_point_value)->toBe(50);
});
