<?php

namespace App\Modules\Access\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Access\Actions\DeleteRole;
use App\Modules\Access\Actions\SaveRole;
use App\Modules\Access\Http\Requests\SaveRoleRequest;
use App\Modules\Access\Models\Role;
use App\Modules\Access\Support\Authorizer;
use App\Modules\Access\Support\PermissionCatalog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class RoleController extends Controller
{
    public function index(Request $request, Authorizer $authorizer): Response
    {
        Gate::authorize('viewAny', Role::class);

        $user = $request->user();

        $roles = Role::query()
            ->with('permissions:id,key')
            ->withCount('members')
            ->orderByDesc('grants_all')
            ->orderByDesc('is_system')
            ->orderBy('name')
            ->get()
            ->map(fn (Role $role): array => [
                'id' => $role->id,
                'name' => $role->name,
                'description' => $role->description,
                'is_system' => $role->is_system,
                'grants_all' => $role->grants_all,
                'permissions' => $role->permissionKeys(),
                'members_count' => $role->members_count,
                'can' => [
                    'update' => $user->can('update', $role),
                    'delete' => $user->can('delete', $role),
                ],
            ]);

        return Inertia::render('roles/index', [
            'roles' => $roles,
            'catalog' => PermissionCatalog::grouped(),
            // Permissions the acting member may hand out (their own).
            'grantable' => $authorizer->permissions(),
            'can' => [
                'create' => $user->can('create', Role::class),
            ],
        ]);
    }

    public function store(SaveRoleRequest $request, SaveRole $saveRole): RedirectResponse
    {
        $saveRole->handle($request->payload());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Peran dibuat.']);

        return to_route('roles.index');
    }

    public function update(SaveRoleRequest $request, Role $role, SaveRole $saveRole): RedirectResponse
    {
        $saveRole->handle($request->payload(), $role->load('permissions:id,key'));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Peran diperbarui.']);

        return to_route('roles.index');
    }

    public function destroy(Role $role, DeleteRole $deleteRole): RedirectResponse
    {
        Gate::authorize('delete', $role);

        $deleteRole->handle($role->load('permissions:id,key'));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Peran dihapus.']);

        return to_route('roles.index');
    }
}
