<?php

namespace App\Modules\Sales\Models;

use App\Models\User;
use App\Modules\Branches\Models\Branch;
use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A cashier's shift at one branch: the drawer's opening float, every cash
 * movement during the shift, and the count at closing.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $branch_id
 * @property string $opened_by_user_id
 * @property CarbonImmutable $opened_at
 * @property int $opening_amount
 * @property string|null $closed_by_user_id
 * @property CarbonImmutable|null $closed_at
 * @property int|null $expected_amount
 * @property int|null $counted_amount
 * @property int|null $card_settlement_amount
 * @property string|null $closing_note
 * @property-read Branch $branch
 * @property-read User $openedBy
 * @property-read User|null $closedBy
 */
class CashSession extends Model
{
    use BelongsToTenant, HasUuids;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'opened_at' => 'immutable_datetime',
            'closed_at' => 'immutable_datetime',
            'opening_amount' => 'integer',
            'expected_amount' => 'integer',
            'counted_amount' => 'integer',
            'card_settlement_amount' => 'integer',
        ];
    }

    public function isOpen(): bool
    {
        return $this->closed_at === null;
    }

    /**
     * Cash that should be in the drawer now: the float plus every movement.
     */
    public function expectedCash(): int
    {
        return $this->opening_amount + (int) CashMovement::query()
            ->where('cash_session_id', $this->id)
            ->sum('amount');
    }

    /**
     * @return array{sales: int, voids: int, cash_in: int, cash_out: int, orders: int}
     */
    public function summary(): array
    {
        $totals = CashMovement::query()
            ->where('cash_session_id', $this->id)
            ->selectRaw('type, sum(amount) as total, count(*) as count')
            ->groupBy('type')
            ->get()
            ->keyBy('type');

        $total = fn (string $type): int => (int) ($totals->get($type)?->getAttribute('total') ?? 0);

        $orderIds = Order::query()->where('cash_session_id', $this->id)->select('id');

        return [
            'sales' => $total('sale'),
            'voids' => $total('void'),
            'refunds' => $total('refund'),
            'cash_in' => $total('cash_in'),
            'cash_out' => $total('cash_out'),
            'orders' => Order::query()->where('cash_session_id', $this->id)->count(),
            // Card payments still standing (voided ones are refunded), to
            // compare with the EDC terminal's settlement.
            'card_sales' => (int) Payment::query()
                ->whereIn('order_id', $orderIds)
                ->where('method', Payment::CARD)
                ->where('status', 'paid')
                ->sum('amount'),
        ];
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
    public function openedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'opened_by_user_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function closedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'closed_by_user_id');
    }

    /**
     * @return HasMany<CashMovement, $this>
     */
    public function movements(): HasMany
    {
        return $this->hasMany(CashMovement::class);
    }
}
