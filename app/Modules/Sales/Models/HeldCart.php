<?php

namespace App\Modules\Sales\Models;

use App\Models\User;
use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A cart put aside at the till. Holds choices only (variant, quantity,
 * note), never prices.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $branch_id
 * @property string|null $label
 * @property list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids?: list<string>}> $items
 * @property string $held_by_user_id
 * @property CarbonImmutable $created_at
 * @property-read User $heldBy
 */
class HeldCart extends Model
{
    use BelongsToTenant, HasUuids;

    /** Per branch, to keep the list usable and the table bounded. */
    public const MAX_PER_BRANCH = 30;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'items' => 'array',
            'created_at' => 'immutable_datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function heldBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'held_by_user_id');
    }
}
