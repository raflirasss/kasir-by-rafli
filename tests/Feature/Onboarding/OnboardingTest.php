<?php

use App\Models\User;
use App\Modules\Access\Models\Role;
use App\Modules\Audit\Models\AuditLog;
use App\Modules\Branches\Models\Branch;
use App\Modules\Tenancy\Models\Tenant;
use App\Modules\Tenancy\Models\TenantUser;

test('guests cannot open onboarding', function () {
    $this->get(route('onboarding.create'))->assertRedirect(route('login'));
});

test('an unverified user must verify their email first', function () {
    $this->actingAs(User::factory()->unverified()->create())
        ->get(route('onboarding.create'))
        ->assertRedirect(route('verification.notice'));
});

test('the onboarding form is shown to a new user', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('onboarding.create'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('onboarding/create')
            ->where('hasBusiness', false)
            ->has('businessTypes', 11));
});

test('registering a business creates the tenant, owner, roles and main branch', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post(route('onboarding.store'), [
            'name' => 'Warung Bu Sari',
            'business_type' => 'food_stall',
            'timezone' => 'Asia/Makassar',
            'phone' => '0812-0000-0000',
            'city' => 'Makassar',
            'branch_name' => 'Pasar Sentral',
        ])
        ->assertRedirect(route('dashboard'))
        ->assertSessionHas('current_tenant_id');

    $tenant = Tenant::query()->where('name', 'Warung Bu Sari')->sole();

    expect($tenant->slug)->toBe('warung-bu-sari')
        ->and($tenant->timezone)->toBe('Asia/Makassar')
        ->and($tenant->currency)->toBe('IDR')
        ->and($user->fresh()->current_tenant_id)->toBe($tenant->id);

    tenancy()->runAs($tenant, function () use ($tenant, $user) {
        $membership = TenantUser::query()->sole();
        $branch = Branch::query()->sole();

        expect($membership->user_id)->toBe($user->id)
            ->and($membership->is_owner)->toBeTrue()
            ->and($membership->all_branches)->toBeTrue()
            ->and($membership->roles->pluck('slug')->all())->toBe(['owner'])
            ->and($branch->name)->toBe('Pasar Sentral')
            ->and($branch->is_main)->toBeTrue()
            ->and(Role::query()->orderBy('slug')->pluck('slug')->all())->toBe(['admin', 'cashier', 'manager', 'owner'])
            ->and(Role::query()->where('slug', 'owner')->sole()->grants_all)->toBeTrue()
            ->and(AuditLog::query()->pluck('event')->sort()->values()->all())->toBe(['branch.created', 'tenant.created'])
            ->and(AuditLog::query()->where('event', 'tenant.created')->sole()->tenant_id)->toBe($tenant->id);
    });

    $this->get(route('dashboard'))->assertOk();
});

test('two businesses with the same name get different slugs', function () {
    $first = createBusiness('Kopi Senja');
    $second = createBusiness('Kopi Senja');

    expect($first->tenant->slug)->toBe('kopi-senja')
        ->and($second->tenant->slug)->not->toBe('kopi-senja')
        ->and($second->tenant->slug)->toStartWith('kopi-senja-');
});

test('business registration is validated', function () {
    $this->actingAs(User::factory()->create())
        ->post(route('onboarding.store'), [
            'name' => '',
            'business_type' => 'spaceship',
            'timezone' => 'Mars/Olympus',
        ])
        ->assertSessionHasErrors(['name', 'business_type', 'timezone']);

    expect(Tenant::query()->count())->toBe(0);
});

test('a failed registration leaves nothing behind', function () {
    $user = User::factory()->create();

    // Force the last step (main branch) to fail after the tenant was inserted.
    Branch::creating(fn () => throw new RuntimeException('disk full'));

    try {
        $this->actingAs($user)->withoutExceptionHandling()->post(route('onboarding.store'), [
            'name' => 'Setengah Jadi',
            'business_type' => 'retail',
            'timezone' => 'Asia/Jakarta',
        ]);
    } catch (RuntimeException) {
        // expected
    }

    expect(Tenant::query()->count())->toBe(0)
        ->and(TenantUser::query()->count())->toBe(0)
        ->and(Role::query()->count())->toBe(0);
});
