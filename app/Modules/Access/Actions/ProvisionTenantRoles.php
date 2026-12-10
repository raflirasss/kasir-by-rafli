<?php

namespace App\Modules\Access\Actions;

use App\Modules\Access\Models\Role;
use App\Modules\Access\Support\PermissionCatalog;
use App\Modules\Tenancy\Models\Tenant;

/**
 * Creates the starting roles of a new tenant. Must run inside that tenant's
 * context. Returns the roles keyed by slug.
 */
final class ProvisionTenantRoles
{
    /**
     * @return array<string, Role>
     */
    public function handle(Tenant $tenant): array
    {
        $roles = [];

        foreach (PermissionCatalog::ROLE_TEMPLATES as $slug => $template) {
            $role = new Role([
                'name' => $template['name'],
                'slug' => $slug,
                'description' => $template['description'],
            ]);
            $role->tenant_id = $tenant->id;
            $role->is_system = true;
            $role->grants_all = $template['grants_all'];
            $role->save();

            $role->syncPermissionKeys(
                $template['permissions'] === '*' ? PermissionCatalog::keys() : $template['permissions'],
            );

            $roles[$slug] = $role;
        }

        return $roles;
    }
}
