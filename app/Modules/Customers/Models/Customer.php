<?php

namespace App\Modules\Customers\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use LogicException;

/**
 * A customer of the business, kept with their agreement for the points
 * programme. Erased on request by anonymising (never deleted): sales stay,
 * the person cannot be found any more.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string|null $name
 * @property string|null $phone 62… digits only
 * @property string|null $email
 * @property int $points_balance Only changed through Loyalty.
 * @property CarbonImmutable|null $consented_at
 * @property bool $marketing_consent
 * @property string|null $created_by_user_id
 * @property CarbonImmutable|null $anonymized_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
class Customer extends Model
{
    use BelongsToTenant, HasUuids;

    protected $attributes = [
        'points_balance' => 0,
        'marketing_consent' => false,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'points_balance' => 'integer',
            'marketing_consent' => 'boolean',
            'consented_at' => 'immutable_datetime',
            'anonymized_at' => 'immutable_datetime',
        ];
    }

    public function isAnonymized(): bool
    {
        return $this->anonymized_at !== null;
    }

    /** "0812****6789": enough for a cashier to confirm, not to copy. */
    public function maskedPhone(): ?string
    {
        if ($this->phone === null) {
            return null;
        }

        $local = '0'.substr($this->phone, 2);

        return substr($local, 0, 4).str_repeat('*', max(0, strlen($local) - 8)).substr($local, -4);
    }

    public function localPhone(): ?string
    {
        return $this->phone === null ? null : '0'.substr($this->phone, 2);
    }

    /**
     * @param  Builder<Customer>  $query
     * @return Builder<Customer>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->whereNull('anonymized_at');
    }

    /**
     * @return HasMany<LoyaltyEntry, $this>
     */
    public function entries(): HasMany
    {
        return $this->hasMany(LoyaltyEntry::class);
    }

    protected static function booted(): void
    {
        static::deleting(fn () => throw new LogicException('Customers are never deleted; anonymise them instead.'));
    }
}
