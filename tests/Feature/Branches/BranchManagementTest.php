<?php

use App\Modules\Audit\Models\AuditLog;
use App\Modules\Branches\Models\Branch;

beforeEach(function () {
    $this->business = createBusiness();
    $this->asOwner = fn () => actingInBusiness($this->business->owner, $this->business);
});

test('a branch can be created', function () {
    ($this->asOwner)()
        ->post(route('branches.store'), [
            'name' => 'Cabang Dago',
            'code' => 'dago-1',
            'city' => 'Bandung',
            'timezone' => 'Asia/Jakarta',
        ])
        ->assertRedirect(route('branches.index'));

    $branch = Branch::query()->where('code', 'DAGO-1')->sole();

    expect($branch->tenant_id)->toBe($this->business->tenant->id)
        ->and($branch->is_main)->toBeFalse()
        ->and($branch->is_active)->toBeTrue();

    tenancy()->runAs($this->business->tenant, function () use ($branch) {
        $log = AuditLog::query()->where('event', 'branch.created')->where('subject_id', $branch->id)->sole();

        expect($log->user_id)->toBe($this->business->owner->id)
            ->and($log->branch_id)->toBe($branch->id)
            ->and($log->properties['code'])->toBe('DAGO-1');
    });
});

test('a branch code is unique within the tenant but reusable across tenants', function () {
    $other = createBusiness('Toko Sebelah');
    $other->addBranch('Dago', 'DAGO');

    ($this->asOwner)()->post(route('branches.store'), ['name' => 'Dago', 'code' => 'DAGO'])->assertSessionHasNoErrors();
    ($this->asOwner)()->post(route('branches.store'), ['name' => 'Dago 2', 'code' => 'dago'])->assertSessionHasErrors('code');
    ($this->asOwner)()->post(route('branches.store'), ['name' => 'Jelek', 'code' => 'kode jelek!'])->assertSessionHasErrors('code');
});

test('the code of an archived branch can be reused', function () {
    $old = $this->business->addBranch('Dago Lama', 'DAGO');

    ($this->asOwner)()->delete(route('branches.destroy', $old))->assertRedirect(route('branches.index'));
    ($this->asOwner)()->post(route('branches.store'), ['name' => 'Dago Baru', 'code' => 'DAGO'])->assertSessionHasNoErrors();

    expect($old->fresh()->trashed())->toBeTrue()
        ->and(Branch::query()->where('code', 'DAGO')->sole()->name)->toBe('Dago Baru');
});

test('a branch can be updated and made the main branch', function () {
    $main = $this->business->mainBranch();
    $branch = $this->business->addBranch('Cabang Dago', 'DAGO');

    ($this->asOwner)()
        ->patch(route('branches.update', $branch), [
            'name' => 'Dago Atas',
            'code' => 'DAGO',
            'is_main' => true,
        ])
        ->assertRedirect(route('branches.index'));

    expect($branch->fresh()->name)->toBe('Dago Atas')
        ->and($branch->fresh()->is_main)->toBeTrue()
        ->and($main->fresh()->is_main)->toBeFalse();
});

test('the main branch cannot be deactivated or archived', function () {
    $main = $this->business->mainBranch();

    ($this->asOwner)()
        ->patch(route('branches.update', $main), ['name' => 'Pusat', 'code' => 'PUSAT', 'is_active' => false])
        ->assertSessionHasErrors('is_active');

    ($this->asOwner)()->delete(route('branches.destroy', $main))->assertSessionHasErrors('branch');

    expect($main->fresh()->is_active)->toBeTrue()
        ->and($main->fresh()->trashed())->toBeFalse();
});

test('a member limited to one branch only sees and manages that branch', function () {
    $dago = $this->business->addBranch('Dago', 'DAGO');
    $buahBatu = $this->business->addBranch('Buah Batu', 'BB');
    $admin = $this->business->addMember('admin', branches: [$dago]);

    $asAdmin = actingInBusiness($admin, $this->business);

    $asAdmin->get(route('branches.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('branches', 1)
            ->where('branches.0.code', 'DAGO')
            ->has('tenancy.branches', 1)
            ->where('tenancy.currentBranch.code', 'DAGO'));

    $asAdmin->patch(route('branches.update', $dago), ['name' => 'Dago Baru', 'code' => 'DAGO'])->assertRedirect();
    $asAdmin->patch(route('branches.update', $buahBatu), ['name' => 'Diambil', 'code' => 'BB'])->assertForbidden();
    $asAdmin->delete(route('branches.destroy', $buahBatu))->assertForbidden();

    expect($dago->fresh()->name)->toBe('Dago Baru')
        ->and($buahBatu->fresh()->name)->toBe('Buah Batu');
});

test('a branch-limited member gets access to the branch they create', function () {
    $dago = $this->business->addBranch('Dago', 'DAGO');
    $admin = $this->business->addMember('admin', branches: [$dago]);

    actingInBusiness($admin, $this->business)
        ->post(route('branches.store'), ['name' => 'Cimahi', 'code' => 'CMH'])
        ->assertRedirect();

    actingInBusiness($admin, $this->business)
        ->get(route('branches.index'))
        ->assertInertia(fn ($page) => $page->has('branches', 2));
});

test('the working branch can be switched to an accessible branch only', function () {
    $dago = $this->business->addBranch('Dago', 'DAGO');
    $buahBatu = $this->business->addBranch('Buah Batu', 'BB');
    $cashier = $this->business->addMember('cashier', branches: [$this->business->mainBranch(), $dago]);

    $asCashier = actingInBusiness($cashier, $this->business);

    $asCashier->post(route('branches.select'), ['branch_id' => $dago->id])->assertRedirect();
    $asCashier->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page->where('tenancy.currentBranch.code', 'DAGO'));

    $asCashier->post(route('branches.select'), ['branch_id' => $buahBatu->id])->assertForbidden();

    $foreign = createBusiness('Toko Sebelah')->mainBranch();
    $asCashier->post(route('branches.select'), ['branch_id' => $foreign->id])->assertForbidden();
});
