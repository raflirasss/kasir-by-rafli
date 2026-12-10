<?php

namespace App\Modules\Team\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Team\Actions\AcceptInvitation;
use App\Modules\Tenancy\Http\Middleware\ResolveTenant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AcceptInvitationController extends Controller
{
    /**
     * Public landing page of an invitation link. Reveals only what the
     * invitee needs: the business name, the role and the address it was sent to.
     */
    public function show(Request $request, string $token, AcceptInvitation $acceptInvitation): Response
    {
        $invitation = $acceptInvitation->find($token);
        $user = $request->user();

        if ($user === null && $invitation?->isPending()) {
            // Come back here after logging in or registering.
            $request->session()->put('url.intended', $request->url());
        }

        return Inertia::render('team/invitation', [
            'token' => $token,
            'invitation' => $invitation === null ? null : [
                'status' => $invitation->status(),
                'business' => $invitation->tenant->name,
                'role' => $invitation->role?->name,
                'email' => $invitation->email,
                'invited_by' => $invitation->inviter?->name,
                'expires_at' => $invitation->expires_at->toIso8601String(),
            ],
            'viewer' => $user === null ? null : [
                'email' => $user->email,
                'matches' => $invitation !== null && Str::lower($user->email) === Str::lower($invitation->email),
                'verified' => $user->hasVerifiedEmail(),
            ],
        ]);
    }

    public function accept(Request $request, string $token, AcceptInvitation $acceptInvitation): RedirectResponse
    {
        $membership = $acceptInvitation->handle($request->user(), $token);

        $request->session()->put(ResolveTenant::SESSION_KEY, $membership->tenant_id);
        $request->session()->forget(BranchContext::SESSION_KEY);
        $request->user()->forceFill(['current_tenant_id' => $membership->tenant_id])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Selamat bergabung!']);

        return to_route('dashboard');
    }
}
