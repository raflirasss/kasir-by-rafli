<?php

namespace App\Modules\Inventory\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Inventory\Actions\SendTransfer;
use App\Modules\Inventory\Actions\SettleTransfer;
use App\Modules\Inventory\Http\Requests\SaveInventoryItemRequest;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Inventory\Models\StockBalance;
use App\Modules\Inventory\Models\StockTransfer;
use App\Modules\Inventory\Models\StockTransferLine;
use App\Modules\Inventory\Support\Quantity;
use App\Modules\Sales\Support\LocalTime;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Transfers sent from or arriving at the current branch.
 */
class StockTransferController extends Controller
{
    public function index(BranchContext $branches, LocalTime $time): Response
    {
        Gate::authorize('inventory.view');

        $branch = $branches->current();
        $branchId = $branch?->id;

        $transfers = StockTransfer::query()
            ->where(fn ($q) => $q->where('from_branch_id', $branchId)->orWhere('to_branch_id', $branchId))
            ->with(['fromBranch:id,name', 'toBranch:id,name'])
            ->withCount('lines')
            ->orderByRaw("status = 'in_transit' DESC")
            ->latest('sent_at')
            ->paginate(20)
            ->through(fn (StockTransfer $transfer): array => [
                'id' => $transfer->id,
                'number' => $transfer->number,
                'direction' => $transfer->from_branch_id === $branchId ? 'out' : 'in',
                'from' => $transfer->fromBranch->name,
                'to' => $transfer->toBranch->name,
                'status' => $transfer->status,
                'status_label' => StockTransfer::STATUSES[$transfer->status],
                'lines' => $transfer->getAttribute('lines_count'),
                'sent_at' => $time->format($transfer->sent_at, $branch),
            ]);

        return Inertia::render('inventory/transfers/index', [
            'branch' => $branch?->only(['id', 'name']),
            'transfers' => $transfers,
            'can' => ['manage' => Gate::allows('inventory.manage')],
        ]);
    }

    public function create(BranchContext $branches): Response
    {
        Gate::authorize('inventory.manage');

        $branch = $branches->current();
        $balances = $branch === null ? collect() : StockBalance::query()->where('branch_id', $branch->id)->pluck('quantity', 'inventory_item_id');

        return Inertia::render('inventory/transfers/create', [
            'branch' => $branch?->only(['id', 'name']),
            'destinations' => Branch::query()->where('is_active', true)->whereKeyNot($branch?->id)->orderBy('name')->get(['id', 'name']),
            'items' => InventoryItem::query()->with('variant.product:id,name')->orderBy('name')->get()
                ->map(fn (InventoryItem $item): array => [
                    ...InventoryController::present($item),
                    'quantity' => $balances->get($item->id) ?? Quantity::normalize(0),
                ]),
        ]);
    }

    public function store(Request $request, BranchContext $branches, SendTransfer $send): RedirectResponse
    {
        Gate::authorize('inventory.manage');

        $branch = $branches->current();
        $user = $request->user();
        abort_if($branch === null || $user === null, 403);

        $data = $request->validate([
            'to_branch_id' => ['required', 'uuid'],
            'lines' => ['required', 'array', 'min:1', 'max:100'],
            'lines.*.inventory_item_id' => ['required', 'uuid', 'distinct'],
            'lines.*.quantity' => ['required', 'string', 'regex:'.SaveInventoryItemRequest::QUANTITY, 'not_regex:/^0+(\.0+)?$/'],
            'note' => ['nullable', 'string', 'max:500'],
        ], [
            'lines.*.quantity.regex' => 'Isi angka, maksimal 3 angka di belakang koma.',
            'lines.*.quantity.not_regex' => 'Jumlah harus lebih dari nol.',
            'lines.*.inventory_item_id.distinct' => 'Barang yang sama dipilih dua kali.',
        ], ['to_branch_id' => 'cabang tujuan', 'lines' => 'barang']);

        $to = Branch::query()->whereKey((string) $data['to_branch_id'])->first();

        if ($to === null) {
            return back()->withErrors(['to_branch_id' => 'Pilih cabang tujuan.']);
        }

        $quantities = [];

        foreach ($data['lines'] as $line) {
            $quantities[(string) $line['inventory_item_id']] = (string) $line['quantity'];
        }

        $note = trim((string) ($data['note'] ?? ''));
        $transfer = $send->handle($branch, $to, $quantities, $note === '' ? null : $note, $user);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$transfer->number} dikirim ke {$to->name}."]);

