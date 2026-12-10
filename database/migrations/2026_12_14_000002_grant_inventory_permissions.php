<?php

use App\Modules\Access\Models\Permission;
use App\Modules\Access\Support\PermissionCatalog;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * `inventory.view` and `inventory.manage` for existing businesses' built-in roles
 * that have them in their template (admin, manager). Custom roles are left alone.
 */
return new class extends Migration
{
    public function up(): void
    {
        PermissionCatalog::sync();

        foreach (['inventory.view', 'inventory.manage'] as $key) {
            $permissionId = Permission::query()->where('key', $key)->value('id');

            foreach (PermissionCatalog::ROLE_TEMPLATES as $slug => $template) {
                if ($template['permissions'] !== '*' && ! in_array($key, $template['permissions'], true)) {
                    continue;
                }

                DB::statement(<<<'SQL'
                INSERT INTO role_permissions (tenant_id, role_id, permission_id)
                SELECT r.tenant_id, r.id, ?
                FROM roles r
                WHERE r.slug = ? AND r.is_system
                ON CONFLICT DO NOTHING
            SQL, [$permissionId, $slug]);
            }
        }
    }

    public function down(): void
    {
        // Removed with the catalog key by PermissionCatalog::sync().
    }
};
