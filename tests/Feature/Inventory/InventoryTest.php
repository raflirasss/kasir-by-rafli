<?php

use App\Models\User;
use App\Modules\Audit\Models\AuditLog;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Inventory\Models\StockBalance;
use App\Modules\Inventory\Models\StockMovement;
use App\Modules\Inventory\Models\StockOpnameLine;
use App\Modules\Inventory\Support\StockLedger;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\Refund;
use App\Modules\Tenancy\Models\TenantUser;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

/*
 * Inventory: an append-only ledger with balances kept by the database.
 */

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
    $this->branch = $this->business->mainBranch();
    $this->latte = sellable($this->business, 'Latte', 30_000);
    $this->croissant = sellable($this->business, 'Croissant', 20_000);
});

function ingredient(Business $business, string $name, string $unit, string $minStock = '0'): InventoryItem
{
    return tenancy()->runAs($business->tenant, function () use ($name, $unit, $minStock): InventoryItem {
        $item = new InventoryItem;
        $item->name = $name;
        $item->unit = $unit;
        $item->min_stock = $minStock;
        $item->save();

        return $item;
    });
}

function tracked(Business $business, ProductVariant $variant): InventoryItem
{
    return tenancy()->runAs($business->tenant, function () use ($variant): InventoryItem {
        $item = new InventoryItem;
        $item->name = 'Tracked';
        $item->unit = 'pcs';
        $item->product_variant_id = $variant->id;
        $item->save();

        return $item;
    });
}

function balance(Business $business, InventoryItem $item): StockBalance
{
    return tenancy()->runAs($business->tenant, fn () => StockBalance::query()->where('inventory_item_id', $item->id)->sole());
}

function stockIn(Business $business, InventoryItem $item, string $quantity, ?int $unitCost = null): void
{
    actingInBusiness($business->owner, $business)
        ->post(route('inventory.items.adjust', $item), ['direction' => 'in', 'type' => 'adjustment', 'quantity' => $quantity, 'unit_cost' => $unitCost, 'reason' => 'Stok awal'])
        ->assertSessionHasNoErrors();
}

test('the balance follows the ledger with a moving average', function () {
    $milk = ingredient($this->business, 'Susu', 'ml');

    stockIn($this->business, $milk, '1000', 20);   // 1000 ml at Rp 20 = 20.000
    stockIn($this->business, $milk, '1000', 26);   // + 26.000 → avg 23

    $balance = balance($this->business, $milk);
    expect($balance->quantity)->toBe('2000.000')
        ->and($balance->avg_cost)->toBe('23.0000');

    actingInBusiness($this->owner, $this->business)
        ->post(route('inventory.items.adjust', $milk), ['direction' => 'out', 'type' => 'wastage', 'quantity' => '250.5', 'reason' => 'Basi'])
        ->assertSessionHasNoErrors();

    tenancy()->runAs($this->business->tenant, function () use ($milk) {
        $waste = StockMovement::query()->where('type', 'wastage')->sole();

        expect($waste->quantity)->toBe('-250.500')
            ->and($waste->cost_total)->toBe(5762)   // 250.5 × 23 = 5761.5
            ->and($waste->balance_after)->toBe('1749.500')
            ->and(StockMovement::query()->where('inventory_item_id', $milk->id)->sum('quantity'))->toBe('1749.500');
    });

    // Taking out more than there is: refused, nothing written.
    actingInBusiness($this->owner, $this->business)
        ->post(route('inventory.items.adjust', $milk), ['direction' => 'out', 'type' => 'adjustment', 'quantity' => '5000', 'reason' => 'Koreksi'])
        ->assertSessionHasErrors('quantity');
    expect(balance($this->business, $milk)->quantity)->toBe('1749.500');
});

