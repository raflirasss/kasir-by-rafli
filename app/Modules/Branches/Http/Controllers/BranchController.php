<?php

namespace App\Modules\Branches\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Branches\Actions\ArchiveBranch;
use App\Modules\Branches\Actions\CreateBranch;
use App\Modules\Branches\Actions\UpdateBranch;
use App\Modules\Branches\Http\Requests\SaveBranchRequest;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchAccess;
use App\Modules\Tenancy\Http\Requests\UpdateBusinessRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class BranchController extends Controller
{
    public function index(Request $request, BranchAccess $access): Response
    {
        Gate::authorize('viewAny', Branch::class);

        $user = $request->user();

        return Inertia::render('branches/index', [
            'branches' => $access->accessible()->map(fn (Branch $branch): array => [
                'id' => $branch->id,
                'name' => $branch->name,
                'code' => $branch->code,
                'phone' => $branch->phone,
                'address' => $branch->address,
                'city' => $branch->city,
                'timezone' => $branch->timezone,
                'service_charge_bp' => $branch->service_charge_bp,
                'is_main' => $branch->is_main,
                'is_active' => $branch->is_active,
                'can' => [
                    'update' => $user->can('update', $branch),
                    'delete' => ! $branch->is_main && $user->can('delete', $branch),
                ],
            ])->values(),
            'timezones' => UpdateBusinessRequest::TIMEZONES,
            'can' => [
                'create' => $user->can('create', Branch::class),
            ],
        ]);
    }

    public function store(SaveBranchRequest $request, CreateBranch $createBranch): RedirectResponse
    {
        $createBranch->handle($request->payload());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Cabang ditambahkan.']);

        return to_route('branches.index');
    }

    public function update(SaveBranchRequest $request, Branch $branch, UpdateBranch $updateBranch): RedirectResponse
    {
        $updateBranch->handle($branch, $request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Cabang diperbarui.']);

        return to_route('branches.index');
    }

    public function destroy(Branch $branch, ArchiveBranch $archiveBranch): RedirectResponse
    {
        Gate::authorize('delete', $branch);

        $archiveBranch->handle($branch);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Cabang diarsipkan.']);

        return to_route('branches.index');
    }
}
