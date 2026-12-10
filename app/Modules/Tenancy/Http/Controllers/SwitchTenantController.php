<?php

namespace App\Modules\Tenancy\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Tenancy\Http\Middleware\ResolveTenant;
use App\Modules\Tenancy\Support\MembershipResolver;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class SwitchTenantController extends Controller
{
    /**
     * Switch the active business. The submitted id is only accepted if the
     * authenticated user holds an active membership in that tenant.
     */
    public function __invoke(Request $request, MembershipResolver $memberships): RedirectResponse
    {
        $validated = $request->validate([
            'tenant_id' => ['required', 'uuid'],
        ]);

        $user = $request->user();
        $membership = $memberships->activeFor($user)->firstWhere('tenant_id', $validated['tenant_id']);

        abort_if($membership === null, 403);

        $request->session()->put(ResolveTenant::SESSION_KEY, $membership->tenant_id);
        $request->session()->forget(BranchContext::SESSION_KEY);

        $user->forceFill(['current_tenant_id' => $membership->tenant_id])->save();

        return to_route('dashboard');
    }
}
