<?php

use App\Models\User;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Inventory\Models\GoodsReceiptLine;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Inventory\Models\PurchaseOrder;
use App\Modules\Inventory\Models\StockBalance;
use App\Modules\Inventory\Models\StockMovement;
use App\Modules\Inventory\Models\StockTransfer;
use App\Modules\Inventory\Models\Supplier;
use App\Modules\Inventory\Support\StockLedger;
use Illuminate\Testing\TestResponse;

/*
 * Purchasing (suppliers, purchase orders, goods receipts) and transfers
 * between branches. Both only change stock through the ledger.
 */

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
    $this->main = $this->business->mainBranch();
    $this->dago = $this->business->addBranch('Cabang Dago', 'DAGO');
    $this->beans = stockItem($this->business, 'Biji kopi', 'g');
    $this->milk = stockItem($this->business, 'Susu', 'ml');
    $this->supplier = tenancy()->runAs($this->business->tenant, function (): Supplier {
        $supplier = new Supplier;
        $supplier->name = 'CV Biji Nusantara';
        $supplier->save();

        return $supplier;
    });
});

function stockItem(Business $business, string $name, string $unit): InventoryItem
{
    return tenancy()->runAs($business->tenant, function () use ($name, $unit): InventoryItem {
        $item = new InventoryItem;
        $item->name = $name;
        $item->unit = $unit;
        $item->save();

        return $item;
    });
}

function stockAt(Business $business, Branch $branch, InventoryItem $item): ?StockBalance
{
    return tenancy()->runAs($business->tenant, fn () => StockBalance::query()
        ->where('branch_id', $branch->id)->where('inventory_item_id', $item->id)->first());
}

function inBranch(Business $business, Branch $branch, ?User $user = null)
{
    return actingInBusiness($user ?? $business->owner, $business)->withSession([
        'current_tenant_id' => $business->tenant->id,
        BranchContext::SESSION_KEY => $branch->id,
    ]);
}

function purchaseNumbered(Business $business, string $number): PurchaseOrder
{
    return tenancy()->runAs($business->tenant, fn () => PurchaseOrder::query()->with('lines')->where('number', $number)->sole());
}

function latestPurchase(Business $business): PurchaseOrder
{
    return tenancy()->runAs($business->tenant, fn () => PurchaseOrder::query()->with('lines')->latest('ordered_at')->latest('number')->firstOrFail());
}

function placePurchase(Business $business, Branch $branch, Supplier $supplier, array $lines, bool $receiveNow = false): TestResponse
{
    return inBranch($business, $branch)->post(route('inventory.purchases.store'), [
        'supplier_id' => $supplier->id,
        'lines' => $lines,
        'receive_now' => $receiveNow,
    ]);
}

test('goods arrive in parts; each receipt posts purchases at its share of the price', function () {
    placePurchase($this->business, $this->main, $this->supplier, [
        ['inventory_item_id' => $this->beans->id, 'quantity' => '3000', 'total_cost' => 1_000_000],
        ['inventory_item_id' => $this->milk->id, 'quantity' => '10000', 'total_cost' => 220_000],
    ])->assertSessionHasNoErrors();

    $order = latestPurchase($this->business);
    expect($order->status)->toBe('ordered')
        ->and($order->total)->toBe(1_220_000)
        ->and($order->number)->toMatch('/^PO-\d{4}-0001$/')
        ->and(stockAt($this->business, $this->main, $this->beans))->toBeNull();

    $beansLine = $order->lines->firstWhere('inventory_item_id', $this->beans->id);
    $milkLine = $order->lines->firstWhere('inventory_item_id', $this->milk->id);

    // A third of the beans: 1.000.000 / 3 = 333.333,33 → 333.333.
    inBranch($this->business, $this->main)->post(route('inventory.purchases.receive', $order), ['lines' => [
        ['purchase_order_line_id' => $beansLine->id, 'quantity' => '1000'],
        ['purchase_order_line_id' => $milkLine->id, 'quantity' => '0'],
    ]])->assertSessionHasNoErrors();

    $order = purchaseNumbered($this->business, $order->number);
    expect($order->status)->toBe('partial')
        ->and(stockAt($this->business, $this->main, $this->beans)->quantity)->toBe('1000.000')
        ->and(stockAt($this->business, $this->main, $this->milk))->toBeNull();

    // The rest: the completing receipt takes what is left of the price.
    inBranch($this->business, $this->main)->post(route('inventory.purchases.receive', $order), ['lines' => [
        ['purchase_order_line_id' => $beansLine->id, 'quantity' => '2000'],
        ['purchase_order_line_id' => $milkLine->id, 'quantity' => '10000'],
    ], 'note' => 'Sisa datang'])->assertSessionHasNoErrors();

    $order = purchaseNumbered($this->business, $order->number);
    expect($order->status)->toBe('received')
        ->and($order->completed_at)->not->toBeNull()
        ->and(stockAt($this->business, $this->main, $this->beans)->quantity)->toBe('3000.000')
        ->and(stockAt($this->business, $this->main, $this->milk)->quantity)->toBe('10000.000');

    tenancy()->runAs($this->business->tenant, function () {
        $costs = StockMovement::query()->where('inventory_item_id', $this->beans->id)->orderBy('created_at')->pluck('cost_total')->all();
        expect($costs)->toBe([333_333, 666_667])
            ->and(StockMovement::query()->where('type', 'purchase')->count())->toBe(3)
            ->and((int) GoodsReceiptLine::query()->sum('cost_total'))->toBe(1_220_000);
    });

    // Average cost: 1.000.000 for 3.000 g.
    expect(round((float) stockAt($this->business, $this->main, $this->beans)->avg_cost, 2))->toBe(333.33);
});

