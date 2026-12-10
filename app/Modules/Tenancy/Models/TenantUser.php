<?php

namespace App\Modules\Tenancy\Models;

use App\Models\User;
use App\Modules\Access\Models\Role;
use App\Modules\Branches\Models\Branch;
use App\Modules\Tenancy\Concerns\BelongsToTenant;
use App\Modules\Tenancy\Enums\MembershipStatus;
use Carbon\CarbonImmutable;
use Database\Factories\TenantUserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * A user's seat in a tenant (the "membership"). Roles and branch access hang
 * off this record, never off the user.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $user_id
 * @property bool $is_owner
 * @property bool $all_branches
 * @property MembershipStatus $status
 * @property CarbonImmutable $joined_at
 * @property-read User $user
 * @property-read Tenant $tenant
 */
#[Fillable(['user_id', 'is_owner', 'all_branches', 'status', 'joined_at'])]
class TenantUser extends Model
{
    /** @use HasFactory<TenantUserFactory> */
    use BelongsToTenant, HasFactory, HasUuids;

    protected $table = 'tenant_users';

    protected $attributes = [
        'is_owner' => false,
        'all_branches' => false,
        'status' => 'active',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_owner' => 'boolean',
            'all_branches' => 'boolean',
            'status' => MembershipStatus::class,
            'joined_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsToMany<Role, $this>
     */
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'tenant_user_roles', 'tenant_user_id', 'role_id');
    }

    /**
     * @return BelongsToMany<Branch, $this>
     */
    public function branches(): BelongsToMany
    {
        return $this->belongsToMany(Branch::class, 'branch_tenant_user', 'tenant_user_id', 'branch_id');
    }

    /**
     * The pivot rows carry tenant_id so the database can enforce, through
     * composite foreign keys, that both sides belong to the same tenant.
     *
     * @param  list<string>  $roleIds
     */
    public function syncRoles(array $roleIds): void
    {
        $this->roles()->sync($this->withTenantPivot($roleIds));
    }

    /**
     * @param  list<string>  $branchIds
     */
    public function syncBranches(array $branchIds): void
    {
        $this->branches()->sync($this->withTenantPivot($branchIds));
    }

    public function isActive(): bool
    {
        return $this->status === MembershipStatus::Active;
    }

    /**
     * @param  list<string>  $ids
     * @return array<string, array{tenant_id: string}>
     */
    private function withTenantPivot(array $ids): array
    {
        return collect($ids)
            ->unique()
            ->mapWithKeys(fn (string $id): array => [$id => ['tenant_id' => $this->tenant_id]])
            ->all();
    }

    protected static function newFactory(): TenantUserFactory
    {
        return TenantUserFactory::new();
    }
}
