<?php

namespace App\Modules\Tenancy\Http\Middleware;

use App\Models\User;
use App\Modules\Tenancy\Support\MembershipResolver;
use App\Modules\Tenancy\Support\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Resolves the tenant for an authenticated request from server-side state
 * (session, then the user's saved preference) and verifies it against the
 * user's memberships. Nothing sent by the client is trusted here.
 *
 * `tenant`          → a tenant is required; users without one go to onboarding.
 * `tenant:optional` → resolve when possible, continue either way.
 */
class ResolveTenant
{
    public const SESSION_KEY = 'current_tenant_id';

    public function __construct(
        private readonly TenantContext $context,
        private readonly MembershipResolver $memberships,
    ) {}

    public function handle(Request $request, Closure $next, string $mode = 'required'): Response
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort_if($mode !== 'optional', 401);

            return $next($request);
        }

        $sessionTenantId = $request->hasSession() ? $request->session()->get(self::SESSION_KEY) : null;

        $membership = $this->memberships->resolve(
            $user,
            is_string($sessionTenantId) ? $sessionTenantId : null,
            $user->current_tenant_id,
        );

        if ($membership === null) {
            if ($request->hasSession()) {
                $request->session()->forget(self::SESSION_KEY);
            }

            if ($mode === 'optional') {
                return $next($request);
            }

            return $request->expectsJson()
                ? response()->json(['message' => 'Akun ini belum terhubung ke bisnis mana pun.'], 409)
                : redirect()->route('onboarding.create');
        }

        $this->context->set($membership->tenant, $membership);

        if ($request->hasSession()) {
            $request->session()->put(self::SESSION_KEY, $membership->tenant_id);
        }

        return $next($request);
    }
}
