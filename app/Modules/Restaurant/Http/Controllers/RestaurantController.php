<?php

namespace App\Modules\Restaurant\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Restaurant\Models\DiningTable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Restaurant set-up of the current branch: kitchen display, queue numbers
 * and tables.
 */
class RestaurantController extends Controller
{
    public function index(BranchContext $branches): Response
    {
        Gate::authorize('restaurant.manage');
        $branch = $this->branch($branches);

        return Inertia::render('restaurant/index', [
            'branch' => $branch->only(['id', 'name']),
            'settings' => [
                'kitchen_enabled' => $branch->kitchen_enabled,
                'queue_enabled' => $branch->queue_enabled,
                'queue_reset' => $branch->queue_reset,
            ],
            'tables' => DiningTable::query()
                ->where('branch_id', $branch->id)
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get()
                ->map(fn (DiningTable $table): array => $table->only(['id', 'name', 'area', 'seats', 'is_active'])),
        ]);
    }

    public function settings(Request $request, BranchContext $branches, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('restaurant.manage');
        $branch = $this->branch($branches);

        $data = $request->validate([
            'kitchen_enabled' => ['required', 'boolean'],
            'queue_enabled' => ['required', 'boolean'],
            'queue_reset' => ['required', 'in:daily,shift'],
        ]);

        DB::transaction(function () use ($branch, $data, $audit): void {
            $branch->kitchen_enabled = (bool) $data['kitchen_enabled'];
            $branch->queue_enabled = (bool) $data['queue_enabled'];
            $branch->queue_reset = (string) $data['queue_reset'];
            $changed = array_keys($branch->getDirty());
            $branch->save();

            if ($changed !== []) {
                $audit->record('restaurant.settings_updated', $branch, ['name' => $branch->name, 'changed' => $changed], $branch->id);
            }
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pengaturan restoran disimpan.']);

        return back();
    }

    public function storeTable(Request $request, BranchContext $branches, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('restaurant.manage');
        $branch = $this->branch($branches);
        $data = $this->validatedTable($request);

        DB::transaction(function () use ($branch, $data, $audit): void {
            $this->ensureUniqueName($branch, $data['name']);

            $table = new DiningTable;
            $table->branch_id = $branch->id;
            $table->forceFill($data);
            $table->sort_order = (int) DiningTable::query()->where('branch_id', $branch->id)->max('sort_order') + 1;
            $table->save();

            $audit->record('table.created', $table, ['name' => $table->name], $branch->id);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "Meja {$data['name']} ditambahkan."]);

        return back();
    }

    public function updateTable(Request $request, DiningTable $table, BranchContext $branches, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('restaurant.manage');
        $branch = $this->branch($branches);
        abort_if($table->branch_id !== $branch->id, 404);
        $data = $this->validatedTable($request);

        DB::transaction(function () use ($branch, $table, $data, $audit): void {
            $this->ensureUniqueName($branch, $data['name'], $table->id);
            $table->forceFill($data)->save();
            $audit->record('table.updated', $table, ['name' => $table->name], $branch->id);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Meja diperbarui.']);

        return back();
    }

    public function destroyTable(DiningTable $table, BranchContext $branches, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('restaurant.manage');
        $branch = $this->branch($branches);
        abort_if($table->branch_id !== $branch->id, 404);

        DB::transaction(function () use ($table, $branch, $audit): void {
            $table->delete();
            $audit->record('table.archived', $table, ['name' => $table->name], $branch->id);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "Meja {$table->name} dihapus."]);

        return back();
    }

    private function branch(BranchContext $branches): Branch
    {
        $branch = $branches->current();
        abort_if($branch === null, 403);

        return $branch;
    }

    /**
     * @return array{name: string, area: string|null, seats: int, is_active: bool}
     */
    private function validatedTable(Request $request): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:32'],
            'area' => ['nullable', 'string', 'max:48'],
            'seats' => ['required', 'integer', 'min:1', 'max:99'],
            'is_active' => ['required', 'boolean'],
        ], [], ['name' => 'nama meja', 'area' => 'area', 'seats' => 'jumlah kursi']);

        $area = trim((string) ($data['area'] ?? ''));

        return [
            'name' => trim((string) $data['name']),
            'area' => $area === '' ? null : $area,
            'seats' => (int) $data['seats'],
            'is_active' => (bool) $data['is_active'],
        ];
    }

    private function ensureUniqueName(Branch $branch, string $name, ?string $except = null): void
    {
        $taken = DiningTable::query()
            ->where('branch_id', $branch->id)
            ->whereRaw('lower(name) = lower(?)', [$name])
            ->when($except !== null, fn ($q) => $q->whereKeyNot($except))
            ->exists();

        if ($taken) {
            throw ValidationException::withMessages(['name' => 'Nama meja ini sudah dipakai di cabang ini.']);
        }
    }
}
