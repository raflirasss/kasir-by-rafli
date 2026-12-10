<?php

namespace App\Modules\Access\Support;

use App\Modules\Access\Models\Role;
use App\Modules\Tenancy\Models\TenantUser;
use App\Modules\Tenancy\Support\TenantContext;

/**
 * Answers "may the acting member do X in the current tenant?".
 *
 * Permissions are the union of the member's roles. Owners, and roles flagged
 * grants_all, hold every permission in the catalog.
 */
final class Authorizer
{
    private ?TenantUser $resolvedFor = null;

    /** @var list<string> */
    private array $resolved = [];

    public function __construct(private readonly TenantContext $context) {}

    /**
     * @return list<string>
     */
    public function permissions(): array
    {
        $membership = $this->context->membership();

        if ($membership === null || ! $membership->isActive()) {
            return [];
        }

        // Cached per membership instance; every request loads a fresh one.
        if ($this->resolvedFor === $membership) {
            return $this->resolved;
        }

        $this->resolvedFor = $membership;

        return $this->resolved = $this->resolve($membership);
    }

    public function allows(string $permission): bool
    {
        return in_array($permission, $this->permissions(), true);
    }

    /**
     * @param  iterable<string>  $permissions
     */
    public function allowsAll(iterable $permissions): bool
    {
        foreach ($permissions as $permission) {
            if (! $this->allows($permission)) {
                return false;
            }
        }

        return true;
    }

    public function isOwner(): bool
    {
        return $this->context->membership()?->is_owner === true;
    }

    /**
     * A member may only hand out roles they could not gain anything from:
     * never the owner role, and never a role holding a permission they lack.
     * Expects $role->permissions to be loadable.
     */
    public function canAssign(Role $role): bool
    {
        if ($role->grants_all) {
            return false;
        }

        return $this->isOwner() || $this->allowsAll($role->permissionKeys());
    }

    public function forget(): void
    {
        $this->resolvedFor = null;
        $this->resolved = [];
    }

    /**
     * @return list<string>
     */
    private function resolve(TenantUser $membership): array
    {
        if ($membership->is_owner) {
            return PermissionCatalog::keys();
        }

        $roles = $membership->roles()->with('permissions:id,key')->get();

        if ($roles->contains(fn (Role $role): bool => $role->grants_all)) {
            return PermissionCatalog::keys();
        }

        $held = $roles
            ->flatMap(fn (Role $role) => $role->permissions->pluck('key'))
            ->unique();

        // Keep catalog order and drop anything no longer in the catalog.
        return array_values(array_filter(
            PermissionCatalog::keys(),
            fn (string $key): bool => $held->contains($key),
        ));
    }
}