test('bought and received at once', function () {
    placePurchase($this->business, $this->main, $this->supplier, [
        ['inventory_item_id' => $this->beans->id, 'quantity' => '500', 'total_cost' => 125_000],
    ], receiveNow: true)->assertSessionHasNoErrors();

    $order = latestPurchase($this->business);
    expect($order->status)->toBe('received')
        ->and(stockAt($this->business, $this->main, $this->beans)->quantity)->toBe('500.000');
});

test('receiving more than ordered, or after the order ended, is refused', function () {
    placePurchase($this->business, $this->main, $this->supplier, [
        ['inventory_item_id' => $this->beans->id, 'quantity' => '1000', 'total_cost' => 250_000],
    ])->assertSessionHasNoErrors();
    $order = latestPurchase($this->business);
    $line = $order->lines->first();

    inBranch($this->business, $this->main)->post(route('inventory.purchases.receive', $order), ['lines' => [
        ['purchase_order_line_id' => $line->id, 'quantity' => '1000.001'],
    ]])->assertSessionHasErrors("lines.{$line->id}");

    inBranch($this->business, $this->main)->post(route('inventory.purchases.receive', $order), ['lines' => [
        ['purchase_order_line_id' => $line->id, 'quantity' => '400'],
    ]])->assertSessionHasNoErrors();

    // Part arrived: ending it closes it (what came stays in stock).
    inBranch($this->business, $this->main)->post(route('inventory.purchases.end', $order), ['reason' => 'Supplier kehabisan'])->assertSessionHasNoErrors();
    expect(purchaseNumbered($this->business, $order->number)->status)->toBe('closed')
        ->and(stockAt($this->business, $this->main, $this->beans)->quantity)->toBe('400.000');

    inBranch($this->business, $this->main)->post(route('inventory.purchases.receive', $order), ['lines' => [
        ['purchase_order_line_id' => $line->id, 'quantity' => '100'],
    ]])->assertSessionHasErrors('order');

    // Nothing arrived: ending it cancels it.
    placePurchase($this->business, $this->main, $this->supplier, [
        ['inventory_item_id' => $this->milk->id, 'quantity' => '1000', 'total_cost' => 22_000],
    ]);
    $second = latestPurchase($this->business);
    expect($second->number)->toEndWith('-0002');
    inBranch($this->business, $this->main)->post(route('inventory.purchases.end', $second), ['reason' => 'Salah pesan'])->assertSessionHasNoErrors();
    $second = purchaseNumbered($this->business, $second->number);
    expect($second->status)->toBe('cancelled')->and($second->cancelled_at)->not->toBeNull();
});

