<?php

use App\Modules\Access\Models\Role;
use App\Modules\Audit\Models\AuditLog;

beforeEach(function () {
    $this->business = createBusiness();
    $this->admin = $this->business->addMember('admin');
});

test('roles are listed with their permissions', function () {
    actingInBusiness($this->admin, $this->business)
        ->get(route('roles.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('roles/index')
            ->has('roles', 4)
            ->where('roles.0.name', 'Pemilik')
            ->where('roles.0.can.update', false)
            ->where('can.create', true));
});

test('an admin can create a custom role', function () {
    actingInBusiness($this->admin, $this->business)
        ->post(route('roles.store'), [
            'name' => 'Kepala Toko',
            'description' => 'Mengawasi satu toko',
            'permissions' => ['branch.view', 'member.view'],
        ])
        ->assertRedirect(route('roles.index'));

    $role = $this->business->role('kepala-toko');

    expect($role->is_system)->toBeFalse()
        ->and($role->tenant_id)->toBe($this->business->tenant->id)
        ->and($role->load('permissions')->permissionKeys())->toBe(['branch.view', 'member.view']);

    tenancy()->runAs($this->business->tenant, fn () => expect(AuditLog::query()->where('event', 'role.created')->count())->toBe(1));
});

test('a role name must be unique within the tenant only', function () {
    $other = createBusiness('Toko Sebelah');
    $other->addRole('Kepala Toko', []);

    $asAdmin = actingInBusiness($this->admin, $this->business);

    $asAdmin->post(route('roles.store'), ['name' => 'Kepala Toko', 'permissions' => []])->assertSessionHasNoErrors();
    $asAdmin->post(route('roles.store'), ['name' => 'Kepala Toko', 'permissions' => []])->assertSessionHasErrors('name');
});

test('unknown permissions are rejected', function () {
    actingInBusiness($this->admin, $this->business)
        ->post(route('roles.store'), ['name' => 'Aneh', 'permissions' => ['world.destroy']])
        ->assertSessionHasErrors('permissions.0');
});

test('a role can be updated', function () {
    $role = $this->business->addRole('Kepala Toko', ['branch.view']);

    actingInBusiness($this->admin, $this->business)
        ->patch(route('roles.update', $role), [
            'name' => 'Kepala Cabang',
            'permissions' => ['branch.view', 'branch.manage'],
        ])
        ->assertRedirect(route('roles.index'));

    $role = $role->fresh();

    expect($role->name)->toBe('Kepala Cabang')
        ->and($role->slug)->toBe('kepala-toko')
        ->and($role->load('permissions')->permissionKeys())->toBe(['branch.manage', 'branch.view']);
});

test('the owner role cannot be edited or deleted', function () {
    $owner = $this->business->role('owner');
    $asOwner = actingInBusiness($this->business->owner, $this->business);

    $asOwner->patch(route('roles.update', $owner), ['name' => 'Raja', 'permissions' => []])->assertForbidden();
    $asOwner->delete(route('roles.destroy', $owner))->assertForbidden();

    expect($owner->fresh()->name)->toBe('Pemilik');
});

test('built-in roles cannot be deleted', function () {
    actingInBusiness($this->business->owner, $this->business)
        ->delete(route('roles.destroy', $this->business->role('cashier')))
        ->assertForbidden();
});

test('a role that is still assigned cannot be deleted', function () {
    $role = $this->business->addRole('Kepala Toko', ['branch.view']);
    $member = $this->business->addMember('cashier');
    $this->business->membershipOf($member)->syncRoles([$role->id]);

    actingInBusiness($this->admin, $this->business)
        ->delete(route('roles.destroy', $role))
        ->assertSessionHasErrors('role');

    expect($role->fresh())->not->toBeNull();
});

test('an unused custom role can be deleted', function () {
    $role = $this->business->addRole('Sementara', ['branch.view']);

    actingInBusiness($this->admin, $this->business)
        ->delete(route('roles.destroy', $role))
        ->assertRedirect(route('roles.index'));

    expect(Role::query()->whereKey($role->id)->exists())->toBeFalse();
});

test('a role editor cannot grant permissions they do not hold', function () {
    $roleEditors = $this->business->addRole('Editor Peran', ['role.view', 'role.manage']);
    $editor = $this->business->addMember('cashier');
    $this->business->membershipOf($editor)->syncRoles([$roleEditors->id]);

    $asEditor = actingInBusiness($editor, $this->business);

    // Creating a stronger role…
    $asEditor->post(route('roles.store'), ['name' => 'Jalan Pintas', 'permissions' => ['member.manage']])
        ->assertSessionHasErrors('permissions');

    // …or strengthening their own.
    $asEditor->patch(route('roles.update', $roleEditors), [
        'name' => 'Editor Peran',
        'permissions' => ['role.view', 'role.manage', 'tenant.update'],
    ])->assertSessionHasErrors('permissions');

    // Within their own permissions it works.
    $asEditor->post(route('roles.store'), ['name' => 'Pembaca Peran', 'permissions' => ['role.view']])
        ->assertSessionHasNoErrors();

    expect($roleEditors->fresh()->load('permissions')->permissionKeys())->toBe(['role.manage', 'role.view'])
        ->and(Role::query()->where('name', 'Jalan Pintas')->exists())->toBeFalse();
});
