<?php

namespace App\Modules\Inventory\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Inventory\Actions\CountStock;
use App\Modules\Inventory\Http\Requests\SaveInventoryItemRequest;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Inventory\Models\StockBalance;
use App\Modules\Inventory\Models\StockOpname;
use App\Modules\Inventory\Support\Quantity;
use App\Modules\Sales\Support\LocalTime;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Stock opname for the current branch: a count sheet, and past counts.
 */
class StockOpnameController extends Controller
{
    public function create(BranchContext $branches, LocalTime $time): Response
    {
        Gate::authorize('inventory.manage');

        $branch = $branches->current();
        $balances = $branch === null ? collect() : StockBalance::query()->where('branch_id', $branch->id)->pluck('quantity', 'inventory_item_id');

        return Inertia::render('inventory/opname', [
            'branch' => $branch?->only(['id', 'name']),
            'items' => InventoryItem::query()->with('variant.product:id,name')->orderBy('name')->get()
                ->map(fn (InventoryItem $item): array => [
                    ...InventoryController::present($item),
                    'quantity' => $balances->get($item->id) ?? Quantity::normalize(0),
                ]),
            'history' => $branch === null ? [] : StockOpname::query()
                ->where('branch_id', $branch->id)
                ->with('user:id,name')
                ->withCount(['lines', 'lines as changed_count' => fn ($q) => $q->where('difference', '!=', 0)])
                ->latest('created_at')
                ->limit(10)
                ->get()
                ->map(fn (StockOpname $opname): array => [
                    'id' => $opname->id,
                    'at' => $time->format($opname->created_at, $branch),
                    'user' => $opname->user->name,
                    'note' => $opname->note,
                    'lines' => $opname->getAttribute('lines_count'),
                    'changed' => $opname->getAttribute('changed_count'),
                ]),
        ]);
    }

    public function store(Request $request, BranchContext $branches, CountStock $count): RedirectResponse
    {
        Gate::authorize('inventory.manage');

        $branch = $branches->current();
        $user = $request->user();
        abort_if($branch === null || $user === null, 403);

        $data = $request->validate([
            'counts' => ['required', 'array', 'min:1', 'max:1000'],
            'counts.*.inventory_item_id' => ['required', 'uuid', 'distinct'],
            'counts.*.counted' => ['required', 'string', 'regex:'.SaveInventoryItemRequest::QUANTITY],
            'note' => ['nullable', 'string', 'max:500'],
        ], ['counts.*.counted.regex' => 'Isi angka, maksimal 3 angka di belakang koma.'], ['counts' => 'hitungan']);

        $counts = [];

        foreach ($data['counts'] as $line) {
            $counts[(string) $line['inventory_item_id']] = (string) $line['counted'];
        }

        $note = trim((string) ($data['note'] ?? ''));
        $opname = $count->handle($branch->id, $counts, $note === '' ? null : $note, $user);
        $changed = $opname->lines()->where('difference', '!=', 0)->count();

        Inertia::flash('toast', ['type' => 'success', 'message' => "Stok opname disimpan: {$changed} barang disesuaikan."]);

        return to_route('inventory.index');
    }
}
