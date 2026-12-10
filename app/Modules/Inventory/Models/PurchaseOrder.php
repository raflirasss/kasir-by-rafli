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
 * An order placed with a supplier for one branch. Stock moves only when
 * goods are received against it.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $number
 * @property string $branch_id
 * @property string $supplier_id
 * @property string $status ordered | partial | received | closed | cancelled
 * @property int $total
 * @property string|null $note
 * @property string $created_by
 * @property CarbonImmutable $ordered_at
 * @property CarbonImmutable|null $completed_at
 * @property CarbonImmutable|null $cancelled_at
 * @property string|null $cancel_reason
 * @property-read Supplier $supplier
 * @property-read Branch $branch
 * @property-read User $creator
 * @property-read Collection<int, PurchaseOrderLine> $lines
 * @property-read Collection<int, GoodsReceipt> $receipts
 */
class PurchaseOrder extends Model
{
    use BelongsToTenant, HasUuids;

    public const STATUSES = [
        'ordered' => 'Dipesan',
        'partial' => 'Diterima sebagian',
        'received' => 'Diterima',
        'closed' => 'Ditutup',
        'cancelled' => 'Dibatalkan',
    ];

    protected static function booted(): void
    {
        static::deleting(fn () => throw new LogicException('Purchase orders are cancelled, not deleted.'));
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'total' => 'integer',
            'ordered_at' => 'immutable_datetime',
            'completed_at' => 'immutable_datetime',
            'cancelled_at' => 'immutable_datetime',
        ];
    }

    public function isOpen(): bool
    {
        return in_array($this->status, ['ordered', 'partial'], true);
    }

    /**
     * @return BelongsTo<Supplier, $this>
     */
    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class)->withTrashed();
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
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return HasMany<PurchaseOrderLine, $this>
     */
    public function lines(): HasMany
    {
        return $this->hasMany(PurchaseOrderLine::class)->orderBy('item_name');
    }

    /**
     * @return HasMany<GoodsReceipt, $this>
     */
    public function receipts(): HasMany
    {
        return $this->hasMany(GoodsReceipt::class)->orderBy('created_at');
    }
}
