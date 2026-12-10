<?php

namespace App\Modules\Team\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Team\Actions\InviteMember;
use App\Modules\Team\Actions\RevokeInvitation;
use App\Modules\Team\Http\Requests\InviteMemberRequest;
use App\Modules\Team\Models\Invitation;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class InvitationController extends Controller
{
    public function store(InviteMemberRequest $request, InviteMember $inviteMember): RedirectResponse
    {
        $validated = $request->validated();

        $invitation = $inviteMember->handle($request->user(), [
            'email' => $validated['email'],
            'role_id' => $validated['role_id'],
            'all_branches' => (bool) $validated['all_branches'],
            'branch_ids' => $validated['branch_ids'] ?? [],
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Undangan dikirim ke {$invitation->email}."]);

        return to_route('team.index');
    }

    public function destroy(Invitation $invitation, RevokeInvitation $revokeInvitation): RedirectResponse
    {
        Gate::authorize('delete', $invitation);

        $revokeInvitation->handle($invitation);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Undangan dibatalkan.']);

        return to_route('team.index');
    }
}
