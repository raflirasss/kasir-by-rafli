<?php

namespace App\Modules\Inventory\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Inventory\Actions\CreatePurchaseOrder;
use App\Modules\Inventory\Actions\EndPurchaseOrder;
use App\Modules\Inventory\Actions\ReceiveGoods;
use App\Modules\Inventory\Http\Requests\SaveInventoryItemRequest;
use App\Modules\Inventory\Models\GoodsReceipt;
use App\Modules\Inventory\Models\GoodsReceiptLine;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Inventory\Models\PurchaseOrder;
use App\Modules\Inventory\Models\PurchaseOrderLine;
use App\Modules\Inventory\Models\StockBalance;
use App\Modules\Inventory\Models\Supplier;
use App\Modules\Sales\Support\LocalTime;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Purchase orders of the current branch and the goods received against them.
 */
class PurchaseOrderController extends Controller
{
    public const MAX_LINE_COST = 10_000_000_000;

    public function index(Request $request, BranchContext $branches, LocalTime $time): Response
    {
        Gate::authorize('purchasing.manage');

        $branch = $branches->current();
        $status = $request->string('status')->toString();
        $status = $status === 'all' || array_key_exists($status, PurchaseOrder::STATUSES) ? $status : 'open';

        $orders = PurchaseOrder::query()
            ->where('branch_id', $branch?->id)
            ->when($status === 'open', fn ($q) => $q->whereIn('status', ['ordered', 'partial']))
            ->when(array_key_exists($status, PurchaseOrder::STATUSES), fn ($q) => $q->where('status', $status))
            ->with('supplier:id,name')
            ->withCount('lines')
            ->latest('ordered_at')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (PurchaseOrder $order): array => [
                'id' => $order->id,
                'number' => $order->number,
                'supplier' => $order->supplier->name,
                'status' => $order->status,
                'status_label' => PurchaseOrder::STATUSES[$order->status],
                'total' => $order->total,
                'lines' => $order->getAttribute('lines_count'),
                'ordered_at' => $time->format($order->ordered_at, $branch),
            ]);

