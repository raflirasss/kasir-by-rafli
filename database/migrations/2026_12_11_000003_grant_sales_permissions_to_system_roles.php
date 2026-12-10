<?php

use App\Modules\Access\Models\Permission;
use App\Modules\Access\Support\PermissionCatalog;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Businesses created before Phase 2 have built-in roles without the new
 * catalog and sales permissions. Grant them according to the role templates,
 * only to built-in roles that still carry the template's slug. Custom roles
 * are left alone: the owner decides what they may do.
 *
 * Runs as a console process, i.e. in the system tenant context.
 */
return new class extends Migration
{
    private const NEW_KEYS = ['catalog.view', 'catalog.manage', 'pos.use', 'order.view', 'order.void', 'shift.view'];

    public function up(): void
    {
        PermissionCatalog::sync();

        $permissionIds = Permission::query()->whereIn('key', self::NEW_KEYS)->pluck('id', 'key');

        foreach (PermissionCatalog::ROLE_TEMPLATES as $slug => $template) {
            $keys = $template['permissions'] === '*'
                ? self::NEW_KEYS
                : array_values(array_intersect($template['permissions'], self::NEW_KEYS));

            foreach ($keys as $key) {
                DB::statement(<<<'SQL'
                    INSERT INTO role_permissions (tenant_id, role_id, permission_id)
                    SELECT r.tenant_id, r.id, ?
                    FROM roles r
                    WHERE r.slug = ? AND r.is_system
                    ON CONFLICT DO NOTHING
                SQL, [$permissionIds[$key], $slug]);
            }
        }
    }

    public function down(): void
    {
        // Permissions are removed with the catalog keys by PermissionCatalog::sync().
    }
};
