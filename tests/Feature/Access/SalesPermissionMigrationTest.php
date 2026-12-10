<?php

use App\Modules\Access\Models\Role;

/**
 * Businesses registered before Phase 2 get the new permissions on their
 * built-in roles; custom roles are left alone.
 */
test('the upgrade migration grants catalog and sales permissions to built-in roles only', function () {
    $business = createBusiness();
    $custom = $business->addRole('Pengawas', ['audit.view']);

    // Simulate a pre-Phase 2 business.
    foreach (['admin', 'manager', 'cashier'] as $slug) {
        $role = $business->role($slug);
        tenancy()->runAs($business->tenant, fn () => $role->syncPermissionKeys(
            $role->permissions()->pluck('key')->reject(fn (string $key) => str_starts_with($key, 'catalog.') || in_array($key, ['pos.use', 'order.view', 'order.void', 'shift.view'], true))->values()->all(),
        ));
    }

    $migration = require database_path('migrations/2026_12_11_000003_grant_sales_permissions_to_system_roles.php');
    $migration->up();
    $migration->up(); // idempotent

    $keys = fn (Role $role): array => tenancy()->runAs($business->tenant, fn () => $role->permissions()->pluck('key')->sort()->values()->all());

    // kitchen.use was added to the cashier template later (Phase 6).
    expect($keys($business->role('cashier')))->toBe(['kitchen.use', 'order.view', 'pos.use'])
        ->and($keys($business->role('manager')))->toContain('catalog.manage', 'order.void', 'shift.view')
        ->and($keys($business->role('admin')))->toContain('catalog.manage', 'pos.use', 'order.void', 'shift.view')
        ->and($keys($custom))->toBe(['audit.view']);
});
