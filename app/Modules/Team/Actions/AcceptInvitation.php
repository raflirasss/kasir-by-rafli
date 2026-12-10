<?php

namespace App\Modules\Team\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Team\Models\Invitation;
use App\Modules\Tenancy\Models\Tenant;
use App\Modules\Tenancy\Models\TenantUser;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class AcceptInvitation
{
    public function __construct(
        private readonly TenantContext $context,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * Look an invitation up by its raw token. The acting user is not a member
     * of the tenant yet, so this is a system-context read keyed on the
     * unguessable token hash.
     */
    public function find(string $token): ?Invitation
    {
        return $this->context->runAsSystem(
            fn (): ?Invitation => Invitation::query()
                ->with(['tenant', 'role:id,tenant_id,name', 'inviter:id,name'])
                ->where('token_hash', Invitation::hashToken($token))
                ->first(),
        );
    }

    public function handle(User $user, string $token): TenantUser
    {
        $invitation = $this->find($token);

        if ($invitation === null || ! $invitation->isPending()) {
            throw ValidationException::withMessages(['invitation' => 'Undangan tidak ditemukan atau sudah tidak berlaku.']);
        }

        if (Str::lower($user->email) !== Str::lower($invitation->email)) {
            throw ValidationException::withMessages(['invitation' => 'Undangan ini ditujukan untuk alamat email lain.']);
        }

        $tenant = $invitation->tenant;

        if (! $tenant instanceof Tenant || ! $tenant->isActive() || $invitation->role_id === null) {
            throw ValidationException::withMessages(['invitation' => 'Undangan ini sudah tidak berlaku.']);
        }

        return DB::transaction(fn (): TenantUser => $this->context->runAs($tenant, function () use ($invitation, $user): TenantUser {
            if (TenantUser::query()->where('user_id', $user->id)->exists()) {
                throw ValidationException::withMessages(['invitation' => 'Anda sudah menjadi anggota bisnis ini.']);
            }

            $membership = new TenantUser([
                'user_id' => $user->id,
                'all_branches' => $invitation->all_branches,
                'joined_at' => now(),
            ]);
            $membership->save();
            $membership->syncRoles([(string) $invitation->role_id]);

            if (! $invitation->all_branches) {
                // Branches may have been archived since the invitation was sent.
                $membership->syncBranches(array_values(
                    Branch::query()->whereIn('id', $invitation->branch_ids)->get(['id'])
                        ->map(fn (Branch $branch): string => $branch->id)->all(),
                ));
            }

            $invitation->accepted_at = now();
            $invitation->accepted_by_user_id = $user->id;
            $invitation->save();

            $this->audit->record('member.joined', $membership, ['name' => $user->name, 'email' => $user->email]);

            return $membership;
        }));
    }
}
