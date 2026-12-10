<?php

namespace App\Modules\Team\Actions;

use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Team\Models\Invitation;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class RevokeInvitation
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function handle(Invitation $invitation): void
    {
        if ($invitation->accepted_at !== null || $invitation->revoked_at !== null) {
            throw ValidationException::withMessages(['invitation' => 'Undangan ini sudah tidak aktif.']);
        }

        DB::transaction(function () use ($invitation): void {
            $invitation->revoked_at = now();
            $invitation->save();

            $this->audit->record('invitation.revoked', $invitation, ['email' => $invitation->email]);
        });
    }
}
