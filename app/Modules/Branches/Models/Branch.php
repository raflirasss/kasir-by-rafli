<?php

namespace App\Modules\Branches\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use App\Modules\Tenancy\Models\TenantUser;
use Carbon\CarbonImmutable;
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
 * @property bool $kitchen_enabled Orders go to the kitchen display.
 * @property bool $queue_enabled Orders get a queue number.
 * @property string $queue_reset daily | shift
 * @property bool $qr_ordering_enabled Guests may order from table QR codes.
 * @property string|null $queue_display_hash
 * @property string|null $queue_display_encrypted
 * @property CarbonImmutable|null $queue_display_rotated_at
 */
#[Fillable(['name', 'code', 'phone', 'address', 'city', 'timezone', 'service_charge_bp'])]
class Branch extends Model
{
    /** @use HasFactory<BranchFactory> */
    use BelongsToTenant, HasFactory, HasUuids, SoftDeletes;

    protected $hidden = ['queue_display_hash', 'queue_display_encrypted'];

    protected $attributes = [
        'is_main' => false,
        'is_active' => true,
        'service_charge_bp' => 0,
        'kitchen_enabled' => false,
        'queue_enabled' => false,
        'queue_reset' => 'daily',
        'qr_ordering_enabled' => false,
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
            'kitchen_enabled' => 'boolean',
            'queue_enabled' => 'boolean',
            'qr_ordering_enabled' => 'boolean',
            'queue_display_rotated_at' => 'immutable_datetime',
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
