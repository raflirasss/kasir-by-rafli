<?php

use App\Models\User;

test('guests are redirected to the login page', function () {
    $this->get(route('dashboard'))->assertRedirect(route('login'));
});

test('a user without a business is sent to onboarding', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('dashboard'))
        ->assertRedirect(route('onboarding.create'));
});

test('a member can open the dashboard of their business', function () {
    $business = createBusiness();

    actingInBusiness($business->owner, $business)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('dashboard')
            ->where('business.name', 'Kopi Senja')
            ->where('stats.branches', 1)
            ->where('stats.members', 1)
            ->where('tenancy.tenant.id', $business->tenant->id)
            ->where('tenancy.currentBranch.code', 'PUSAT')
            ->where('tenancy.membership.is_owner', true));
});

test('dashboard hides figures the member may not see', function () {
    $business = createBusiness();
    $cashier = $business->addMember('cashier');

    actingInBusiness($cashier, $business)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('stats.members', null)
            ->where('stats.roles', null)
            ->where('recentActivity', null)
            ->where('auth.permissions', ['pos.use', 'order.view', 'kitchen.use']));
});
