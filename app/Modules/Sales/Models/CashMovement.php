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
 * One entry in a shift's cash ledger. Append-only: corrections are new
 * entries (a void is a negative movement), never edits.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $cash_session_id
 * @property string $type sale | void | cash_in | cash_out
 * @property int $amount Signed: into the drawer is positive.
 * @property string|null $order_id
 * @property string|null $reason
 * @property string $user_id
 * @property CarbonImmutable $created_at
 * @property-read User $user
 * @property-read Order|null $order
 */
class CashMovement extends Model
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
            'created_at' => 'immutable_datetime',
        ];
    }

    protected static function booted(): void
    {
        static::updating(fn () => throw new LogicException('Cash movements are append-only.'));
        static::deleting(fn () => throw new LogicException('Cash movements are append-only.'));
    }

    /**
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
