<?php

namespace App\Modules\Team\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Access\Models\Role;
use App\Modules\Access\Support\Authorizer;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchAccess;
use App\Modules\Team\Actions\RemoveMember;
use App\Modules\Team\Actions\UpdateMember;
use App\Modules\Team\Http\Requests\UpdateMemberRequest;
use App\Modules\Team\Models\Invitation;
use App\Modules\Tenancy\Models\TenantUser;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class TeamController extends Controller
{
    public function index(Request $request, Authorizer $authorizer, BranchAccess $branchAccess): Response
    {
        Gate::authorize('viewAny', TenantUser::class);

        $user = $request->user();

        $members = TenantUser::query()
            ->with(['user:id,name,email', 'roles:id,name', 'branches:id'])
            ->orderByDesc('is_owner')
            ->orderBy('joined_at')
            ->get()
            ->map(fn (TenantUser $member): array => [
                'id' => $member->id,
                'name' => $member->user->name,
                'email' => $member->user->email,
                'is_owner' => $member->is_owner,
                'is_self' => $member->user_id === $user->id,
                'status' => $member->status->value,
                'all_branches' => $member->all_branches || $member->is_owner,
                'role_ids' => $member->roles->pluck('id')->all(),
                'role_names' => $member->roles->pluck('name')->all(),
                'branch_ids' => $member->branches->pluck('id')->all(),
                'joined_at' => $member->joined_at->toIso8601String(),
                'can' => [
                    'update' => $user->can('update', $member),
                    'delete' => $user->can('delete', $member),
                ],
            ]);

        $invitations = $user->can('member.invite')
            ? Invitation::query()
                ->open()
                ->with(['role:id,name', 'inviter:id,name'])
                ->latest()
                ->get()
                ->map(fn (Invitation $invitation): array => [
                    'id' => $invitation->id,
                    'email' => $invitation->email,
                    'role_name' => $invitation->role?->name,
                    'status' => $invitation->status(),
                    'invited_by' => $invitation->inviter?->name,
                    'expires_at' => $invitation->expires_at->toIso8601String(),
                ])
            : [];

        return Inertia::render('team/index', [
            'members' => $members,
            'invitations' => $invitations,
            'roles' => Role::query()
                ->with('permissions:id,key')
                ->orderByDesc('is_system')
                ->orderBy('name')
                ->get()
                ->map(fn (Role $role): array => [
                    'id' => $role->id,
                    'name' => $role->name,
                    'assignable' => $authorizer->canAssign($role),
                ]),
            'branches' => $branchAccess->accessible()->map(fn (Branch $branch): array => [
                'id' => $branch->id,
                'name' => $branch->name,
                'code' => $branch->code,
            ])->values(),
            'can' => [
                'invite' => $user->can('create', Invitation::class),
                'grant_all_branches' => $branchAccess->hasAllBranches(),
            ],
        ]);
    }

    public function update(UpdateMemberRequest $request, TenantUser $member, UpdateMember $updateMember): RedirectResponse
    {
        $updateMember->handle($member, $request->payload());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Akses anggota diperbarui.']);

        return to_route('team.index');
    }

    public function destroy(TenantUser $member, RemoveMember $removeMember): RedirectResponse
    {
        Gate::authorize('delete', $member);

        $removeMember->handle($member);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Anggota dikeluarkan dari tim.']);

        return to_route('team.index');
    }
}
