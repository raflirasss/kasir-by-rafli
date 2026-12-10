<?php

namespace App\Modules\Sales\Models;

use App\Models\User;
use App\Modules\Branches\Models\Branch;
use App\Modules\Customers\Models\Customer;
use App\Modules\Restaurant\Models\KitchenTicket;
use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use LogicException;

/**
 * A sale. Order status (completed / voided) and payment status (unpaid /
 * paid / refunded) are separate: a later phase adds orders that are open but
 * paid, or completed but not yet paid.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $branch_id
 * @property string|null $cash_session_id
 * @property string $number
 * @property CarbonImmutable $business_date
 * @property string $channel
 * @property string $status
 * @property string $payment_status
 * @property int $subtotal
 * @property int $tax_total
 * @property int $discount_total
 * @property int $service_charge_total
 * @property int $service_charge_bp
 * @property string|null $discount_id
 * @property string|null $discount_name
 * @property string|null $discount_type
 * @property int|null $discount_value
 * @property int $grand_total
 * @property int $paid_total
 * @property int $change_amount
 * @property int $items_count
 * @property string $client_uuid
 * @property string|null $cashier_user_id Who took the payment; empty while open.
 * @property string|null $placed_by_user_id Who rang it up; empty for QR orders.
 * @property CarbonImmutable|null $confirmed_at
 * @property string|null $confirmed_by_user_id
 * @property string|null $public_ref
 * @property CarbonImmutable|null $completed_at
 * @property string|null $voided_by_user_id
 * @property CarbonImmutable|null $voided_at
 * @property string|null $void_reason
 * @property CarbonImmutable $created_at
 * @property string|null $device_id
 * @property CarbonImmutable|null $offline_sold_at
 * @property CarbonImmutable|null $synced_at
 * @property int $adjustment_total
 * @property string $service_type takeaway | dine_in
 * @property string|null $dining_table_id
 * @property string|null $table_name
 * @property int|null $queue_number
 * @property string|null $customer_name
 * @property string|null $customer_id Registered customer (loyalty), if any
 * @property int $points_earned
 * @property int $points_redeemed
 * @property-read Customer|null $customer
 * @property-read Refund|null $refund
 * @property-read Branch $branch
 * @property-read User|null $cashier
 * @property-read User|null $placedBy
 * @property-read User|null $voidedBy
 * @property-read CashSession|null $cashSession
 * @property-read Collection<int, OrderItem> $items
 * @property-read Collection<int, Payment> $payments
 */
class Order extends Model
{
    use BelongsToTenant, HasUuids;

    /** Database defaults, so a new order in memory has them too. */
    protected $attributes = [
        'points_earned' => 0,
        'points_redeemed' => 0,
    ];

    public const STATUS_OPEN = 'open';

    public const STATUS_COMPLETED = 'completed';

    public const STATUS_VOIDED = 'voided';

    public const PAYMENT_UNPAID = 'unpaid';

    public const PAYMENT_PAID = 'paid';

    public const PAYMENT_REFUNDED = 'refunded';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'business_date' => 'immutable_date',
            'completed_at' => 'immutable_datetime',
            'voided_at' => 'immutable_datetime',
            'offline_sold_at' => 'immutable_datetime',
            'synced_at' => 'immutable_datetime',
            'confirmed_at' => 'immutable_datetime',
            'adjustment_total' => 'integer',
            'queue_number' => 'integer',
            'created_at' => 'immutable_datetime',
            'subtotal' => 'integer',
            'tax_total' => 'integer',
            'discount_total' => 'integer',
            'service_charge_total' => 'integer',
            'service_charge_bp' => 'integer',
            'discount_value' => 'integer',
            'grand_total' => 'integer',
            'paid_total' => 'integer',
            'change_amount' => 'integer',
            'items_count' => 'integer',
        ];
    }

    public function isOpen(): bool
    {
        return $this->status === self::STATUS_OPEN;
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function placedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'placed_by_user_id');
    }

    protected static function booted(): void
    {
        static::deleting(fn () => throw new LogicException('Orders are never deleted; void them instead.'));
    }

    /**
     * @return HasOne<Refund, $this>
     */
    public function refund(): HasOne
    {
        return $this->hasOne(Refund::class);
    }

    public function isVoided(): bool
    {
        return $this->status === self::STATUS_VOIDED;
    }

    /**
     * @return BelongsTo<Branch, $this>
     */
    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class)->withTrashed();
    }

    /**
     * @return BelongsTo<Customer, $this>
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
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
    public function voidedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'voided_by_user_id');
    }

    /**
     * @return BelongsTo<CashSession, $this>
     */
    public function cashSession(): BelongsTo
    {
        return $this->belongsTo(CashSession::class);
    }

    /**
     * @return HasMany<OrderItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class)->orderBy('position');
    }

    /**
     * @return HasOne<KitchenTicket, $this>
     */
    public function kitchenTicket(): HasOne
    {
        return $this->hasOne(KitchenTicket::class);
    }

    /**
     * @return HasMany<Payment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }
}
