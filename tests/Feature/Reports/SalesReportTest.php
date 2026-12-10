<?php

use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use Inertia\Testing\AssertableInertia;

/*
 * Reports: sales, refunds, voids, payments and gross profit reconcile with
 * the orders and payments behind them.
 */

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
    $this->branch = $this->business->mainBranch();
    // Latte: 30.000 + 10% tax, stock tracked at 12.000 a cup.
    $this->latte = sellable($this->business, 'Latte', 30_000, 1_000);
    // Croissant: no tax, stock not tracked (no cost known).
    $this->croissant = sellable($this->business, 'Croissant', 20_000);

    $item = tenancy()->runAs($this->business->tenant, function (): InventoryItem {
        $item = new InventoryItem;
        $item->name = 'Latte';
        $item->unit = 'pcs';
        $item->product_variant_id = $this->latte->id;
        $item->save();

        return $item;
    });
    actingInBusiness($this->owner, $this->business)
        ->post(route('inventory.items.adjust', $item), ['direction' => 'in', 'type' => 'adjustment', 'quantity' => '10', 'unit_cost' => 12_000, 'reason' => 'Stok awal'])
        ->assertSessionHasNoErrors();
});

function reportSale(Business $business, array $lines, int $total): Order
{
    actingInBusiness($business->owner, $business)->post(route('pos.checkout'), cart($lines, $total))->assertSessionHasNoErrors();

    return tenancy()->runAs($business->tenant, fn () => Order::query()->latest('created_at')->latest('number')->firstOrFail());
}

function reportProps(Business $business, $user, array $query = []): array
{
    $props = [];
    actingInBusiness($user, $business)->get(route('reports.index', $query))
        ->assertOk()
        ->assertInertia(function (AssertableInertia $page) use (&$props) {
            $page->component('reports/index');
            $props = $page->toArray()['props'];
        });

    return $props;
}

/**
 * A day with sales, a void, an unpaid bill and a refund with the goods put
 * back.
 */
function reportBusyDay(Business $business, ProductVariant $latte, ProductVariant $croissant): Order
{
    openShift($business->owner, $business, 100_000);
    $refunded = reportSale($business, [[$latte, 2]], 66_000);     // net 60.000, tax 6.000, cost 24.000
    reportSale($business, [[$croissant, 1]], 20_000);              // net 20.000, cost unknown
    $voided = reportSale($business, [[$latte, 1]], 33_000);
    actingInBusiness($business->owner, $business)->post(route('orders.void', $voided), ['reason' => 'Salah input'])->assertSessionHasNoErrors();
    $bill = cart([[$latte, 1]], 33_000);
    unset($bill['tendered']);
    actingInBusiness($business->owner, $business)->post(route('pos.bills.store'), $bill)->assertSessionHasNoErrors();

    // Refunds are made after the sale's shift is closed.
    $shift = tenancy()->runAs($business->tenant, fn () => CashSession::query()->whereNull('closed_at')->sole());
    actingInBusiness($business->owner, $business)->post(route('shifts.close', $shift), ['counted_amount' => 186_000])->assertSessionHasNoErrors();
    openShift($business->owner, $business, 100_000);
    actingInBusiness($business->owner, $business)->post(route('orders.refund', $refunded), ['reason' => 'Pelanggan komplain', 'restock' => true])->assertSessionHasNoErrors();

    return $refunded;
}

test('the summary reconciles sales, refunds, voids and payments, and separates revenue from profit', function () {
    reportBusyDay($this->business, $this->latte, $this->croissant);

    $summary = reportProps($this->business, $this->owner)['summary'];

    expect($summary)->toMatchArray([
        'orders' => 2,                // the refunded sale still happened; void and open bill are not sales
        'gross' => 80_000,
        'tax' => 6_000,
        'total' => 86_000,
        'net_sales' => 80_000,
        'average_order' => 43_000,
        'refunds_count' => 1,
        'refunds_amount' => 66_000,
        'refunds_net' => 60_000,
        'refunds_cost' => 24_000,     // goods went back on the shelf
        'net_revenue' => 20_000,
        'cogs' => 0,
        'gross_profit' => 20_000,
        'margin_bp' => 10_000,
        'unknown_cost_lines' => 1,    // the croissant
        'voids_count' => 1,
        'voids_amount' => 33_000,
        'open_count' => 1,
        'open_amount' => 33_000,
        'payments_total' => 86_000,
        'unreconciled' => 0,
    ]);

    // The same figures, cross-checked against the raw orders and payments.
    tenancy()->runAs($this->business->tenant, function () use ($summary) {
        $completed = Order::query()->where('status', 'completed');
        expect((int) (clone $completed)->sum('grand_total'))->toBe($summary['total'])
            ->and((int) (clone $completed)->count())->toBe($summary['orders']);
    });
});

