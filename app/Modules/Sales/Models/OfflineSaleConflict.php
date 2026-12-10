<?php

namespace App\Modules\Sales\Models;

use App\Models\User;
use App\Modules\Branches\Models\Branch;
use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * An offline sale the server could not apply as it was. Kept for a manager
 * to accept or reject; never deleted.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $branch_id
 * @property string $cash_session_id
 * @property string $cashier_user_id
 * @property string|null $device_id
 * @property string $client_uuid
 * @property array<string, mixed> $payload
 * @property string $reason price_changed | unavailable | discount | shift_closed | invalid
 * @property string $message
 * @property int $device_total
 * @property int|null $server_total
 * @property CarbonImmutable $sold_at
 * @property string $status pending | accepted | rejected
 * @property string|null $resolved_by_user_id
 * @property CarbonImmutable|null $resolved_at
 * @property string|null $resolution_note
 * @property string|null $order_id
 * @property CarbonImmutable $created_at
 * @property-read Branch $branch
 * @property-read User $cashier
 * @property-read User|null $resolvedBy
 * @property-read CashSession $cashSession
 * @property-read Order|null $order
 */
class OfflineSaleConflict extends Model
{
    use BelongsToTenant, HasUuids;

    public const PENDING = 'pending';

    public const ACCEPTED = 'accepted';

    public const REJECTED = 'rejected';

    /** Reasons a manager may accept: the sale itself is still possible. */
    public const ACCEPTABLE = ['price_changed', 'discount'];

    public const REASONS = [
        'price_changed' => 'Harga berubah',
        'unavailable' => 'Produk tidak dijual lagi',
        'discount' => 'Diskon tidak berlaku',
        'shift_closed' => 'Shift sudah ditutup',
        'invalid' => 'Data tidak valid',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'device_total' => 'integer',
            'server_total' => 'integer',
            'sold_at' => 'immutable_datetime',
            'resolved_at' => 'immutable_datetime',
            'created_at' => 'immutable_datetime',
        ];
    }

    public function isAcceptable(): bool
    {
        return $this->status === self::PENDING && in_array($this->reason, self::ACCEPTABLE, true);
    }

    /**
     * @return BelongsTo<Branch, $this>
     */
    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class)->withTrashed();
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function cashier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cashier_user_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function resolvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resolved_by_user_id');
    }

    /**
     * @return BelongsTo<CashSession, $this>
     */
    public function cashSession(): BelongsTo
    {
        return $this->belongsTo(CashSession::class);
    }

    /**
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
