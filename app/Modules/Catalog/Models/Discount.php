<?php

namespace App\Modules\Catalog\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * A predefined order discount, e.g. "Promo Pagi 10%" (percent, 07.00–10.00)
 * or "Potongan 5.000" (fixed, minimum spend 50.000).
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $name
 * @property string $type percent | fixed
 * @property int $value Basis points for percent, rupiah for fixed.
 * @property int $min_subtotal
 * @property bool $is_active
 * @property CarbonImmutable|null $starts_at
 * @property CarbonImmutable|null $ends_at
 */
#[Fillable(['name', 'type', 'value', 'min_subtotal', 'is_active', 'starts_at', 'ends_at'])]
class Discount extends Model
{
    use BelongsToTenant, HasUuids, SoftDeletes;

    public const PERCENT = 'percent';

    public const FIXED = 'fixed';

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'value' => 'integer',
            'min_subtotal' => 'integer',
            'is_active' => 'boolean',
            'starts_at' => 'immutable_datetime',
            'ends_at' => 'immutable_datetime',
        ];
    }

    public function isAvailableAt(CarbonInterface $at): bool
    {
        return $this->is_active
            && ($this->starts_at === null || $at->greaterThanOrEqualTo($this->starts_at))
            && ($this->ends_at === null || $at->lessThan($this->ends_at));
    }

    /**
     * Discount amount for a subtotal (whole rupiah, never above it).
     */
    public function amountFor(int $subtotal): int
    {
        if ($subtotal < $this->min_subtotal) {
            return 0;
        }

        $amount = $this->type === self::PERCENT
            ? intdiv($subtotal * $this->value + 5_000, 10_000)
            : $this->value;

        return min($amount, $subtotal);
    }

    public function label(): string
    {
        return $this->type === self::PERCENT
            ? $this->name.' '.rtrim(rtrim(number_format($this->value / 100, 2, ',', ''), '0'), ',').'%'
            : $this->name.' Rp '.number_format($this->value, 0, ',', '.');
    }
}
