<?php

namespace App\Modules\Access\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

/**
 * Global catalog row. Not tenant-owned.
 *
 * @property string $id
 * @property string $key
 * @property string $group
 * @property int $sort_order
 */
#[Fillable(['key', 'group', 'sort_order'])]
class Permission extends Model
{
    use HasUuids;
}
