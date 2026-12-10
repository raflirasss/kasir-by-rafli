<?php

namespace App\Modules\Restaurant\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Restaurant\Models\DiningTable;
use App\Modules\Restaurant\Support\QueueDisplay;
use App\Modules\Restaurant\Support\TableQr;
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
    public function __construct(private readonly TableQr $qr) {}

    public function index(BranchContext $branches, QueueDisplay $display): Response
    {
        Gate::authorize('restaurant.manage');
        $branch = $this->branch($branches);

        return Inertia::render('restaurant/index', [
            'branch' => $branch->only(['id', 'name']),
            'settings' => [
                'kitchen_enabled' => $branch->kitchen_enabled,
                'queue_enabled' => $branch->queue_enabled,
                'queue_reset' => $branch->queue_reset,
                'qr_ordering_enabled' => $branch->qr_ordering_enabled,
            ],
            'queue_display_url' => $branch->queue_enabled && $branch->kitchen_enabled ? $display->url($display->token($branch)) : null,
            'tables' => DiningTable::query()
                ->where('branch_id', $branch->id)
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get()
                ->map(fn (DiningTable $table): array => [...$table->only(['id', 'name', 'area', 'seats', 'is_active']), 'qr_rotated_at' => $table->qr_rotated_at?->toIso8601String()]),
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
            'qr_ordering_enabled' => ['sometimes', 'boolean'],
        ]);

        DB::transaction(function () use ($branch, $data, $audit): void {
            $branch->kitchen_enabled = (bool) $data['kitchen_enabled'];
            $branch->queue_enabled = (bool) $data['queue_enabled'];
            $branch->queue_reset = (string) $data['queue_reset'];
            $branch->qr_ordering_enabled = (bool) ($data['qr_ordering_enabled'] ?? $branch->qr_ordering_enabled);
            $changed = array_keys($branch->getDirty());
            $branch->save();

            if ($changed !== []) {
                $audit->record('restaurant.settings_updated', $branch, ['name' => $branch->name, 'changed' => $changed], $branch->id);
            }
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pengaturan restoran disimpan.']);

        return back();
    }

    /**
     * Printable QR codes for the branch's tables in use (one, with `table`).
     */
    public function qr(Request $request, BranchContext $branches): Response
    {
        Gate::authorize('restaurant.manage');
        $branch = $this->branch($branches);

        $tables = DiningTable::query()
            ->where('branch_id', $branch->id)
            ->where('is_active', true)
            ->when($request->filled('table'), fn ($q) => $q->whereKey($request->string('table')->toString()))
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return Inertia::render('restaurant/qr', [
            'branch' => $branch->only(['id', 'name']),
            'enabled' => $branch->qr_ordering_enabled,
            'tables' => $tables->map(function (DiningTable $table): array {
                $url = $this->qr->url($this->qr->token($table));

                return [
                    'id' => $table->id,
                    'name' => $table->name,
                    'area' => $table->area,
                    'url' => $url,
                    'svg' => $this->qr->svg($url),
                ];
            })->values(),
        ]);
    }

    /**
     * A new code for the table; printed copies of the old one stop working.
     */
    public function rotateQr(DiningTable $table, BranchContext $branches, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('restaurant.manage');
        $branch = $this->branch($branches);
        abort_if($table->branch_id !== $branch->id, 404);

        DB::transaction(function () use ($table, $branch, $audit): void {
            $this->qr->rotate($table);
            $table->save();
            $audit->record('table.qr_rotated', $table, ['name' => $table->name], $branch->id);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "QR meja {$table->name} diganti. Cetak ulang kodenya."]);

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
            $this->qr->rotate($table);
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
