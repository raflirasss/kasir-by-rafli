<?php

namespace App\Modules\Team\Actions;

use App\Models\User;
use App\Modules\Access\Models\Role;
use App\Modules\Access\Support\Authorizer;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Support\BranchAccess;
use App\Modules\Team\Models\Invitation;
use App\Modules\Team\Notifications\TeamInvitation;
use App\Modules\Tenancy\Models\TenantUser;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class InviteMember
{
    public function __construct(
        private readonly TenantContext $context,
        private readonly Authorizer $authorizer,
        private readonly BranchAccess $branchAccess,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array{email: string, role_id: string, all_branches: bool, branch_ids?: list<string>}  $data
     */
    public function handle(User $inviter, array $data): Invitation
    {
        $tenant = $this->context->requireTenant();
        $email = Str::lower(trim($data['email']));
        $allBranches = $data['all_branches'];
        $branchIds = $allBranches ? [] : array_values(array_unique($data['branch_ids'] ?? []));

        $role = Role::query()->with('permissions:id,key')->findOrFail($data['role_id']);

        if (! $this->authorizer->canAssign($role)) {
            throw ValidationException::withMessages(['role_id' => 'Anda tidak dapat memberikan peran ini.']);
        }

        if ($allBranches && ! $this->branchAccess->hasAllBranches()) {
            throw ValidationException::withMessages(['all_branches' => 'Anda hanya dapat memberi akses ke cabang yang Anda pegang.']);
        }

        if (! $allBranches && $branchIds === []) {
            throw ValidationException::withMessages(['branch_ids' => 'Pilih minimal satu cabang.']);
        }

        if (! $this->branchAccess->canAccessAll($branchIds)) {
            throw ValidationException::withMessages(['branch_ids' => 'Ada cabang yang tidak dapat Anda akses.']);
        }

        $alreadyMember = TenantUser::query()
            ->whereHas('user', fn ($query) => $query->whereRaw('lower(email) = ?', [$email]))
            ->exists();

        if ($alreadyMember) {
            throw ValidationException::withMessages(['email' => 'Email ini sudah menjadi anggota tim.']);
        }

        // An invitation that is expired but still open is replaced.
        $existing = Invitation::query()->open()->whereRaw('lower(email) = ?', [$email])->first();

        if ($existing !== null && $existing->isPending()) {
            throw ValidationException::withMessages(['email' => 'Email ini sudah punya undangan yang masih berlaku.']);
        }

        $token = Str::random(64);

        $invitation = DB::transaction(function () use ($existing, $email, $role, $allBranches, $branchIds, $inviter, $token): Invitation {
            if ($existing !== null) {
                $existing->revoked_at = now();
                $existing->save();
            }

            $invitation = new Invitation([
                'email' => $email,
                'role_id' => $role->id,
                'all_branches' => $allBranches,
                'branch_ids' => $branchIds,
                'expires_at' => now()->addDays(Invitation::VALID_FOR_DAYS),
            ]);
            $invitation->token_hash = Invitation::hashToken($token);
            $invitation->invited_by_user_id = $inviter->id;
            $invitation->save();

            $this->audit->record('member.invited', $invitation, ['email' => $email, 'role' => $role->name]);

            return $invitation;
        });

        Notification::route('mail', $email)->notify(new TeamInvitation(
            businessName: $tenant->name,
            roleName: $role->name,
            inviterName: $inviter->name,
            acceptUrl: route('invitations.show', ['token' => $token]),
            validForDays: Invitation::VALID_FOR_DAYS,
        ));

        return $invitation;
    }
}
