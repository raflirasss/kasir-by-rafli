<?php

namespace App\Modules\Inventory\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Inventory\Models\StockMovement;
use App\Modules\Sales\Support\LocalTime;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The stock ledger of the current branch, newest first.
 */
class StockMovementController extends Controller
{
    public function index(Request $request, BranchContext $branches, LocalTime $time): Response
    {
        Gate::authorize('inventory.view');

        $branch = $branches->current();
        $itemId = $request->string('item')->toString();
        $type = $request->string('type')->toString();

        $movements = StockMovement::query()
            ->where('branch_id', $branch?->id)
            ->when($itemId !== '' && preg_match('/^[0-9a-f-]{36}$/i', $itemId) === 1, fn ($q) => $q->where('inventory_item_id', $itemId))
            ->when(array_key_exists($type, StockMovement::TYPES), fn ($q) => $q->where('type', $type))
            ->with(['item.variant.product:id,name', 'user:id,name', 'order:id,number'])
            ->latest('created_at')
            ->latest('id')
            ->paginate(50)
            ->withQueryString()
            ->through(fn (StockMovement $movement): array => [
                'id' => $movement->id,
                'at' => $time->format($movement->created_at, $branch),
                'item' => InventoryController::present($movement->item),
                'type' => $movement->type,
                'type_label' => StockMovement::TYPES[$movement->type] ?? $movement->type,
                'quantity' => $movement->quantity,
                'balance_after' => $movement->balance_after,
                'cost_total' => $movement->cost_total,
                'reason' => $movement->reason,
                'user' => $movement->user?->name,
                'order' => $movement->order === null ? null : ['id' => $movement->order->id, 'number' => $movement->order->number],
            ]);

        return Inertia::render('inventory/movements', [
            'branch' => $branch?->only(['id', 'name']),
            'movements' => $movements,
            'filters' => ['item' => $itemId, 'type' => $type],
            'items' => InventoryItem::query()->withTrashed()->with('variant.product:id,name')->orderBy('name')->get()
                ->map(fn (InventoryItem $item): array => ['id' => $item->id, 'name' => InventoryController::present($item)['name']]),
            'types' => StockMovement::TYPES,
        ]);
    }
}
