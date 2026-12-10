<?php

use App\Models\User;
use App\Modules\Audit\Models\AuditLog;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Sales\Models\CashMovement;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\OfflineSaleConflict;
use App\Modules\Sales\Models\Order;
use App\Modules\Tenancy\Models\TenantUser;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;

/*
 * Offline sales: queued on the device, replayed through /pos/sync, priced
 * again on the server. Conflicts become records for a manager.
 */

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
    $this->cashier = $this->business->addMember('cashier');
    $this->coffee = sellable($this->business, 'Kopi', 20_000);
    openShift($this->cashier, $this->business, 0);
    $this->shift = tenancy()->runAs($this->business->tenant, fn () => CashSession::query()->where('opened_by_user_id', $this->cashier->id)->sole());
});

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function offlineSale(CashSession $shift, ProductVariant $variant, int $quantity, int $expected, array $overrides = []): array
{
    return [
        'client_uuid' => (string) Str::uuid(),
        'shift_id' => $shift->id,
        'sold_at' => now()->subMinute()->toIso8601String(),
        'device_id' => (string) Str::uuid(),
        'expected_total' => $expected,
        'tendered' => $expected,
        'card_amount' => 0,
        'card_reference' => null,
        'discount_id' => null,
        'items' => [['variant_id' => $variant->id, 'quantity' => $quantity, 'note' => null, 'modifier_option_ids' => []]],
        ...$overrides,
    ];
}

function sync(Business $business, User $user, array $sales): TestResponse
{
    return actingInBusiness($user, $business)->postJson(route('pos.sync'), ['sales' => $sales]);
}

test('an offline sale is applied once, in its shift, with the device time kept inside the shift', function () {
    $sale = offlineSale($this->shift, $this->coffee, 2, 40_000);

    sync($this->business, $this->cashier, [$sale])
        ->assertOk()
        ->assertJsonPath('results.0.status', 'synced')
        ->assertJsonPath('results.0.client_uuid', $sale['client_uuid']);

    // Replaying creates nothing new.
    sync($this->business, $this->cashier, [$sale])
        ->assertJsonPath('results.0.status', 'duplicate');

    tenancy()->runAs($this->business->tenant, function () use ($sale) {
        $order = Order::query()->sole();

        expect($order->channel)->toBe('pos_offline')
            ->and($order->cash_session_id)->toBe($this->shift->id)
            ->and($order->device_id)->toBe($sale['device_id'])
            ->and($order->synced_at)->not->toBeNull()
            ->and($order->adjustment_total)->toBe(0)
            ->and((int) CashMovement::query()->where('type', 'sale')->sum('amount'))->toBe(40_000);
    });

    // A device clock far in the past is pulled to the shift start.
    $early = offlineSale($this->shift, $this->coffee, 1, 20_000, ['sold_at' => '2020-01-01T00:00:00Z']);
    sync($this->business, $this->cashier, [$early])->assertJsonPath('results.0.status', 'synced');
    $order = tenancy()->runAs($this->business->tenant, fn () => Order::query()->where('client_uuid', $early['client_uuid'])->sole());
    expect($order->completed_at->equalTo($this->shift->opened_at))->toBeTrue();
});

test('a price change produces a conflict, not a sale at the wrong price', function () {
    tenancy()->runAs($this->business->tenant, fn () => $this->coffee->update(['price' => 22_000]));
    $sale = offlineSale($this->shift, $this->coffee, 1, 20_000);

    sync($this->business, $this->cashier, [$sale])
        ->assertJsonPath('results.0.status', 'conflict')
        ->assertJsonPath('results.0.reason', 'price_changed');

    // Idempotent: the same conflict comes back.
    sync($this->business, $this->cashier, [$sale])->assertJsonPath('results.0.status', 'conflict');

    tenancy()->runAs($this->business->tenant, function () {
        $conflict = OfflineSaleConflict::query()->sole();

        expect($conflict->device_total)->toBe(20_000)
            ->and($conflict->server_total)->toBe(22_000)
            ->and(Order::query()->count())->toBe(0);
    });
});

