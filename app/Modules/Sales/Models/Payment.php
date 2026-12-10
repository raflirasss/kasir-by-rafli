<?php

namespace App\Modules\Sales\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use LogicException;

/**
 * Money received for an order. Phase 2 only knows cash, confirmed by the
 * cashier who holds it. Non-cash methods (Phase 3) must be confirmed by the
 * payment provider; there is deliberately no way to mark them paid by hand.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $order_id
 * @property string $method
 * @property string $status paid | refunded
 * @property int $amount
 * @property int|null $tendered
 * @property int $change_amount
 * @property string $confirmed_via
 * @property string $received_by_user_id
 * @property CarbonImmutable|null $paid_at
 * @property CarbonImmutable|null $refunded_at
 */
class Payment extends Model
{
    use BelongsToTenant, HasUuids;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'tendered' => 'integer',
            'change_amount' => 'integer',
            'paid_at' => 'immutable_datetime',
            'refunded_at' => 'immutable_datetime',
        ];
    }

    protected static function booted(): void
    {
        static::deleting(fn () => throw new LogicException('Payments are never deleted.'));
    }
}
