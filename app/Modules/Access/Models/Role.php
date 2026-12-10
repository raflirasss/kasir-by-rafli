<?php

namespace App\Modules\Access\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use App\Modules\Tenancy\Models\TenantUser;
use Database\Factories\RoleFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * @property string $id
 * @property string $tenant_id
 * @property string $name
 * @property string $slug
 * @property string|null $description
 * @property bool $is_system
 * @property bool $grants_all
 * @property-read Collection<int, Permission> $permissions
 */
#[Fillable(['name', 'slug', 'description'])]
class Role extends Model
{
    /** @use HasFactory<RoleFactory> */
    use BelongsToTenant, HasFactory, HasUuids;

    protected $attributes = [
        'is_system' => false,
        'grants_all' => false,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_system' => 'boolean',
            'grants_all' => 'boolean',
        ];
    }

    /**
     * @return BelongsToMany<Permission, $this>
     */
    public function permissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'role_permissions');
    }

    /**
     * @return BelongsToMany<TenantUser, $this>
     */
    public function members(): BelongsToMany
    {
        return $this->belongsToMany(TenantUser::class, 'tenant_user_roles', 'role_id', 'tenant_user_id');
    }

    /**
     * @return list<string>
     */
    public function permissionKeys(): array
    {
        return array_values($this->permissions->pluck('key')->sort()->all());
    }

    /**
     * @param  list<string>  $keys
     */
    public function syncPermissionKeys(array $keys): void
    {
        $ids = Permission::query()->whereIn('key', $keys)->pluck('id');

        $this->permissions()->sync(
            $ids->mapWithKeys(fn (string $id): array => [$id => ['tenant_id' => $this->tenant_id]])->all(),
        );

        $this->unsetRelation('permissions');
    }

    protected static function newFactory(): RoleFactory
    {
        return RoleFactory::new();
    }
}
