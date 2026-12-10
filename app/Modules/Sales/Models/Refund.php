<?php

namespace App\Modules\Sales\Models;

use App\Models\User;
use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use LogicException;

/**
 * A full refund of a completed order whose shift was already closed.
 * Append-only.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $order_id
 * @property string $branch_id
 * @property string|null $cash_session_id
 * @property int $amount
 * @property int $cash_amount
 * @property int $card_amount
 * @property int $points_amount Rupiah paid with points, given back as points
 * @property string|null $card_reference
 * @property string $reason
 * @property string $refunded_by_user_id
 * @property bool $restocked
 * @property CarbonImmutable $created_at
 * @property-read User $refundedBy
 */
class Refund extends Model
{
    use BelongsToTenant, HasUuids;

    public const UPDATED_AT = null;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'cash_amount' => 'integer',
            'card_amount' => 'integer',
            'created_at' => 'immutable_datetime',
            'restocked' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::updating(fn () => throw new LogicException('Refunds are append-only.'));
        static::deleting(fn () => throw new LogicException('Refunds are append-only.'));
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function refundedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'refunded_by_user_id');
    }
}
