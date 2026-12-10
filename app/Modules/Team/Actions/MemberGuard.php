<?php

namespace App\Modules\Team\Actions;

use App\Modules\Tenancy\Models\TenantUser;
use Illuminate\Validation\ValidationException;

/**
 * Rules shared by every operation that changes another member.
 */
final class MemberGuard
{
    public static function ensureEditable(TenantUser $member, ?TenantUser $actor): void
    {
        if ($member->is_owner) {
            throw ValidationException::withMessages(['member' => 'Pemilik bisnis tidak dapat diubah atau dikeluarkan.']);
        }

        if ($actor !== null && $actor->id === $member->id) {
            throw ValidationException::withMessages(['member' => 'Anda tidak dapat mengubah akses Anda sendiri.']);
        }
    }
}