test('archived products and closed shifts become conflicts', function () {
    $tea = sellable($this->business, 'Teh', 5_000);
    tenancy()->runAs($this->business->tenant, fn () => Product::query()->findOrFail($tea->product_id)->delete());

    sync($this->business, $this->cashier, [offlineSale($this->shift, $tea, 1, 5_000)])
        ->assertJsonPath('results.0.reason', 'unavailable');

    actingInBusiness($this->cashier, $this->business)->post(route('shifts.close', $this->shift), ['counted_amount' => 0]);

    sync($this->business, $this->cashier, [offlineSale($this->shift, $this->coffee, 1, 20_000)])
        ->assertJsonPath('results.0.reason', 'shift_closed');

    expect(tenancy()->runAs($this->business->tenant, fn () => OfflineSaleConflict::query()->count()))->toBe(2);
});

test('sync refuses shifts that are not the cashier\'s own and ids used by someone else', function () {
    $colleague = $this->business->addMember('cashier');
    openShift($colleague, $this->business, 0);
    $colleagueShift = tenancy()->runAs($this->business->tenant, fn () => CashSession::query()->where('opened_by_user_id', $colleague->id)->sole());

    sync($this->business, $this->cashier, [offlineSale($colleagueShift, $this->coffee, 1, 20_000)])
        ->assertJsonPath('results.0.status', 'rejected');

    $other = createBusiness('Toko Lain');
    $otherCashier = $other->addMember('cashier');
    openShift($otherCashier, $other, 0);
    $foreignShift = tenancy()->runAs($other->tenant, fn () => CashSession::query()->sole());

    sync($this->business, $this->cashier, [offlineSale($foreignShift, $this->coffee, 1, 20_000)])
        ->assertJsonPath('results.0.status', 'rejected');

    $sale = offlineSale($this->shift, $this->coffee, 1, 20_000);
    sync($this->business, $this->cashier, [$sale])->assertJsonPath('results.0.status', 'synced');
    sync($this->business, $colleague, [[...$sale, 'shift_id' => $colleagueShift->id]])
        ->assertJsonPath('results.0.status', 'rejected');

    expect(tenancy()->runAs($this->business->tenant, fn () => Order::query()->count()))->toBe(1);
});

test('inconsistent payments are rejected and nothing is stored', function () {
    sync($this->business, $this->cashier, [offlineSale($this->shift, $this->coffee, 1, 20_000, ['tendered' => 1_000])])
        ->assertJsonPath('results.0.status', 'rejected');

    sync($this->business, $this->cashier, [offlineSale($this->shift, $this->coffee, 1, 20_000, ['tendered' => 0, 'card_amount' => 20_000])])
        ->assertJsonPath('results.0.status', 'rejected');

    tenancy()->runAs($this->business->tenant, fn () => expect(Order::query()->count() + OfflineSaleConflict::query()->count())->toBe(0));
});

test('a batch is validated and needs pos.use', function () {
    actingInBusiness($this->cashier, $this->business)->postJson(route('pos.sync'), ['sales' => []])->assertUnprocessable();
    actingInBusiness($this->cashier, $this->business)
        ->postJson(route('pos.sync'), ['sales' => [offlineSale($this->shift, $this->coffee, 1, 20_000, ['items' => [['variant_id' => 'x', 'quantity' => 0]]])]])
        ->assertUnprocessable();

    $viewer = $this->business->addRole('Pemantau', ['order.view']);
    $member = User::factory()->create();
    tenancy()->runAs($this->business->tenant, function () use ($member, $viewer) {
        $membership = new TenantUser(['user_id' => $member->id, 'all_branches' => true, 'joined_at' => now()]);
        $membership->save();
        $membership->syncRoles([$viewer->id]);
    });

    sync($this->business, $member, [offlineSale($this->shift, $this->coffee, 1, 20_000)])->assertForbidden();
});

