<?php

namespace App\Http\Controllers;

use App\Modules\Access\Models\Role;
use App\Modules\Audit\Http\Controllers\ActivityController;
use App\Modules\Audit\Models\AuditLog;
use App\Modules\Branches\Support\BranchAccess;
use App\Modules\Team\Models\Invitation;
use App\Modules\Tenancy\Models\TenantUser;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Owner dashboard. Phase 1 shows the state of the business set-up; sales
 * figures arrive with the POS module (Phase 2) and are not faked here.
 */
class DashboardController extends Controller
{
    public function __invoke(Request $request, TenantContext $context, BranchAccess $branchAccess): Response
    {
        $user = $request->user();
        $tenant = $context->requireTenant();

        $canSeeTeam = $user->can('member.view');
        $branches = $branchAccess->accessible();

        return Inertia::render('dashboard', [
            'business' => [
                'name' => $tenant->name,
                'type' => $tenant->business_type->label(),
                'timezone' => $tenant->timezone,
                'currency' => $tenant->currency,
                'city' => $tenant->city,
                'created_at' => $tenant->created_at?->toIso8601String(),
            ],
            'stats' => [
                'branches' => $branches->where('is_active', true)->count(),
                'members' => $canSeeTeam ? TenantUser::query()->count() : null,
                'pending_invitations' => $user->can('member.invite')
                    ? Invitation::query()->open()->where('expires_at', '>', now())->count()
                    : null,
                'roles' => $user->can('role.view') ? Role::query()->count() : null,
            ],
            'setup' => [
                'profile_complete' => filled($tenant->phone) && filled($tenant->address),
                'has_team' => $canSeeTeam ? TenantUser::query()->count() > 1 : null,
                'has_multiple_branches' => $branches->count() > 1,
            ],
            'recentActivity' => $user->can('audit.view')
                ? AuditLog::query()
                    ->with('user:id,name')
                    ->latest('created_at')
                    ->latest('id')
                    ->limit(6)
                    ->get()
                    ->map(fn (AuditLog $log): array => ActivityController::present($log))
                : null,
        ]);
    }
}
