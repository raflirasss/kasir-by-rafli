<?php

use App\Modules\Audit\Models\AuditLog;
use App\Modules\Tenancy\Models\TenantUser;

beforeEach(function () {
    $this->business = createBusiness();
    $this->asOwner = fn () => actingInBusiness($this->business->owner, $this->business);
});

test('the team page lists members and what can be done with them', function () {
    $cashier = $this->business->addMember('cashier');

    ($this->asOwner)()
        ->get(route('team.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('team/index')
            ->has('members', 2)
            ->where('members.0.is_owner', true)
            ->where('members.0.can.update', false)
            ->where('members.1.email', $cashier->email)
            ->where('members.1.role_names', ['Kasir'])
            ->where('members.1.can.update', true)
            ->has('roles', 4)
            ->where('can.invite', true));
});

test('a member\'s roles, branches and status can be changed', function () {
    $dago = $this->business->addBranch('Dago', 'DAGO');
    $cashier = $this->business->addMember('cashier');
    $membership = $this->business->membershipOf($cashier);

    ($this->asOwner)()
        ->patch(route('team.members.update', $membership), [
            'role_ids' => [$this->business->role('manager')->id],
            'all_branches' => false,
            'branch_ids' => [$dago->id],
            'status' => 'active',
        ])
        ->assertRedirect(route('team.index'));

    $membership = $this->business->membershipOf($cashier);

    expect($membership->roles->pluck('slug')->all())->toBe(['manager'])
        ->and($membership->all_branches)->toBeFalse()
        ->and($membership->branches->pluck('id')->all())->toBe([$dago->id]);

    tenancy()->runAs($this->business->tenant, fn () => expect(AuditLog::query()->where('event', 'member.updated')->count())->toBe(1));

    // Suspending cuts access immediately.
    ($this->asOwner)()->patch(route('team.members.update', $membership), [
        'role_ids' => [$this->business->role('manager')->id],
        'all_branches' => false,
        'branch_ids' => [$dago->id],
        'status' => 'suspended',
    ])->assertRedirect();

    actingInBusiness($cashier, $this->business)->get(route('dashboard'))->assertRedirect(route('onboarding.create'));
});

test('the owner and one\'s own membership cannot be changed', function () {
    $admin = $this->business->addMember('admin');
    $asAdmin = actingInBusiness($admin, $this->business);

    $payload = ['role_ids' => [$this->business->role('cashier')->id], 'all_branches' => true, 'status' => 'active'];

    $asAdmin->patch(route('team.members.update', $this->business->membershipOf($this->business->owner)), $payload)->assertForbidden();
    $asAdmin->delete(route('team.members.destroy', $this->business->membershipOf($this->business->owner)))->assertForbidden();
    $asAdmin->patch(route('team.members.update', $this->business->membershipOf($admin)), $payload)->assertForbidden();
    $asAdmin->delete(route('team.members.destroy', $this->business->membershipOf($admin)))->assertForbidden();

    expect($this->business->membershipOf($this->business->owner)->is_owner)->toBeTrue()
        ->and($this->business->membershipOf($admin)->roles->pluck('slug')->all())->toBe(['admin']);
});

test('the owner role cannot be assigned to a member', function () {
    $cashier = $this->business->addMember('cashier');

    ($this->asOwner)()
        ->patch(route('team.members.update', $this->business->membershipOf($cashier)), [
            'role_ids' => [$this->business->role('owner')->id],
            'all_branches' => true,
            'status' => 'active',
        ])
        ->assertSessionHasErrors('role_ids');
});

test('a member manager cannot promote beyond their own permissions', function () {
    $supervisors = $this->business->addRole('Supervisor', ['member.view', 'member.manage', 'pos.use', 'order.view', 'kitchen.use']);
    $supervisor = $this->business->addMember('cashier');
    $this->business->membershipOf($supervisor)->syncRoles([$supervisors->id]);

    $cashier = $this->business->addMember('cashier');
    $admin = $this->business->addMember('admin');
    $asSupervisor = actingInBusiness($supervisor, $this->business);

    // Cannot promote a cashier to admin…
    $asSupervisor->patch(route('team.members.update', $this->business->membershipOf($cashier)), [
        'role_ids' => [$this->business->role('admin')->id], 'all_branches' => true, 'status' => 'active',
    ])->assertSessionHasErrors('role_ids');

    // …nor demote or remove an admin.
    $asSupervisor->patch(route('team.members.update', $this->business->membershipOf($admin)), [
        'role_ids' => [$this->business->role('cashier')->id], 'all_branches' => true, 'status' => 'active',
    ])->assertSessionHasErrors('role_ids');
    $asSupervisor->delete(route('team.members.destroy', $this->business->membershipOf($admin)))->assertSessionHasErrors('member');

    // Roles within their reach are fine.
    $asSupervisor->patch(route('team.members.update', $this->business->membershipOf($cashier)), [
        'role_ids' => [$supervisors->id], 'all_branches' => true, 'status' => 'active',
    ])->assertSessionHasNoErrors();

    expect($this->business->membershipOf($admin)->roles->pluck('slug')->all())->toBe(['admin'])
        ->and($this->business->membershipOf($cashier)->roles->pluck('slug')->all())->toBe(['supervisor']);
});

test('a member can be removed and loses access', function () {
    $cashier = $this->business->addMember('cashier');
    $membership = $this->business->membershipOf($cashier);

    ($this->asOwner)()->delete(route('team.members.destroy', $membership))->assertRedirect(route('team.index'));

    expect(TenantUser::query()->whereKey($membership->id)->exists())->toBeFalse();

    actingInBusiness($cashier, $this->business)->get(route('dashboard'))->assertRedirect(route('onboarding.create'));
});

test('someone without member.manage cannot change or remove members', function () {
    $manager = $this->business->addMember('manager');
    $cashier = $this->business->addMember('cashier');
    $membership = $this->business->membershipOf($cashier);

    $asManager = actingInBusiness($manager, $this->business);

    $asManager->patch(route('team.members.update', $membership), [
        'role_ids' => [$this->business->role('cashier')->id], 'all_branches' => true, 'status' => 'suspended',
    ])->assertForbidden();
    $asManager->delete(route('team.members.destroy', $membership))->assertForbidden();
});
