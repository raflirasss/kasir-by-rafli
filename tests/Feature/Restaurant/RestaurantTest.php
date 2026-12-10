<?php

use App\Models\User;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Catalog\Models\Product;
use App\Modules\Restaurant\Models\DiningTable;
use App\Modules\Restaurant\Models\KitchenTicket;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Tenancy\Models\TenantUser;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;

/*
 * Restaurant, part 1: tables, dine in / takeaway, queue numbers and the
 * kitchen display.
 */

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
    $this->branch = $this->business->mainBranch();
    $this->latte = sellable($this->business, 'Latte', 30_000);
    $this->water = sellable($this->business, 'Air Mineral', 5_000);
    tenancy()->runAs($this->business->tenant, fn () => Product::query()->where('name', 'Air Mineral')->update(['sends_to_kitchen' => false]));
});

function restaurantBranch(Business $business, Branch $branch, array $settings): void
{
    tenancy()->runAs($business->tenant, fn () => Branch::query()->whereKey($branch->id)->update($settings));
}

function diningTable(Business $business, Branch $branch, string $name, bool $active = true): DiningTable
{
    return tenancy()->runAs($business->tenant, function () use ($branch, $name, $active): DiningTable {
        $table = new DiningTable;
        $table->branch_id = $branch->id;
        $table->name = $name;
        $table->is_active = $active;
        $table->save();

        return $table;
    });
}

function sellAt(Business $business, User $user, array $lines, int $total, array $service = []): TestResponse
{
    return actingInBusiness($user, $business)->post(route('pos.checkout'), [...cart($lines, $total), ...$service]);
}

function newestOrder(Business $business): Order
{
    return tenancy()->runAs($business->tenant, fn () => Order::query()->latest('created_at')->latest('number')->firstOrFail());
}

function ticketOf(Business $business, Order $order): ?KitchenTicket
{
    return tenancy()->runAs($business->tenant, fn () => KitchenTicket::query()->where('order_id', $order->id)->first());
}

test('a dine-in sale keeps the table, the name and a daily queue number', function () {
    restaurantBranch($this->business, $this->branch, ['queue_enabled' => true]);
    $table = diningTable($this->business, $this->branch, 'A1');
    openShift($this->owner, $this->business, 0);

    sellAt($this->business, $this->owner, [[$this->latte, 1]], 30_000, [
        'service_type' => 'dine_in', 'table_id' => $table->id, 'customer_name' => '  Budi ',
    ])->assertSessionHasNoErrors();
    $first = newestOrder($this->business);

    expect($first->service_type)->toBe('dine_in')
        ->and($first->dining_table_id)->toBe($table->id)
        ->and($first->table_name)->toBe('A1')
        ->and($first->customer_name)->toBe('Budi')
        ->and($first->queue_number)->toBe(1);

    // A takeaway ignores a table id; numbers keep counting.
    sellAt($this->business, $this->owner, [[$this->latte, 1]], 30_000, ['service_type' => 'takeaway', 'table_id' => $table->id])->assertSessionHasNoErrors();
    $second = newestOrder($this->business);
    expect($second->service_type)->toBe('takeaway')
        ->and($second->dining_table_id)->toBeNull()
        ->and($second->queue_number)->toBe(2);

    // Queue numbers off: none given.
    restaurantBranch($this->business, $this->branch, ['queue_enabled' => false]);
    sellAt($this->business, $this->owner, [[$this->latte, 1]], 30_000)->assertSessionHasNoErrors();
    expect(newestOrder($this->business)->queue_number)->toBeNull();
});

test('queue numbers can restart with every shift', function () {
    restaurantBranch($this->business, $this->branch, ['queue_enabled' => true, 'queue_reset' => 'shift']);
    openShift($this->owner, $this->business, 0);
    sellAt($this->business, $this->owner, [[$this->latte, 1]], 30_000);
    sellAt($this->business, $this->owner, [[$this->latte, 1]], 30_000);
    expect(newestOrder($this->business)->queue_number)->toBe(2);

    $shift = tenancy()->runAs($this->business->tenant, fn () => CashSession::query()->whereNull('closed_at')->sole());
    actingInBusiness($this->owner, $this->business)->post(route('shifts.close', $shift), ['counted_amount' => 60_000])->assertSessionHasNoErrors();
    openShift($this->owner, $this->business, 0);

    sellAt($this->business, $this->owner, [[$this->latte, 1]], 30_000)->assertSessionHasNoErrors();
    expect(newestOrder($this->business)->queue_number)->toBe(1);
});