test('balances cannot be written by the application, and movements cannot be changed', function () {
    $milk = ingredient($this->business, 'Susu', 'ml');
    stockIn($this->business, $milk, '10');

    tenancy()->runAs($this->business->tenant, function () use ($milk) {
        // Inside a savepoint, so the failed statement does not abort the test's transaction.
        expect(fn () => DB::transaction(fn () => DB::table('stock_balances')->where('inventory_item_id', $milk->id)->update(['quantity' => 999])))
            ->toThrow(QueryException::class);
    });

    tenancy()->runAs($this->business->tenant, function () use ($milk) {
        expect(DB::table('stock_movements')->where('inventory_item_id', $milk->id)->update(['quantity' => 999]))->toBe(0)
            ->and(DB::table('stock_movements')->where('inventory_item_id', $milk->id)->delete())->toBe(0)
            ->and(balance($this->business, $milk)->quantity)->toBe('10.000');
    });
});

test('a sale deducts tracked items and recipe ingredients and records the cost', function () {
    $beans = ingredient($this->business, 'Biji kopi', 'g');
    $milk = ingredient($this->business, 'Susu', 'ml');
    $croissants = tracked($this->business, $this->croissant);
    stockIn($this->business, $beans, '1000', 300);    // Rp 300/g
    stockIn($this->business, $milk, '2000', 25);      // Rp 25/ml
    stockIn($this->business, $croissants, '10', 8_000);

    actingInBusiness($this->owner, $this->business)
        ->put(route('inventory.recipes.update', $this->latte), ['lines' => [
            ['inventory_item_id' => $beans->id, 'quantity' => '18'],
            ['inventory_item_id' => $milk->id, 'quantity' => '150.5'],
        ]])
        ->assertSessionHasNoErrors();

    openShift($this->owner, $this->business, 0);
    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), cart([[$this->latte, 2], [$this->croissant, 3]], 120_000))
        ->assertSessionHasNoErrors();

    expect(balance($this->business, $beans)->quantity)->toBe('964.000')
        ->and(balance($this->business, $milk)->quantity)->toBe('1699.000')
        ->and(balance($this->business, $croissants)->quantity)->toBe('7.000');

    tenancy()->runAs($this->business->tenant, function () {
        $order = Order::query()->with('items')->sole();
        $latte = $order->items->firstWhere('product_name', 'Latte');
        $croissant = $order->items->firstWhere('product_name', 'Croissant');

        // 2 × (18 g × 300 + 150.5 ml × 25) = 2 × 9162.5 = 18325
        expect($latte?->cost_amount)->toBe(18_325)
            ->and($croissant?->cost_amount)->toBe(24_000)
            ->and(StockMovement::query()->where('order_id', $order->id)->count())->toBe(3);
    });
});

test('sales may take stock below zero; the stock page flags it', function () {
    $croissants = tracked($this->business, $this->croissant);
    stockIn($this->business, $croissants, '1', 8_000);

    openShift($this->owner, $this->business, 0);
    actingInBusiness($this->owner, $this->business)
        ->post(route('pos.checkout'), cart([[$this->croissant, 3]], 60_000))
        ->assertSessionHasNoErrors();

    expect(balance($this->business, $croissants)->quantity)->toBe('-2.000');

    actingInBusiness($this->owner, $this->business)->get(route('inventory.index', ['filter' => 'low']))
        ->assertInertia(fn ($page) => $page->component('inventory/index')
            ->has('items', 1)
            ->where('items.0.low', true)
            ->where('summary.low', 1));
});

