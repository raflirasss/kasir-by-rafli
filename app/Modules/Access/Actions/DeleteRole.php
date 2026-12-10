<?php

namespace App\Modules\Access\Actions;

use App\Modules\Access\Events\RoleDeleting;
use App\Modules\Access\Models\Role;
use App\Modules\Access\Support\Authorizer;
use App\Modules\Audit\Support\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class DeleteRole
{
    public function __construct(
        private readonly Authorizer $authorizer,
        private readonly AuditLogger $audit,
    ) {}

    public function handle(Role $role): void
    {
        if ($role->is_system) {
            throw ValidationException::withMessages(['role' => 'Peran bawaan tidak dapat dihapus.']);
        }

        if (! $this->authorizer->canAssign($role)) {
            throw ValidationException::withMessages(['role' => 'Anda tidak dapat menghapus peran dengan izin yang tidak Anda miliki.']);
        }

        if ($role->members()->exists()) {
            throw ValidationException::withMessages(['role' => 'Peran masih dipakai anggota tim. Pindahkan anggotanya terlebih dahulu.']);
        }

        // Other modules may veto (e.g. Team: a pending invitation uses the role).
        event(new RoleDeleting($role));

        DB::transaction(function () use ($role): void {
            $this->audit->record('role.deleted', $role, ['name' => $role->name]);
            $role->delete();
        });
    }
}
