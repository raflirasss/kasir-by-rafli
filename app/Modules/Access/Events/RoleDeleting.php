<?php

namespace App\Modules\Access\Events;

use App\Modules\Access\Models\Role;

/**
 * Dispatched before a role is deleted. A listener may veto the deletion by
 * throwing a ValidationException.
 */
final class RoleDeleting
{
    public function __construct(public readonly Role $role) {}
}