test('tables from another branch, inactive tables and unknown ids are refused', function () {
    $dago = $this->business->addBranch('Cabang Dago', 'DAGO');
    $elsewhere = diningTable($this->business, $dago, 'D1');
    $closed = diningTable($this->business, $this->branch, 'Teras', active: false);
    openShift($this->owner, $this->business, 0);

    foreach ([$elsewhere->id, $closed->id, (string) Str::uuid()] as $tableId) {
        sellAt($this->business, $this->owner, [[$this->latte, 1]], 30_000, ['service_type' => 'dine_in', 'table_id' => $tableId])
            ->assertSessionHasErrors('table_id');
    }

    expect(tenancy()->runAs($this->business->tenant, fn () => Order::query()->count()))->toBe(0);
});

test('only kitchen lines open a ticket, and only when the branch uses the kitchen display', function () {
    openShift($this->owner, $this->business, 0);

    // Kitchen display off: no ticket.
    sellAt($this->business, $this->owner, [[$this->latte, 1]], 30_000);
    expect(ticketOf($this->business, newestOrder($this->business)))->toBeNull();

    restaurantBranch($this->business, $this->branch, ['kitchen_enabled' => true]);

    // Only a product that skips the kitchen: no ticket.
    sellAt($this->business, $this->owner, [[$this->water, 1]], 5_000);
    expect(ticketOf($this->business, newestOrder($this->business)))->toBeNull();

    sellAt($this->business, $this->owner, [[$this->latte, 2], [$this->water, 1]], 65_000)->assertSessionHasNoErrors();
    $order = newestOrder($this->business);
    expect(ticketOf($this->business, $order)->status)->toBe('new');

    tenancy()->runAs($this->business->tenant, function () use ($order) {
        expect($order->items()->orderBy('position')->pluck('to_kitchen')->all())->toBe([true, false]);
    });

    // The display shows the kitchen lines only.
    actingInBusiness($this->owner, $this->business)->get(route('kitchen.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('kitchen/index')
            ->has('tickets', 1)
            ->has('tickets.0.items', 1)
            ->where('tickets.0.items.0.quantity', 2));
});

test('a ticket moves one step at a time, and a void takes it off the display', function () {
    restaurantBranch($this->business, $this->branch, ['kitchen_enabled' => true]);
    openShift($this->owner, $this->business, 0);
    sellAt($this->business, $this->owner, [[$this->latte, 1]], 30_000);
    $order = newestOrder($this->business);
    $ticket = ticketOf($this->business, $order);
    $kitchen = $this->business->addRole('Dapur', ['kitchen.use']);
    $cook = User::factory()->create();
    tenancy()->runAs($this->business->tenant, function () use ($cook, $kitchen) {
        $membership = new TenantUser(['user_id' => $cook->id, 'all_branches' => true, 'joined_at' => now()]);
        $membership->save();
        $membership->syncRoles([$kitchen->id]);
    });

    $advance = fn (string $from) => actingInBusiness($cook, $this->business)->post(route('kitchen.advance', $ticket), ['from' => $from]);

    $advance('new')->assertSessionHasNoErrors();
    $advance('new')->assertSessionHasErrors('ticket'); // second screen, same tap
    $advance('preparing')->assertSessionHasNoErrors();
    expect(ticketOf($this->business, $order)->status)->toBe('ready')
        ->and(ticketOf($this->business, $order)->ready_at)->not->toBeNull();
    $advance('ready')->assertSessionHasNoErrors();
    expect(ticketOf($this->business, $order)->status)->toBe('served');

    // A cook cannot sell or see the restaurant set-up.
    actingInBusiness($cook, $this->business)->get(route('pos'))->assertForbidden();
    actingInBusiness($cook, $this->business)->get(route('restaurant.index'))->assertForbidden();

    // Void: an open ticket is cancelled, a served one stays served.
    sellAt($this->business, $this->owner, [[$this->latte, 1]], 30_000);
    $second = newestOrder($this->business);
    actingInBusiness($this->owner, $this->business)->post(route('orders.void', $second), ['reason' => 'Salah input'])->assertSessionHasNoErrors();
    expect(ticketOf($this->business, $second)->status)->toBe('cancelled');
    actingInBusiness($this->owner, $this->business)->post(route('orders.void', $order), ['reason' => 'Salah input'])->assertSessionHasNoErrors();
    expect(ticketOf($this->business, $order)->status)->toBe('served');
});

test('tickets and tables belong to their branch', function () {
    restaurantBranch($this->business, $this->branch, ['kitchen_enabled' => true]);
    openShift($this->owner, $this->business, 0);
    sellAt($this->business, $this->owner, [[$this->latte, 1]], 30_000);
    $ticket = ticketOf($this->business, newestOrder($this->business));
    $table = diningTable($this->business, $this->branch, 'A1');

    $dago = $this->business->addBranch('Cabang Dago', 'DAGO');
    $atDago = fn () => actingInBusiness($this->owner, $this->business)->withSession([
        'current_tenant_id' => $this->business->tenant->id,
        BranchContext::SESSION_KEY => $dago->id,
    ]);

    $atDago()->post(route('kitchen.advance', $ticket), ['from' => 'new'])->assertNotFound();
    $atDago()->get(route('kitchen.index'))->assertInertia(fn ($page) => $page->has('tickets', 0));
    $atDago()->patch(route('restaurant.tables.update', $table), ['name' => 'X', 'seats' => 2, 'is_active' => true])->assertNotFound();

    $other = createBusiness('Toko Lain');
    actingInBusiness($other->owner, $other)->post(route('kitchen.advance', $ticket), ['from' => 'new'])->assertNotFound();
    actingInBusiness($other->owner, $other)->delete(route('restaurant.tables.destroy', $table))->assertNotFound();
});

test('tables are named uniquely per branch and archived; settings need restaurant.manage', function () {
    $act = fn () => actingInBusiness($this->owner, $this->business);

    $act()->post(route('restaurant.tables.store'), ['name' => 'A1', 'area' => 'Dalam', 'seats' => 4, 'is_active' => true])->assertSessionHasNoErrors();
    $act()->post(route('restaurant.tables.store'), ['name' => 'a1', 'seats' => 2, 'is_active' => true])->assertSessionHasErrors('name');
    $act()->post(route('restaurant.tables.store'), ['name' => 'A2', 'seats' => 0, 'is_active' => true])->assertSessionHasErrors('seats');

    $table = tenancy()->runAs($this->business->tenant, fn () => DiningTable::query()->sole());
    expect($table->area)->toBe('Dalam')->and($table->seats)->toBe(4);

    $act()->delete(route('restaurant.tables.destroy', $table))->assertSessionHasNoErrors();
    expect(tenancy()->runAs($this->business->tenant, fn () => DiningTable::withTrashed()->count()))->toBe(1);
    // The name is free again once archived.
    $act()->post(route('restaurant.tables.store'), ['name' => 'A1', 'seats' => 2, 'is_active' => true])->assertSessionHasNoErrors();

    $act()->put(route('restaurant.settings'), ['kitchen_enabled' => true, 'queue_enabled' => true, 'queue_reset' => 'shift'])->assertSessionHasNoErrors();
    $branch = tenancy()->runAs($this->business->tenant, fn () => Branch::query()->whereKey($this->branch->id)->sole());
    expect($branch->kitchen_enabled)->toBeTrue()->and($branch->queue_reset)->toBe('shift');
    $act()->put(route('restaurant.settings'), ['kitchen_enabled' => true, 'queue_enabled' => true, 'queue_reset' => 'weekly'])->assertSessionHasErrors('queue_reset');

    $cashier = $this->business->addMember('cashier');
    actingInBusiness($cashier, $this->business)->get(route('restaurant.index'))->assertForbidden();
    actingInBusiness($cashier, $this->business)->post(route('restaurant.tables.store'), ['name' => 'B1', 'seats' => 2, 'is_active' => true])->assertForbidden();
    actingInBusiness($cashier, $this->business)->get(route('kitchen.index'))->assertOk();
});

test('an offline sale keeps dine in even when its table was removed meanwhile', function () {
    $table = diningTable($this->business, $this->branch, 'A1');
    openShift($this->owner, $this->business, 0);
    $shift = tenancy()->runAs($this->business->tenant, fn () => CashSession::query()->whereNull('closed_at')->sole());
    tenancy()->runAs($this->business->tenant, fn () => $table->delete());

    actingInBusiness($this->owner, $this->business)->postJson(route('pos.sync'), ['sales' => [[
        'client_uuid' => (string) Str::uuid(),
        'shift_id' => $shift->id,
        'sold_at' => now()->subMinute()->toIso8601String(),
        'expected_total' => 30_000,
        'tendered' => 30_000,
        'items' => [['variant_id' => $this->latte->id, 'quantity' => 1, 'note' => null, 'modifier_option_ids' => []]],
        'service_type' => 'dine_in',
        'table_id' => $table->id,
        'customer_name' => 'Sari',
    ]]])->assertOk()->assertJsonPath('results.0.status', 'synced');

    $order = newestOrder($this->business);
    expect($order->service_type)->toBe('dine_in')
        ->and($order->dining_table_id)->toBeNull()
        ->and($order->customer_name)->toBe('Sari');
});