test('a void returns stock at the value it left with; a refund only when restocked', function () {
    $croissants = tracked($this->business, $this->croissant);
    stockIn($this->business, $croissants, '10', 8_000);
    openShift($this->owner, $this->business, 0);

    actingInBusiness($this->owner, $this->business)->post(route('pos.checkout'), cart([[$this->croissant, 2]], 40_000));
    $first = tenancy()->runAs($this->business->tenant, fn () => Order::query()->sole());
    actingInBusiness($this->owner, $this->business)->post(route('orders.void', $first), ['reason' => 'Salah input'])->assertSessionHasNoErrors();

    expect(balance($this->business, $croissants)->quantity)->toBe('10.000')
        ->and(balance($this->business, $croissants)->avg_cost)->toBe('8000.0000');

    // Two refunds after the shift closes: one restocked, one not.
    actingInBusiness($this->owner, $this->business)->post(route('pos.checkout'), cart([[$this->croissant, 1]], 20_000));
    actingInBusiness($this->owner, $this->business)->post(route('pos.checkout'), cart([[$this->croissant, 1]], 20_000));
    [$a, $b] = tenancy()->runAs($this->business->tenant, fn () => Order::query()->where('status', 'completed')->orderBy('number')->get()->all());
    $shift = tenancy()->runAs($this->business->tenant, fn () => CashSession::query()->sole());
    actingInBusiness($this->owner, $this->business)->post(route('shifts.close', $shift), ['counted_amount' => 40_000]);
    openShift($this->owner, $this->business, 100_000);

    actingInBusiness($this->owner, $this->business)->post(route('orders.refund', $a), ['reason' => 'Kemasan rusak, dikembalikan utuh', 'restock' => true])->assertSessionHasNoErrors();
    actingInBusiness($this->owner, $this->business)->post(route('orders.refund', $b), ['reason' => 'Sudah dimakan sebagian'])->assertSessionHasNoErrors();

    expect(balance($this->business, $croissants)->quantity)->toBe('9.000');

    tenancy()->runAs($this->business->tenant, function () {
        expect(StockMovement::query()->where('type', 'refund')->count())->toBe(1)
            ->and(StockMovement::query()->where('type', 'void')->count())->toBe(1)
            ->and(Refund::query()->where('restocked', true)->count())->toBe(1);
    });
});

test('stock opname sets the counted quantity and keeps the sheet', function () {
    $beans = ingredient($this->business, 'Biji kopi', 'g');
    $milk = ingredient($this->business, 'Susu', 'ml');
    stockIn($this->business, $beans, '1000', 300);
    stockIn($this->business, $milk, '500', 25);

    actingInBusiness($this->owner, $this->business)
        ->post(route('inventory.opname.store'), ['note' => 'Opname akhir bulan', 'counts' => [
            ['inventory_item_id' => $beans->id, 'counted' => '950.25'],
            ['inventory_item_id' => $milk->id, 'counted' => '500'],
        ]])
        ->assertRedirect(route('inventory.index'))
        ->assertSessionHasNoErrors();

    expect(balance($this->business, $beans)->quantity)->toBe('950.250')
        ->and(balance($this->business, $milk)->quantity)->toBe('500.000');

    tenancy()->runAs($this->business->tenant, function () use ($beans) {
        $line = StockOpnameLine::query()->where('inventory_item_id', $beans->id)->sole();

        expect($line->system_quantity)->toBe('1000.000')
            ->and($line->difference)->toBe('-49.750')
            ->and(StockMovement::query()->where('type', 'opname')->count())->toBe(1)
            ->and(AuditLog::query()->where('event', 'stock.counted')->count())->toBe(1);
    });
});

test('recipes and direct tracking exclude each other', function () {
    $beans = ingredient($this->business, 'Biji kopi', 'g');
    tracked($this->business, $this->croissant);

    actingInBusiness($this->owner, $this->business)
        ->put(route('inventory.recipes.update', $this->croissant), ['lines' => [['inventory_item_id' => $beans->id, 'quantity' => '1']]])
        ->assertSessionHasErrors('lines');

    actingInBusiness($this->owner, $this->business)
        ->put(route('inventory.recipes.update', $this->latte), ['lines' => [['inventory_item_id' => $beans->id, 'quantity' => '18']]])
        ->assertSessionHasNoErrors();

    actingInBusiness($this->owner, $this->business)
        ->post(route('inventory.items.store'), ['kind' => 'variant', 'product_variant_id' => $this->latte->id])
        ->assertSessionHasErrors('product_variant_id');
});

