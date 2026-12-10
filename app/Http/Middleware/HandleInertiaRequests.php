<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Modules\Access\Support\Authorizer;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchAccess;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Tenancy\Models\TenantUser;
use App\Modules\Tenancy\Support\MembershipResolver;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user(),
                // For hiding UI only. Every action is re-checked on the server.
                'permissions' => fn (): array => app(Authorizer::class)->permissions(),
            ],
            'tenancy' => fn (): array => $this->tenancy($request->user()),
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }

    /**
     * The current business, the acting membership and the branches it may
     * use. Evaluated when the response is built, after the tenant middleware.
     *
     * @return array<string, mixed>
     */
    private function tenancy(?User $user): array
    {
        $context = app(TenantContext::class);
        $tenant = $context->tenant();
        $membership = $context->membership();

        if ($user === null || $tenant === null || $membership === null) {
            return [
                'tenant' => null,
                'membership' => null,
                'tenants' => [],
                'branches' => [],
                'currentBranch' => null,
            ];
        }

        $present = fn (Branch $branch): array => [
            'id' => $branch->id,
            'name' => $branch->name,
            'code' => $branch->code,
            'is_main' => $branch->is_main,
        ];

        $currentBranch = app(BranchContext::class)->current();

        return [
            'tenant' => [
                'id' => $tenant->id,
                'name' => $tenant->name,
                'business_type' => $tenant->business_type->label(),
                'timezone' => $tenant->timezone,
                'currency' => $tenant->currency,
                'locale' => $tenant->locale,
            ],
            'membership' => [
                'id' => $membership->id,
                'is_owner' => $membership->is_owner,
                'roles' => $membership->roles()->pluck('name')->all(),
            ],
            'tenants' => app(MembershipResolver::class)->activeFor($user)
                ->map(fn (TenantUser $other): array => [
                    'id' => $other->tenant_id,
                    'name' => $other->tenant->name,
                ])
                ->values()
                ->all(),
            'branches' => app(BranchAccess::class)->active()->map($present)->values()->all(),
            'currentBranch' => $currentBranch === null ? null : $present($currentBranch),
        ];
    }
}
