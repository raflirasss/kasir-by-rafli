<?php

namespace App\Modules\Tenancy\Models;

use App\Modules\Tenancy\Enums\BusinessType;
use App\Modules\Tenancy\Enums\TenantStatus;
use Carbon\CarbonImmutable;
use Database\Factories\TenantFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * A business account. Not tenant-scoped itself: it is only ever loaded through
 * a membership or inside a system context, and RLS restricts it to the current
 * tenant.
 *
 * @property string $id
 * @property string $name
 * @property string $slug
 * @property BusinessType $business_type
 * @property TenantStatus $status
 * @property string $timezone
 * @property string $currency
 * @property string $locale
 * @property string $country
 * @property string|null $phone
 * @property string|null $email
 * @property string|null $address
 * @property string|null $city
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property CarbonImmutable|null $deleted_at
 * @property bool $loyalty_enabled
 * @property int $loyalty_spend_per_point Rupiah spent (excluding tax) for one point.
 * @property int $loyalty_point_value Rupiah one point pays.
 */
#[Fillable(['name', 'slug', 'business_type', 'timezone', 'currency', 'locale', 'country', 'phone', 'email', 'address', 'city'])]
class Tenant extends Model
{
    /** @use HasFactory<TenantFactory> */
    use HasFactory, HasUuids, SoftDeletes;

    protected $attributes = [
        'status' => 'active',
        'timezone' => 'Asia/Jakarta',
        'currency' => 'IDR',
        'locale' => 'id',
        'country' => 'ID',
        'loyalty_enabled' => false,
        'loyalty_spend_per_point' => 10_000,
        'loyalty_point_value' => 100,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'business_type' => BusinessType::class,
            'status' => TenantStatus::class,
            'loyalty_enabled' => 'boolean',
            'loyalty_spend_per_point' => 'integer',
            'loyalty_point_value' => 'integer',
        ];
    }

    /**
     * @return HasMany<TenantUser, $this>
     */
    public function memberships(): HasMany
    {
        return $this->hasMany(TenantUser::class);
    }

    /**
     * @return HasMany<TenantSetting, $this>
     */
    public function settings(): HasMany
    {
        return $this->hasMany(TenantSetting::class);
    }

    public function isActive(): bool
    {
        return $this->status === TenantStatus::Active;
    }

    public function setting(string $key, mixed $default = null): mixed
    {
        $setting = $this->settings()->where('key', $key)->first();

        return $setting === null ? $default : $setting->value;
    }

    public function putSetting(string $key, mixed $value): void
    {
        $setting = $this->settings()->where('key', $key)->first() ?? new TenantSetting(['key' => $key]);
        $setting->tenant_id = $this->id;
        $setting->value = $value;
        $setting->save();
    }

    protected static function newFactory(): TenantFactory
    {
        return TenantFactory::new();
    }
}
