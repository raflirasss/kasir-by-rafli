<?php

namespace App\Modules\Team\Actions;

use App\Modules\Access\Support\Authorizer;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Tenancy\Models\TenantUser;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class RemoveMember
{
    public function __construct(
        private readonly TenantContext $context,
        private readonly Authorizer $authorizer,
        private readonly AuditLogger $audit,
    ) {}

    public function handle(TenantUser $member): void
    {
        MemberGuard::ensureEditable($member, $this->context->membership());

        // You cannot remove someone who outranks you.
        foreach ($member->roles()->with('permissions:id,key')->get() as $role) {
            if (! $this->authorizer->canAssign($role)) {
                throw ValidationException::withMessages(['member' => 'Anda tidak dapat mengeluarkan anggota dengan peran tersebut.']);
            }
        }

        DB::transaction(function () use ($member): void {
            $this->audit->record('member.removed', $member, [
                'name' => $member->user->name,
                'email' => $member->user->email,
            ]);

            $member->delete();
        });
    }
}