test('a manager accepts a price conflict: lines at server price, total as paid, difference recorded', function () {
    tenancy()->runAs($this->business->tenant, fn () => $this->coffee->update(['price' => 22_000]));
    sync($this->business, $this->cashier, [offlineSale($this->shift, $this->coffee, 1, 20_000)]);
    $conflict = tenancy()->runAs($this->business->tenant, fn () => OfflineSaleConflict::query()->sole());

    actingInBusiness($this->owner, $this->business)->get(route('offline-conflicts.index'))
        ->assertInertia(fn ($page) => $page->component('pos/conflicts')->has('conflicts.data', 1)->where('conflicts.data.0.can_accept', true));

    actingInBusiness($this->cashier, $this->business)
        ->post(route('offline-conflicts.accept', $conflict))
        ->assertForbidden();

    actingInBusiness($this->owner, $this->business)
        ->post(route('offline-conflicts.accept', $conflict), ['note' => 'Harga lama di perangkat'])
        ->assertSessionHasNoErrors();

    tenancy()->runAs($this->business->tenant, function () use ($conflict) {
        $order = Order::query()->with('items')->sole();
        $resolved = $conflict->fresh();

        expect($order->grand_total)->toBe(20_000)
            ->and($order->adjustment_total)->toBe(-2_000)
            ->and($order->items->first()?->unit_price)->toBe(22_000)
            ->and($order->channel)->toBe('pos_offline')
            ->and($resolved?->status)->toBe('accepted')
            ->and($resolved?->order_id)->toBe($order->id)
            ->and(CashMovement::query()->where('order_id', $order->id)->value('amount'))->toBe(20_000)
            ->and(AuditLog::query()->where('event', 'offline.accepted')->count())->toBe(1);
    });

    // Decided once.
    actingInBusiness($this->owner, $this->business)
        ->post(route('offline-conflicts.reject', $conflict), ['note' => 'Coba tolak'])
        ->assertSessionHasErrors('note');
});

test('closed-shift and unavailable conflicts can only be rejected, with a note', function () {
    actingInBusiness($this->cashier, $this->business)->post(route('shifts.close', $this->shift), ['counted_amount' => 20_000]);
    sync($this->business, $this->cashier, [offlineSale($this->shift, $this->coffee, 1, 20_000)]);
    $conflict = tenancy()->runAs($this->business->tenant, fn () => OfflineSaleConflict::query()->sole());

    actingInBusiness($this->owner, $this->business)
        ->post(route('offline-conflicts.accept', $conflict))
        ->assertSessionHasErrors('note');

    actingInBusiness($this->owner, $this->business)
        ->post(route('offline-conflicts.reject', $conflict), ['note' => ''])
        ->assertSessionHasErrors('note');

    actingInBusiness($this->owner, $this->business)
        ->post(route('offline-conflicts.reject', $conflict), ['note' => 'Uang sudah masuk selisih lebih saat tutup shift'])
        ->assertSessionHasNoErrors();

    tenancy()->runAs($this->business->tenant, function () use ($conflict) {
        expect($conflict->fresh()?->status)->toBe('rejected')
            ->and(Order::query()->count())->toBe(0)
            // Never deleted, even by the system.
            ->and(DB::table('offline_sale_conflicts')->delete())->toBe(0);
    });

    actingInBusiness($this->owner, $this->business)->get(route('offline-conflicts.index', ['status' => 'resolved']))
        ->assertInertia(fn ($page) => $page->has('conflicts.data', 1)->where('conflicts.data.0.status', 'rejected'));
});

test('conflicts of another business are not found', function () {
    $other = createBusiness('Toko Lain');
    $otherCashier = $other->addMember('cashier');
    $otherCoffee = sellable($other, 'Kopi', 10_000);
    openShift($otherCashier, $other, 0);
    $otherShift = tenancy()->runAs($other->tenant, fn () => CashSession::query()->sole());
    tenancy()->runAs($other->tenant, fn () => $otherCoffee->update(['price' => 11_000]));
    sync($other, $otherCashier, [offlineSale($otherShift, $otherCoffee, 1, 10_000)]);
    $foreign = tenancy()->runAs($other->tenant, fn () => OfflineSaleConflict::query()->sole());

    actingInBusiness($this->owner, $this->business)->post(route('offline-conflicts.accept', $foreign))->assertNotFound();
    actingInBusiness($this->owner, $this->business)->get(route('offline-conflicts.index'))
        ->assertInertia(fn ($page) => $page->has('conflicts.data', 0));
});
