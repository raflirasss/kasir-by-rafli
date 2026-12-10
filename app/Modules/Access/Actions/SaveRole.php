<?php

namespace App\Modules\Access\Actions;

use App\Modules\Access\Models\Role;
use App\Modules\Access\Support\Authorizer;
use App\Modules\Access\Support\PermissionCatalog;
use App\Modules\Audit\Support\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Creates or updates a custom role.
 */
final class SaveRole
{
    public function __construct(
        private readonly Authorizer $authorizer,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array{name: string, description?: string|null, permissions?: list<string>}  $data
     */
    public function handle(array $data, ?Role $role = null): Role
    {
        $creating = $role === null;
        $role ??= new Role;

        if ($role->grants_all) {
            throw ValidationException::withMessages(['name' => 'Peran pemilik tidak dapat diubah.']);
        }

        $requested = array_values(array_unique($data['permissions'] ?? []));
        $current = $creating ? [] : $role->permissionKeys();

        $this->guardAgainstEscalation($current, $requested);

        return DB::transaction(function () use ($role, $data, $requested, $current, $creating): Role {
            $role->name = $data['name'];
            $role->description = $data['description'] ?? null;

            if ($creating) {
                $role->slug = $this->uniqueSlug($data['name']);
            }

            $role->save();
            $role->syncPermissionKeys($requested);

            $this->audit->record($creating ? 'role.created' : 'role.updated', $role, [
                'name' => $role->name,
                'added' => array_values(array_diff($requested, $current)),
                'removed' => array_values(array_diff($current, $requested)),
            ]);

            return $role;
        });
    }

    /**
     * Someone who can edit roles must not be able to grant (or revoke)
     * permissions they do not hold themselves.
     *
     * @param  list<string>  $current
     * @param  list<string>  $requested
     */
    private function guardAgainstEscalation(array $current, array $requested): void
    {
        if ($this->authorizer->isOwner()) {
            return;
        }

        $changed = [...array_diff($requested, $current), ...array_diff($current, $requested)];

        if (! $this->authorizer->allowsAll($changed)) {
            throw ValidationException::withMessages([
                'permissions' => 'Anda hanya dapat mengatur izin yang Anda miliki sendiri.',
            ]);
        }
    }

    private function uniqueSlug(string $name): string
    {
        $base = PermissionCatalog::slug($name);
        $slug = $base;
        $suffix = 2;

        while (Role::query()->where('slug', $slug)->exists()) {
            $slug = $base.'-'.$suffix++;
        }

        return $slug;
    }
}
