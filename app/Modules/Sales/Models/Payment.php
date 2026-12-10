<?php

namespace App\Modules\Sales\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use LogicException;

/**
 * Money received for an order.
 *
 *  - cash: confirmed by the cashier who holds it (`confirmed_via = cashier`)
 *  - card: paid on a standalone EDC terminal; the cashier records the
 *    approval code from the slip (`confirmed_via = edc_slip`). No card
 *    number is stored.
 *
 * Online methods such as QRIS will only ever be marked paid by the payment
 * provider (verified webhook or status query), never by a button.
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
 * @property string|null $reference EDC approval code
 * @property int|null $points Points used, for a `points` payment
 * @property string $received_by_user_id
 * @property CarbonImmutable|null $paid_at
 * @property CarbonImmutable|null $refunded_at
 */
class Payment extends Model
{
    use BelongsToTenant, HasUuids;

    public const CASH = 'cash';

    public const CARD = 'card';

    /** Paid with the customer's loyalty points (see Customers\Support\Loyalty). */
    public const POINTS = 'points';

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