test('an order is handled from its own branch', function () {
    placePurchase($this->business, $this->main, $this->supplier, [
        ['inventory_item_id' => $this->beans->id, 'quantity' => '1000', 'total_cost' => 250_000],
    ]);
    $order = latestPurchase($this->business);

    inBranch($this->business, $this->dago)->get(route('inventory.purchases.show', $order))->assertNotFound();
    inBranch($this->business, $this->dago)->post(route('inventory.purchases.receive', $order), ['lines' => [
        ['purchase_order_line_id' => $order->lines->first()->id, 'quantity' => '1000'],
    ]])->assertNotFound();
    inBranch($this->business, $this->main)->get(route('inventory.purchases.show', $order))->assertOk();
});

test('a transfer leaves the sender at its average and arrives with the same value', function () {
    tenancy()->runAs($this->business->tenant, fn () => app(StockLedger::class)->post($this->main->id, $this->beans->id, 'purchase', '2000', ['cost_total' => 500_000]));

    inBranch($this->business, $this->main)->post(route('inventory.transfers.store'), [
        'to_branch_id' => $this->dago->id,
        'lines' => [['inventory_item_id' => $this->beans->id, 'quantity' => '500']],
        'note' => 'Stok Dago menipis',
    ])->assertSessionHasNoErrors();

    $transfer = tenancy()->runAs($this->business->tenant, fn () => StockTransfer::query()->with('lines')->sole());
    expect($transfer->status)->toBe('in_transit')
        ->and($transfer->number)->toMatch('/^TRF-\d{4}-0001$/')
        ->and($transfer->lines->first()->cost_total)->toBe(125_000)
        ->and(stockAt($this->business, $this->main, $this->beans)->quantity)->toBe('1500.000')
        ->and(stockAt($this->business, $this->dago, $this->beans))->toBeNull();

    // Only the receiving branch can receive; only the sender can cancel.
    inBranch($this->business, $this->main)->post(route('inventory.transfers.receive', $transfer))->assertSessionHasErrors('transfer');
    inBranch($this->business, $this->dago)->post(route('inventory.transfers.cancel', $transfer), ['reason' => 'Coba'])->assertSessionHasErrors('transfer');

    inBranch($this->business, $this->dago)->post(route('inventory.transfers.receive', $transfer))->assertSessionHasNoErrors();
    $dago = stockAt($this->business, $this->dago, $this->beans);
    expect($dago->quantity)->toBe('500.000')
        ->and(round((float) $dago->avg_cost, 2))->toBe(250.0);

    // Received once only.
    inBranch($this->business, $this->dago)->post(route('inventory.transfers.receive', $transfer))->assertSessionHasErrors('transfer');
    expect(stockAt($this->business, $this->dago, $this->beans)->quantity)->toBe('500.000');
});

test('a cancelled transfer returns to the sender; sending more than there is is refused', function () {
    tenancy()->runAs($this->business->tenant, fn () => app(StockLedger::class)->post($this->main->id, $this->milk->id, 'purchase', '1000', ['cost_total' => 22_000]));

    inBranch($this->business, $this->main)->post(route('inventory.transfers.store'), [
        'to_branch_id' => $this->dago->id,
        'lines' => [['inventory_item_id' => $this->milk->id, 'quantity' => '1000.5']],
    ])->assertSessionHasErrors("lines.{$this->milk->id}");

    inBranch($this->business, $this->main)->post(route('inventory.transfers.store'), [
        'to_branch_id' => $this->main->id,
        'lines' => [['inventory_item_id' => $this->milk->id, 'quantity' => '1']],
    ])->assertSessionHasErrors('to_branch_id');

    inBranch($this->business, $this->main)->post(route('inventory.transfers.store'), [
        'to_branch_id' => $this->dago->id,
        'lines' => [['inventory_item_id' => $this->milk->id, 'quantity' => '400']],
    ])->assertSessionHasNoErrors();
    $transfer = tenancy()->runAs($this->business->tenant, fn () => StockTransfer::query()->sole());
    expect(stockAt($this->business, $this->main, $this->milk)->quantity)->toBe('600.000');

    inBranch($this->business, $this->main)->post(route('inventory.transfers.cancel', $transfer), ['reason' => 'Kurir batal'])->assertSessionHasNoErrors();
    $transfer = tenancy()->runAs($this->business->tenant, fn () => StockTransfer::query()->sole());
    expect($transfer->status)->toBe('cancelled')
        ->and(stockAt($this->business, $this->main, $this->milk)->quantity)->toBe('1000.000')
        ->and(stockAt($this->business, $this->dago, $this->milk))->toBeNull();

    // A branch that is neither side does not see it.
    $third = $this->business->addBranch('Cabang Ketiga', 'KTG');
    inBranch($this->business, $third)->get(route('inventory.transfers.show', $transfer))->assertNotFound();
});

