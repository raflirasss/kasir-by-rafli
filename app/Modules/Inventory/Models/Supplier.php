<?php

namespace App\Modules\Inventory\Models;

use App\Modules\Tenancy\Concerns\BelongsToTenant;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Who goods are bought from. Archived, never deleted, so old orders keep it.
 *
 * @property string $id
 * @property string $tenant_id
 * @property string $name
 * @property string|null $contact_name
 * @property string|null $phone
 * @property string|null $email
 * @property string|null $address
 * @property string|null $note
 * @property CarbonImmutable|null $deleted_at
 */
class Supplier extends Model
{
    use BelongsToTenant, HasUuids, SoftDeletes;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['deleted_at' => 'immutable_datetime'];
    }
}