        return to_route('inventory.transfers.show', $transfer);
    }

    public function show(StockTransfer $transfer, BranchContext $branches, LocalTime $time): Response
    {
        Gate::authorize('inventory.view');
        $branch = $this->branchOf($transfer, $branches);

        $transfer->load(['fromBranch:id,name', 'toBranch:id,name', 'sender:id,name', 'receiver:id,name', 'canceller:id,name', 'lines']);
        $manage = Gate::allows('inventory.manage') && $transfer->status === 'in_transit';

        return Inertia::render('inventory/transfers/show', [
            'transfer' => [
                'id' => $transfer->id,
                'number' => $transfer->number,
                'status' => $transfer->status,
                'status_label' => StockTransfer::STATUSES[$transfer->status],
                'from' => $transfer->fromBranch->name,
                'to' => $transfer->toBranch->name,
                'note' => $transfer->note,
                'sent_by' => $transfer->sender->name,
                'sent_at' => $time->format($transfer->sent_at, $branch),
                'received_by' => $transfer->receiver?->name,
                'received_at' => $time->format($transfer->received_at, $branch),
                'cancelled_by' => $transfer->canceller?->name,
                'cancelled_at' => $time->format($transfer->cancelled_at, $branch),
                'cancel_reason' => $transfer->cancel_reason,
                'value' => $transfer->lines->sum('cost_total'),
                'lines' => $transfer->lines->map(fn (StockTransferLine $line): array => [
                    'id' => $line->id,
                    'name' => $line->item_name,
                    'unit_label' => InventoryItem::UNITS[$line->unit] ?? $line->unit,
                    'quantity' => $line->quantity,
                    'cost_total' => $line->cost_total,
                ]),
            ],
            'can' => [
                'receive' => $manage && $transfer->to_branch_id === $branch->id,
                'cancel' => $manage && $transfer->from_branch_id === $branch->id,
            ],
        ]);
    }

    public function receive(Request $request, StockTransfer $transfer, BranchContext $branches, SettleTransfer $settle): RedirectResponse
    {
        Gate::authorize('inventory.manage');
        $branch = $this->branchOf($transfer, $branches);
        $user = $request->user();
        abort_if($user === null, 403);

        $settle->receive($transfer, $branch->id, $user);
        Inertia::flash('toast', ['type' => 'success', 'message' => "{$transfer->number} diterima; stok bertambah."]);

        return to_route('inventory.transfers.show', $transfer);
    }

    public function cancel(Request $request, StockTransfer $transfer, BranchContext $branches, SettleTransfer $settle): RedirectResponse
    {
        Gate::authorize('inventory.manage');
        $branch = $this->branchOf($transfer, $branches);
        $user = $request->user();
        abort_if($user === null, 403);

        $data = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:200']], [], ['reason' => 'alasan']);
        $settle->cancel($transfer, $branch->id, $user, trim((string) $data['reason']));
        Inertia::flash('toast', ['type' => 'success', 'message' => "{$transfer->number} dibatalkan; stok kembali ke cabang ini."]);

        return to_route('inventory.transfers.show', $transfer);
    }

    /**
     * A transfer is seen from either of its branches.
     */
    private function branchOf(StockTransfer $transfer, BranchContext $branches): Branch
    {
        $branch = $branches->current();
        abort_if($branch === null || ! in_array($branch->id, [$transfer->from_branch_id, $transfer->to_branch_id], true), 404);

        return $branch;
    }
}
