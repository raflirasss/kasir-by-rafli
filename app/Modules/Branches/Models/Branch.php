<?php

namespace App\Modules\Branches\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use App\Modules\Tenancy\Models\TenantUser;
use Database\Factories\BranchFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property string $id
 * @property string $tenant_id
 * @property string $name
 * @property string $code
 * @property string|null $phone
 * @property string|null $address
 * @property string|null $city
 * @property string|null $timezone
 * @property bool $is_main
 * @property bool $is_active
 * @property int $service_charge_bp Service charge in basis points (0 = none).
 */
#[Fillable(['name', 'code', 'phone', 'address', 'city', 'timezone', 'service_charge_bp'])]
class Branch extends Model
{
    /** @use HasFactory<BranchFactory> */
    use BelongsToTenant, HasFactory, HasUuids, SoftDeletes;

    protected $attributes = [
        'is_main' => false,
        'is_active' => true,
        'service_charge_bp' => 0,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_main' => 'boolean',
            'is_active' => 'boolean',
            'service_charge_bp' => 'integer',
        ];
    }

    /**
     * Members explicitly assigned to this branch (members with all_branches
     * are not listed here).
     *
     * @return BelongsToMany<TenantUser, $this>
     */
    public function members(): BelongsToMany
    {
        return $this->belongsToMany(TenantUser::class, 'branch_tenant_user', 'branch_id', 'tenant_user_id');
    }

    protected static function newFactory(): BranchFactory
    {
        return BranchFactory::new();
    }
}
