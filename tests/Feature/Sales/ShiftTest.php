<?php

use App\Models\User;
use App\Modules\Audit\Models\AuditLog;
use App\Modules\Sales\Models\CashSession;

beforeEach(function () {
    $this->business = createBusiness();
    $this->owner = $this->business->owner;
    $this->item = sellable($this->business, 'Teh', 10_000);
});

function shiftOf(Business $business, User $user): CashSession
{
    return tenancy()->runAs($business->tenant, fn () => CashSession::query()->where('opened_by_user_id', $user->id)->latest('opened_at')->firstOrFail());
}

test('a cashier opens one shift at a time per branch', function () {
    openShift($this->owner, $this->business, 75_000);

    actingInBusiness($this->owner, $this->business)
        ->post(route('shifts.store'), ['opening_amount' => 10_000])
        ->assertSessionHasErrors('opening_amount');

    expect(shiftOf($this->business, $this->owner)->opening_amount)->toBe(75_000);
});

test('closing computes the expected cash from the ledger and records the difference', function () {
    openShift($this->owner, $this->business, 100_000);
    $shift = shiftOf($this->business, $this->owner);
    $as = fn () => actingInBusiness($this->owner, $this->business);

    $as()->post(route('pos.checkout'), cart([[$this->item, 3]], 30_000, tendered: 50_000))->assertSessionHasNoErrors();
    $as()->post(route('shifts.movements.store', $shift), ['type' => 'cash_in', 'amount' => 20_000, 'reason' => 'Tambah kembalian'])->assertSessionHasNoErrors();
    $as()->post(route('shifts.movements.store', $shift), ['type' => 'cash_out', 'amount' => 5_000, 'reason' => 'Beli es batu'])->assertSessionHasNoErrors();

    // 100.000 + 30.000 + 20.000 − 5.000 = 145.000; the cashier counts 144.000.
    $as()->post(route('shifts.close', $shift), ['counted_amount' => 144_000, 'note' => 'Kurang seribu'])
        ->assertRedirect(route('shifts.show', $shift));

    $shift->refresh();
    expect($shift->expected_amount)->toBe(145_000)
        ->and($shift->counted_amount)->toBe(144_000)
        ->and($shift->closed_at)->not->toBeNull()
        ->and($shift->closing_note)->toBe('Kurang seribu');

    $as()->get(route('shifts.show', $shift))
        ->assertInertia(fn ($page) => $page->component('shifts/show')
            ->where('session.expected_amount', 145_000)
            ->where('session.sales', 30_000)
            ->where('can.operate', false)
            ->has('movements', 3)
            ->where('movements.0.type', 'sale')
            ->where('movements.0.order_number', fn (string $number) => str_starts_with($number, 'PUSAT-'))
            ->where('movements.2.amount', -5_000));

    // No more sales or cash movements on a closed shift.
    $as()->post(route('pos.checkout'), cart([[$this->item, 1]], 10_000))->assertSessionHasErrors('cart');
    $as()->post(route('shifts.movements.store', $shift), ['type' => 'cash_in', 'amount' => 1_000, 'reason' => 'Coba'])->assertSessionHasErrors('amount');
    $as()->post(route('shifts.close', $shift), ['counted_amount' => 1])->assertSessionHasErrors('counted_amount');
});

test('cash out cannot exceed what should be in the drawer', function () {
    openShift($this->owner, $this->business, 10_000);
    $shift = shiftOf($this->business, $this->owner);

    actingInBusiness($this->owner, $this->business)
        ->post(route('shifts.movements.store', $shift), ['type' => 'cash_out', 'amount' => 10_001, 'reason' => 'Setor bank'])
        ->assertSessionHasErrors('amount');
});

test('a cash movement needs a reason', function () {
    openShift($this->owner, $this->business);
    $shift = shiftOf($this->business, $this->owner);

    actingInBusiness($this->owner, $this->business)
        ->post(route('shifts.movements.store', $shift), ['type' => 'cash_in', 'amount' => 1_000, 'reason' => ''])
        ->assertSessionHasErrors('reason');
});

test('only the cashier who opened a shift can move cash; closing also needs shift.manage', function () {
    $cashier = $this->business->addMember('cashier');
    $colleague = $this->business->addMember('cashier');
    openShift($cashier, $this->business);
    $shift = shiftOf($this->business, $cashier);

    actingInBusiness($colleague, $this->business)
        ->post(route('shifts.close', $shift), ['counted_amount' => 0])
        ->assertForbidden();

    actingInBusiness($this->owner, $this->business)
        ->post(route('shifts.movements.store', $shift), ['type' => 'cash_out', 'amount' => 1, 'reason' => 'Ambil'])
        ->assertForbidden();

    // The owner (shift.manage) closes the abandoned drawer; the audit says so.
    actingInBusiness($this->owner, $this->business)
        ->post(route('shifts.close', $shift), ['counted_amount' => 100_000, 'card_settlement_amount' => 0])
        ->assertSessionHasNoErrors();

    tenancy()->runAs($this->business->tenant, function () use ($shift, $cashier) {
        $closed = $shift->fresh();
        expect($closed?->closed_by_user_id)->toBe($this->owner->id)
            ->and($closed?->card_settlement_amount)->toBe(0)
            ->and(AuditLog::query()->where('event', 'shift.closed')->latest('id')->first()?->getAttribute('properties')['closed_for'] ?? null)
            ->toBe($cashier->id);
    });
});

test('cashiers see only their own shifts and not the expected cash while open', function () {
    $cashier = $this->business->addMember('cashier');
    $other = $this->business->addMember('cashier');
    openShift($cashier, $this->business, 40_000);
    openShift($other, $this->business);

    actingInBusiness($cashier, $this->business)->get(route('shifts.index'))
        ->assertInertia(fn ($page) => $page->component('shifts/index')->has('sessions.data', 1));

    actingInBusiness($cashier, $this->business)->get(route('shifts.show', shiftOf($this->business, $cashier)))
        ->assertInertia(fn ($page) => $page->where('session.expected_amount', null)->where('can.operate', true));

    actingInBusiness($cashier, $this->business)->get(route('shifts.show', shiftOf($this->business, $other)))->assertForbidden();

    // The owner (shift.view) sees all shifts, and the expected cash.
    actingInBusiness($this->owner, $this->business)->get(route('shifts.index'))
        ->assertInertia(fn ($page) => $page->has('sessions.data', 2));
    actingInBusiness($this->owner, $this->business)->get(route('shifts.show', shiftOf($this->business, $cashier)))
        ->assertInertia(fn ($page) => $page->where('session.expected_amount', 40_000)->where('can.operate', false));
});

test('shifts of another business are not found', function () {
    $other = createBusiness('Toko Lain');
    openShift($other->owner, $other);

    actingInBusiness($this->owner, $this->business)
        ->get(route('shifts.show', shiftOf($other, $other->owner)))
        ->assertNotFound();
});