test('items are created with opening stock, named uniquely, and archived not deleted', function () {
    actingInBusiness($this->owner, $this->business)
        ->post(route('inventory.items.store'), ['kind' => 'ingredient', 'name' => 'Gula aren', 'unit' => 'g', 'min_stock' => '500', 'opening_quantity' => '2000', 'opening_unit_cost' => 40])
        ->assertSessionHasNoErrors();

    actingInBusiness($this->owner, $this->business)
        ->post(route('inventory.items.store'), ['kind' => 'ingredient', 'name' => 'gula AREN', 'unit' => 'g'])
        ->assertSessionHasErrors('name');

    $item = tenancy()->runAs($this->business->tenant, fn () => InventoryItem::query()->sole());
    expect(balance($this->business, $item)->quantity)->toBe('2000.000');

    // Unit is fixed once stock has moved.
    actingInBusiness($this->owner, $this->business)
        ->patch(route('inventory.items.update', $item), ['name' => 'Gula aren', 'unit' => 'kg', 'min_stock' => '1'])
        ->assertSessionHasErrors('unit');

    actingInBusiness($this->owner, $this->business)->delete(route('inventory.items.destroy', $item))->assertSessionHasNoErrors();

    tenancy()->runAs($this->business->tenant, function () use ($item) {
        expect(InventoryItem::query()->count())->toBe(0)
            ->and(InventoryItem::withTrashed()->whereKey($item->id)->exists())->toBeTrue()
            ->and(StockMovement::query()->where('inventory_item_id', $item->id)->count())->toBe(1);
    });
});

test('inventory needs its permissions and stays inside the business', function () {
    $cashier = $this->business->addMember('cashier');
    $milk = ingredient($this->business, 'Susu', 'ml');

    actingInBusiness($cashier, $this->business)->get(route('inventory.index'))->assertForbidden();
    actingInBusiness($cashier, $this->business)
        ->post(route('inventory.items.adjust', $milk), ['direction' => 'in', 'type' => 'adjustment', 'quantity' => '1', 'reason' => 'Coba'])
        ->assertForbidden();

    $viewer = $this->business->addRole('Gudang', ['inventory.view']);
    $member = User::factory()->create();
    tenancy()->runAs($this->business->tenant, function () use ($member, $viewer) {
        $membership = new TenantUser(['user_id' => $member->id, 'all_branches' => true, 'joined_at' => now()]);
        $membership->save();
        $membership->syncRoles([$viewer->id]);
    });
    actingInBusiness($member, $this->business)->get(route('inventory.movements'))->assertOk();
    actingInBusiness($member, $this->business)->get(route('inventory.opname.create'))->assertForbidden();

    $other = createBusiness('Toko Lain');
    actingInBusiness($other->owner, $other)
        ->post(route('inventory.items.adjust', $milk), ['direction' => 'in', 'type' => 'adjustment', 'quantity' => '1', 'reason' => 'Coba'])
        ->assertNotFound();
    actingInBusiness($other->owner, $other)
        ->post(route('inventory.items.store'), ['kind' => 'variant', 'product_variant_id' => $this->latte->id])
        ->assertSessionHasErrors('product_variant_id');
});

test('every balance equals the sum of its movements', function () {
    $milk = ingredient($this->business, 'Susu', 'ml');
    $croissants = tracked($this->business, $this->croissant);
    stockIn($this->business, $milk, '1000', 20);
    stockIn($this->business, $croissants, '5', 8_000);
    openShift($this->owner, $this->business, 0);
    actingInBusiness($this->owner, $this->business)->post(route('pos.checkout'), cart([[$this->croissant, 7]], 140_000));
    tenancy()->runAs($this->business->tenant, fn () => app(StockLedger::class)->post($this->branch->id, $milk->id, 'wastage', '-12.345'));

    $mismatches = DB::select(<<<'SQL'
        SELECT b.inventory_item_id FROM stock_balances b
        LEFT JOIN (SELECT tenant_id, branch_id, inventory_item_id, sum(quantity) AS total FROM stock_movements GROUP BY 1, 2, 3) m
          USING (tenant_id, branch_id, inventory_item_id)
        WHERE b.quantity <> coalesce(m.total, 0)
    SQL);

    expect($mismatches)->toBe([]);
});
