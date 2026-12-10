<?php

use App\Modules\Access\Models\Permission;
use App\Modules\Access\Support\Authorizer;
use App\Modules\Access\Support\PermissionCatalog;

test('the permissions table mirrors the catalog', function () {
    expect(Permission::query()->orderBy('sort_order')->pluck('key')->all())->toBe(PermissionCatalog::keys());
});

test('an owner holds every permission', function () {
    $business = createBusiness();

    actingInBusiness($business->owner, $business)
        ->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page->where('auth.permissions', PermissionCatalog::keys()));
});

test('permissions are the union of a member\'s roles', function () {
    $business = createBusiness();
    $user = $business->addMember('cashier');
    $extra = $business->addRole('Pengawas', ['audit.view', 'branch.view']);

    $membership = $business->membershipOf($user);
    $membership->syncRoles([$business->role('cashier')->id, $extra->id]);

    tenancy()->set($business->tenant, $membership);

    expect(app(Authorizer::class)->permissions())->toBe(['branch.view', 'pos.use', 'order.view', 'kitchen.use', 'audit.view']);

    tenancy()->clear();
});

test('a cashier cannot open back-office pages', function (string $route) {
    $business = createBusiness();
    $cashier = $business->addMember('cashier');

    actingInBusiness($cashier, $business)->get(route($route))->assertForbidden();
})->with(['branches.index', 'team.index', 'roles.index', 'activity.index', 'business.edit']);

test('a manager can look but not change', function () {
    $business = createBusiness();
    $manager = $business->addMember('manager');
    $asManager = actingInBusiness($manager, $business);

    $asManager->get(route('branches.index'))->assertOk();
    $asManager->get(route('team.index'))->assertOk();
    $asManager->get(route('roles.index'))->assertOk();

    $asManager->post(route('branches.store'), ['name' => 'Baru', 'code' => 'BARU'])->assertForbidden();
    $asManager->post(route('roles.store'), ['name' => 'Baru', 'permissions' => []])->assertForbidden();
    $asManager->patch(route('business.update'), ['name' => 'Baru'])->assertForbidden();
});

test('permissions do not carry over to another business of the same user', function () {
    $owned = createBusiness('Milik Sendiri');
    $other = createBusiness('Tempat Kerja');
    $other->addMember('cashier', user: $owned->owner);

    actingInBusiness($owned->owner, $owned)->get(route('roles.index'))->assertOk();
    actingInBusiness($owned->owner, $other)->get(route('roles.index'))->assertForbidden();
});

test('the business profile can be updated by someone with tenant.update', function () {
    $business = createBusiness();

    actingInBusiness($business->owner, $business)
        ->patch(route('business.update'), [
            'name' => 'Kopi Senja Baru',
            'business_type' => 'cafe',
            'timezone' => 'Asia/Jayapura',
            'phone' => '021-555-0101',
            'address' => 'Jl. Melati No. 1',
        ])
        ->assertRedirect(route('business.edit'));

    $tenant = $business->tenant->fresh();

    expect($tenant->name)->toBe('Kopi Senja Baru')
        ->and($tenant->business_type->value)->toBe('cafe')
        ->and($tenant->timezone)->toBe('Asia/Jayapura')
        ->and($tenant->slug)->toBe('kopi-senja');
});

test('tenant settings are stored per tenant', function () {
    $ours = createBusiness('Kopi Senja');
    $theirs = createBusiness('Toko Sebelah');

    tenancy()->runAs($ours->tenant, fn () => $ours->tenant->putSetting('receipt.footer', 'Terima kasih!'));
    tenancy()->runAs($theirs->tenant, fn () => $theirs->tenant->putSetting('receipt.footer', 'Sampai jumpa'));

    tenancy()->runAs($ours->tenant, function () use ($ours) {
        expect($ours->tenant->setting('receipt.footer'))->toBe('Terima kasih!')
            ->and($ours->tenant->setting('missing', 'default'))->toBe('default');
    });
});
