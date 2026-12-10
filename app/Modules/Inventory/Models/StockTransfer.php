<?php

namespace App\Modules\Inventory\Models;

use App\Models\User;
use App\Modules\Branches\Models\Branch;
use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use LogicException;

/**
 * Stock sent from one branch to another. Out of the sender on sending, into
 * the receiver when it confirms arrival.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $number
 * @property string $from_branch_id
 * @property string $to_branch_id
 * @property string $status in_transit | received | cancelled
 * @property string|null $note
 * @property string $sent_by
 * @property CarbonImmutable $sent_at
 * @property string|null $received_by
 * @property CarbonImmutable|null $received_at
 * @property string|null $cancelled_by
 * @property CarbonImmutable|null $cancelled_at
 * @property string|null $cancel_reason
 * @property-read Branch $fromBranch
 * @property-read Branch $toBranch
 * @property-read User $sender
 * @property-read User|null $receiver
 * @property-read User|null $canceller
 * @property-read Collection<int, StockTransferLine> $lines
 */
class StockTransfer extends Model
{
    use BelongsToTenant, HasUuids;

    public const STATUSES = [
        'in_transit' => 'Dalam perjalanan',
        'received' => 'Diterima',
        'cancelled' => 'Dibatalkan',
    ];

    protected static function booted(): void
    {
        static::deleting(fn () => throw new LogicException('Transfers are cancelled, not deleted.'));
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'sent_at' => 'immutable_datetime',
            'received_at' => 'immutable_datetime',
            'cancelled_at' => 'immutable_datetime',
        ];
    }

    /**
     * @return BelongsTo<Branch, $this>
     */
    public function fromBranch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'from_branch_id')->withTrashed();
    }

    /**
     * @return BelongsTo<Branch, $this>
     */
    public function toBranch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'to_branch_id')->withTrashed();
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sent_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function receiver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'received_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function canceller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }

    /**
     * @return HasMany<StockTransferLine, $this>
     */
    public function lines(): HasMany
    {
        return $this->hasMany(StockTransferLine::class)->orderBy('item_name');
    }
}