test('the breakdowns add up to the summary', function () {
    reportBusyDay($this->business, $this->latte, $this->croissant);
    $props = reportProps($this->business, $this->owner);
    $summary = $props['summary'];

    $daily = collect($props['daily']);
    expect($daily->sum('total'))->toBe($summary['total'])
        ->and($daily->sum('net_revenue'))->toBe($summary['net_revenue'])
        ->and($daily->sum('gross_profit'))->toBe($summary['gross_profit']);

    $payments = collect($props['payments'])->keyBy('method');
    expect($payments['cash']['received'])->toBe(86_000)
        ->and($payments['cash']['refunded'])->toBe(66_000)
        ->and($payments['card']['received'])->toBe(0);

    // Products: only sales that were not refunded.
    expect($props['products'])->toBe([[
        'product' => 'Croissant', 'variant' => null, 'quantity' => 1, 'net_sales' => 20_000, 'cogs' => 0, 'gross_profit' => 20_000, 'unknown_cost' => true,
    ]]);

    expect(collect($props['by_branch'])->sum('total'))->toBe($summary['total'])
        ->and(collect($props['by_cashier'])->sum('total'))->toBe($summary['total'])
        ->and($props['by_cashier'][0]['name'])->toBe($this->owner->name);
});

test('a date range without sales is empty, and bad ranges are refused', function () {
    reportBusyDay($this->business, $this->latte, $this->croissant);

    $props = reportProps($this->business, $this->owner, ['from' => '2020-01-01', 'to' => '2020-01-07']);
    expect($props['summary']['orders'])->toBe(0)
        ->and($props['summary']['refunds_count'])->toBe(0)
        ->and($props['daily'])->toHaveCount(7);

    actingInBusiness($this->owner, $this->business)->get(route('reports.index', ['from' => '2020-02-01', 'to' => '2020-01-01']))->assertSessionHasErrors('to');
    actingInBusiness($this->owner, $this->business)->get(route('reports.index', ['from' => '2020-01-01', 'to' => '2021-06-01']))->assertSessionHasErrors('from');
});

test('reports are limited to the member\'s branches and business, and need report.view', function () {
    reportBusyDay($this->business, $this->latte, $this->croissant);

    // A cashier cannot see reports.
    $cashier = $this->business->addMember('cashier');
    actingInBusiness($cashier, $this->business)->get(route('reports.index'))->assertForbidden();

    // A manager of another branch sees nothing of Pusat, and cannot ask for it.
    $dago = $this->business->addBranch('Cabang Dago', 'DAGO');
    $manager = $this->business->addMember('manager', [$dago]);
    expect(reportProps($this->business, $manager)['summary']['orders'])->toBe(0);
    actingInBusiness($manager, $this->business)->get(route('reports.index', ['branch' => $this->branch->id]))->assertForbidden();

    // Another business sees nothing.
    $other = createBusiness('Warung Lain');
    expect(reportProps($other, $other->owner)['summary']['total'])->toBe(0);
    actingInBusiness($other->owner, $other)->get(route('reports.index', ['branch' => $this->branch->id]))->assertForbidden();
});

test('CSV exports open in a spreadsheet without running formulas from product names', function () {
    $evil = sellable($this->business, '=HYPERLINK("http://contoh.test","klik")', 10_000);
    openShift($this->owner, $this->business, 0);
    reportSale($this->business, [[$evil, 1]], 10_000);

    $response = actingInBusiness($this->owner, $this->business)->get(route('reports.export', ['type' => 'products']));
    $response->assertOk()->assertHeader('content-type', 'text/csv; charset=UTF-8');
    $csv = $response->streamedContent();

    expect($csv)->toStartWith("\xEF\xBB\xBF")
        ->and($csv)->toContain('Produk,Varian,Terjual')
        ->and($csv)->toContain('"\'=HYPERLINK(')
        ->and($csv)->not->toContain("\n=HYPERLINK");

    $daily = actingInBusiness($this->owner, $this->business)->get(route('reports.export', ['type' => 'daily']))->streamedContent();
    expect($daily)->toContain('Tanggal,Transaksi')->and($daily)->toContain(',10000,');

    $cashier = $this->business->addMember('cashier');
    actingInBusiness($cashier, $this->business)->get(route('reports.export', ['type' => 'daily']))->assertForbidden();
});
