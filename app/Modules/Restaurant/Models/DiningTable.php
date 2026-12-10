<?php

namespace App\Modules\Restaurant\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * A table in a branch. Archived, not deleted, so past orders keep it.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $branch_id
 * @property string $name
 * @property string|null $area
 * @property int $seats
 * @property bool $is_active
 * @property int $sort_order
 * @property string|null $qr_token_hash
 * @property string|null $qr_token_encrypted
 * @property CarbonImmutable|null $qr_rotated_at
 * @property CarbonImmutable|null $deleted_at
 */
class DiningTable extends Model
{
    use BelongsToTenant, HasUuids, SoftDeletes;

    protected $hidden = ['qr_token_hash', 'qr_token_encrypted'];

    protected $attributes = [
        'seats' => 2,
        'is_active' => true,
        'sort_order' => 0,
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'seats' => 'integer',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
            'deleted_at' => 'immutable_datetime',
            'qr_rotated_at' => 'immutable_datetime',
        ];
    }
}