        return Inertia::render('inventory/purchases/index', [
            'branch' => $branch?->only(['id', 'name']),
            'orders' => $orders,
            'filters' => ['status' => $status],
            'statuses' => PurchaseOrder::STATUSES,
        ]);
    }

    public function create(BranchContext $branches): Response
    {
        Gate::authorize('purchasing.manage');

        $branch = $branches->current();
        $averages = $branch === null ? collect() : StockBalance::query()->where('branch_id', $branch->id)->pluck('avg_cost', 'inventory_item_id');

        return Inertia::render('inventory/purchases/create', [
            'branch' => $branch?->only(['id', 'name']),
            'suppliers' => Supplier::query()->orderBy('name')->get(['id', 'name']),
            'items' => InventoryItem::query()->with('variant.product:id,name')->orderBy('name')->get()
                ->map(fn (InventoryItem $item): array => [
                    ...InventoryController::present($item),
                    'avg_cost' => (float) ($averages->get($item->id) ?? 0),
                ]),
        ]);
    }

    public function store(Request $request, BranchContext $branches, CreatePurchaseOrder $create): RedirectResponse
    {
        Gate::authorize('purchasing.manage');

        $branch = $branches->current();
        $user = $request->user();
        abort_if($branch === null || $user === null, 403);

        $data = $request->validate([
            'supplier_id' => ['required', 'uuid'],
            'lines' => ['required', 'array', 'min:1', 'max:100'],
            'lines.*.inventory_item_id' => ['required', 'uuid', 'distinct'],
            'lines.*.quantity' => ['required', 'string', 'regex:'.SaveInventoryItemRequest::QUANTITY, 'not_regex:/^0+(\.0+)?$/'],
            'lines.*.total_cost' => ['required', 'integer', 'min:0', 'max:'.self::MAX_LINE_COST],
            'note' => ['nullable', 'string', 'max:500'],
            'receive_now' => ['boolean'],
        ], [
            'lines.*.quantity.regex' => 'Isi angka, maksimal 3 angka di belakang koma.',
            'lines.*.quantity.not_regex' => 'Jumlah harus lebih dari nol.',
            'lines.*.inventory_item_id.distinct' => 'Barang yang sama dipilih dua kali.',
        ], ['supplier_id' => 'supplier', 'lines' => 'barang', 'lines.*.total_cost' => 'harga']);

        $supplier = Supplier::query()->whereKey((string) $data['supplier_id'])->first();

        if ($supplier === null) {
            return back()->withErrors(['supplier_id' => 'Pilih supplier.']);
        }

        $lines = [];

        foreach ($data['lines'] as $line) {
            $lines[] = [
                'inventory_item_id' => (string) $line['inventory_item_id'],
                'quantity' => (string) $line['quantity'],
                'total_cost' => (int) $line['total_cost'],
            ];
        }

        $note = trim((string) ($data['note'] ?? ''));
        $order = $create->handle($branch->id, $supplier, $lines, $note === '' ? null : $note, (bool) ($data['receive_now'] ?? false), $user);

        Inertia::flash('toast', ['type' => 'success', 'message' => $order->status === 'received'
            ? "{$order->number} dibuat dan barang masuk stok."
            : "{$order->number} dibuat."]);

        return to_route('inventory.purchases.show', $order);
    }

    public function show(PurchaseOrder $order, BranchContext $branches, LocalTime $time): Response
    {
        Gate::authorize('purchasing.manage');
        $branch = $this->branchOf($order, $branches);

        $order->load(['supplier', 'creator:id,name', 'lines', 'receipts.user:id,name', 'receipts.lines']);
        $orderLines = $order->lines->keyBy('id');

        return Inertia::render('inventory/purchases/show', [
            'order' => [
                'id' => $order->id,
                'number' => $order->number,
                'status' => $order->status,
                'status_label' => PurchaseOrder::STATUSES[$order->status],
                'open' => $order->isOpen(),
                'supplier' => $order->supplier->only(['id', 'name', 'contact_name', 'phone']),
                'total' => $order->total,
                'note' => $order->note,
                'created_by' => $order->creator->name,
                'ordered_at' => $time->format($order->ordered_at, $branch),
                'completed_at' => $time->format($order->completed_at, $branch),
                'cancelled_at' => $time->format($order->cancelled_at, $branch),
                'cancel_reason' => $order->cancel_reason,
                'lines' => $order->lines->map(fn (PurchaseOrderLine $line): array => [
                    'id' => $line->id,
                    'name' => $line->item_name,
                    'unit_label' => InventoryItem::UNITS[$line->unit] ?? $line->unit,
                    'quantity' => $line->quantity,
                    'total_cost' => $line->total_cost,
                    'received_quantity' => $line->received_quantity,
                    'received_cost' => $line->received_cost,
                    'remaining' => $line->remaining(),
                ]),
                'receipts' => $order->receipts->map(fn (GoodsReceipt $receipt): array => [
                    'id' => $receipt->id,
                    'at' => $time->format($receipt->created_at, $branch),
                    'user' => $receipt->user->name,
                    'note' => $receipt->note,
                    'value' => $receipt->lines->sum('cost_total'),
                    'lines' => $receipt->lines->map(function (GoodsReceiptLine $line) use ($orderLines): array {
                        $ordered = $orderLines->get($line->purchase_order_line_id);

                        return [
                            'name' => $ordered?->item_name,
                            'unit_label' => $ordered === null ? '' : (InventoryItem::UNITS[$ordered->unit] ?? $ordered->unit),
                            'quantity' => $line->quantity,
                        ];
                    }),
                ]),
            ],
        ]);
    }

    public function receive(Request $request, PurchaseOrder $order, BranchContext $branches, ReceiveGoods $receive): RedirectResponse
    {
        Gate::authorize('purchasing.manage');
        $branch = $this->branchOf($order, $branches);
        $user = $request->user();
        abort_if($user === null, 403);

        $data = $request->validate([
            'lines' => ['required', 'array', 'min:1', 'max:100'],
            'lines.*.purchase_order_line_id' => ['required', 'uuid', 'distinct'],
            'lines.*.quantity' => ['required', 'string', 'regex:'.SaveInventoryItemRequest::QUANTITY],
            'note' => ['nullable', 'string', 'max:500'],
        ], ['lines.*.quantity.regex' => 'Isi angka, maksimal 3 angka di belakang koma.']);

        $quantities = [];

        foreach ($data['lines'] as $line) {
            $quantities[(string) $line['purchase_order_line_id']] = (string) $line['quantity'];
        }

        $note = trim((string) ($data['note'] ?? ''));
        $receive->handle($order, $branch->id, $quantities, $note === '' ? null : $note, $user);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Penerimaan barang dicatat; stok bertambah.']);

        return to_route('inventory.purchases.show', $order);
    }

    public function end(Request $request, PurchaseOrder $order, BranchContext $branches, EndPurchaseOrder $end): RedirectResponse
    {
        Gate::authorize('purchasing.manage');
        $branch = $this->branchOf($order, $branches);

        $data = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:200']], [], ['reason' => 'alasan']);
        $order = $end->handle($order, $branch->id, trim((string) $data['reason']));

        Inertia::flash('toast', ['type' => 'success', 'message' => $order->status === 'cancelled'
            ? "{$order->number} dibatalkan."
            : "{$order->number} ditutup; sisa barang tidak ditunggu lagi."]);

        return to_route('inventory.purchases.show', $order);
    }

    /**
     * Orders are handled from their own branch.
     */
    private function branchOf(PurchaseOrder $order, BranchContext $branches): Branch
    {
        $branch = $branches->current();
        abort_if($branch === null || $branch->id !== $order->branch_id, 404);

        return $branch;
    }
}