test('suppliers are named uniquely and archived only without open orders', function () {
    inBranch($this->business, $this->main)->post(route('inventory.suppliers.store'), ['name' => 'cv biji NUSANTARA'])->assertSessionHasErrors('name');
    inBranch($this->business, $this->main)->post(route('inventory.suppliers.store'), [
        'name' => 'Susu Lembang', 'phone' => '0812-3456-7890', 'email' => 'bukan email',
    ])->assertSessionHasErrors('email');
    inBranch($this->business, $this->main)->post(route('inventory.suppliers.store'), [
        'name' => 'Susu Lembang', 'contact_name' => 'Bu Rina', 'phone' => '0812-3456-7890',
    ])->assertSessionHasNoErrors();

    placePurchase($this->business, $this->main, $this->supplier, [
        ['inventory_item_id' => $this->beans->id, 'quantity' => '1000', 'total_cost' => 250_000],
    ]);
    inBranch($this->business, $this->main)->delete(route('inventory.suppliers.destroy', $this->supplier))->assertSessionHasErrors('supplier');

    inBranch($this->business, $this->main)->post(route('inventory.purchases.end', latestPurchase($this->business)), ['reason' => 'Tidak jadi']);
    inBranch($this->business, $this->main)->delete(route('inventory.suppliers.destroy', $this->supplier))->assertSessionHasNoErrors();

    tenancy()->runAs($this->business->tenant, function () {
        expect(Supplier::query()->pluck('name')->all())->toBe(['Susu Lembang'])
            ->and(Supplier::withTrashed()->count())->toBe(2);
    });
    // The archived supplier still shows on its old order.
    inBranch($this->business, $this->main)->get(route('inventory.purchases.show', latestPurchase($this->business)))->assertOk();
});

test('purchasing needs its permission and stays inside the business', function () {
    $cashier = $this->business->addMember('cashier');
    inBranch($this->business, $this->main, $cashier)->get(route('inventory.purchases.index'))->assertForbidden();
    inBranch($this->business, $this->main, $cashier)->get(route('inventory.transfers.index'))->assertForbidden();
    inBranch($this->business, $this->main, $cashier)->post(route('inventory.suppliers.store'), ['name' => 'X'])->assertForbidden();

    $manager = $this->business->addMember('manager');
    inBranch($this->business, $this->main, $manager)->get(route('inventory.purchases.create'))->assertOk();
    inBranch($this->business, $this->main, $manager)->get(route('inventory.transfers.create'))->assertOk();

    $other = createBusiness('Toko Lain');
    $theirs = stockItem($other, 'Teh', 'g');
    $theirBranch = $other->mainBranch();

    // Another business's supplier, item or branch cannot be used.
    placePurchase($this->business, $this->main, tenancy()->runAs($other->tenant, function (): Supplier {
        $supplier = new Supplier;
        $supplier->name = 'Supplier Lain';
        $supplier->save();

        return $supplier;
    }), [['inventory_item_id' => $this->beans->id, 'quantity' => '1', 'total_cost' => 1]])->assertSessionHasErrors('supplier_id');
    placePurchase($this->business, $this->main, $this->supplier, [
        ['inventory_item_id' => $theirs->id, 'quantity' => '1', 'total_cost' => 1],
    ])->assertSessionHasErrors('lines');
    inBranch($this->business, $this->main)->post(route('inventory.transfers.store'), [
        'to_branch_id' => $theirBranch->id,
        'lines' => [['inventory_item_id' => $this->beans->id, 'quantity' => '1']],
    ])->assertSessionHasErrors('to_branch_id');

    placePurchase($this->business, $this->main, $this->supplier, [
        ['inventory_item_id' => $this->beans->id, 'quantity' => '1', 'total_cost' => 1],
    ]);
    actingInBusiness($other->owner, $other)->get(route('inventory.purchases.show', latestPurchase($this->business)))->assertNotFound();
});
