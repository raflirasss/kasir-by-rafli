<?php

namespace App\Modules\Customers\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use LogicException;

/**
 * One movement of a customer's points. Append-only (database rules).
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $customer_id
 * @property string|null $order_id
 * @property string $type earn | redeem | earn_reversed | redeem_returned | adjust
 * @property int $points signed
 * @property int $balance_after
 * @property string|null $note
 * @property string|null $user_id
 * @property CarbonImmutable $created_at
 */
class LoyaltyEntry extends Model
{
    use BelongsToTenant, HasUuids;

    public const UPDATED_AT = null;

    public const TYPES = [
        'earn' => 'Poin didapat',
        'redeem' => 'Poin dipakai',
        'earn_reversed' => 'Poin ditarik (transaksi dibatalkan/refund)',
        'redeem_returned' => 'Poin dikembalikan (transaksi dibatalkan/refund)',
        'adjust' => 'Penyesuaian',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'points' => 'integer',
            'balance_after' => 'integer',
            'created_at' => 'immutable_datetime',
        ];
    }

    protected static function booted(): void
    {
        static::updating(fn () => throw new LogicException('Loyalty entries cannot be changed.'));
        static::deleting(fn () => throw new LogicException('Loyalty entries cannot be deleted.'));
    }
}
