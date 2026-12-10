<?php

namespace App\Modules\Sales\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Customers\Support\Loyalty;
use App\Modules\Restaurant\Actions\ConfirmQrOrder;
use App\Modules\Restaurant\Models\KitchenTicket;
use App\Modules\Restaurant\Support\ServiceDetails;
use App\Modules\Sales\Actions\CancelOpenOrder;
use App\Modules\Sales\Actions\Checkout;
use App\Modules\Sales\Actions\SettleOrder;
use App\Modules\Sales\Http\Requests\CheckoutRequest;
use App\Modules\Sales\Http\Requests\OpenBillRequest;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\Payment;
use App\Modules\Sales\Support\LocalTime;
use App\Modules\Sales\Support\OrderLines;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Orders placed now and paid later at the current branch: bills opened at
 * the till and orders guests placed from a table's QR code.
 */
class OpenOrderController extends Controller
{
    public function index(Request $request, BranchContext $branches, LocalTime $time): Response
    {
        Gate::authorize('pos.use');
        $branch = $this->branch($branches);
        $user = $request->user();

        $orders = Order::query()
            ->where('branch_id', $branch->id)
            ->where('status', Order::STATUS_OPEN)
            ->with(['items.modifiers', 'kitchenTicket', 'placedBy:id,name'])
            ->orderBy('created_at')
            ->get();

        return Inertia::render('orders/open', [
            'branch' => $branch->only(['id', 'name']),
            'has_shift' => $user !== null && CashSession::query()
                ->where('branch_id', $branch->id)
                ->where('opened_by_user_id', $user->id)
                ->whereNull('closed_at')
                ->exists(),
            'can' => ['cancel' => $user?->can('order.void') ?? false],
            'orders' => $orders->map(fn (Order $order): array => [
                'id' => $order->id,
                'number' => $order->number,
                'channel' => $order->channel,
                'confirmed' => $order->confirmed_at !== null,
                'service_label' => ServiceDetails::TYPES[$order->service_type] ?? $order->service_type,
                'table_name' => $order->table_name,
                'customer_name' => $order->customer_name,
                'queue_number' => $order->queue_number,
                'placed_by' => $order->placedBy?->name,
                'placed_at' => $time->format($order->created_at, $branch, 'H.i'),
                'created_at' => $order->created_at->toIso8601String(),
                'grand_total' => $order->grand_total,
                'kitchen' => $order->kitchenTicket === null ? null : (KitchenTicket::STATUSES[$order->kitchenTicket->status] ?? $order->kitchenTicket->status),
                'items' => OrderLines::of($order),
            ])->values(),
            'now' => CarbonImmutable::now()->toIso8601String(),
        ]);
    }

    /**
     * The till's cart saved as a bill: it goes to the kitchen now and is
     * paid from the open orders list.
     */
    public function store(OpenBillRequest $request, Checkout $checkout, BranchContext $branches): RedirectResponse
    {
        $branch = $this->branch($branches);
        $payload = $request->payload();

        ['order' => $order] = $checkout->open($request->user(), $branch, [
            'client_uuid' => $payload['client_uuid'],
            'expected_total' => $payload['expected_total'],
            'discount_id' => $payload['discount_id'],
            'items' => $payload['items'],
        ], $request->service());

        Inertia::flash('sale', [
            'id' => $order->id,
            'number' => $order->number,
            'grand_total' => $order->grand_total,
            'tendered' => 0,
            'card' => 0,
            'change' => 0,
            'replayed' => false,
            'queue_number' => $order->queue_number,
            'table_name' => $order->table_name,
            'open' => true,
        ]);

        return to_route('pos');
    }

    public function settle(Request $request, Order $order, SettleOrder $settle, BranchContext $branches): RedirectResponse
    {
        Gate::authorize('pos.use');
        $branch = $this->branch($branches);
        abort_if($order->branch_id !== $branch->id, 404);

        $data = $request->validate([
            'tendered' => ['required', 'integer', 'min:0', 'max:'.CheckoutRequest::MAX_TENDERED],
            'card_amount' => ['nullable', 'integer', 'min:0', 'max:'.CheckoutRequest::MAX_TENDERED],
            'card_reference' => ['nullable', 'string', 'max:40', 'regex:/^[A-Za-z0-9\-]+$/'],
            'customer_id' => ['nullable', 'uuid'],
            'points' => ['nullable', 'integer', 'min:0', 'max:10000000'],
        ], [], ['tendered' => 'uang diterima', 'card_reference' => 'kode approval', 'points' => 'poin']);

        $reference = trim((string) ($data['card_reference'] ?? ''));
        $paid = $settle->handle(
            $order, $request->user(), $branch, (int) $data['tendered'], (int) ($data['card_amount'] ?? 0), $reference === '' ? null : strtoupper($reference),
            isset($data['customer_id']) ? strtolower((string) $data['customer_id']) : null, (int) ($data['points'] ?? 0),
        );
        $payments = Payment::query()->where('order_id', $paid->id)->get();

        Inertia::flash('sale', [
            'id' => $paid->id,
            'number' => $paid->number,
            'grand_total' => $paid->grand_total,
            'tendered' => (int) $payments->where('method', Payment::CASH)->sum('tendered'),
            'card' => (int) $payments->where('method', Payment::CARD)->sum('amount'),
            'change' => $paid->change_amount,
            'replayed' => false,
            'queue_number' => $paid->queue_number,
            'table_name' => $paid->table_name,
            'loyalty' => app(Loyalty::class)->receipt($paid),
        ]);

        return back();
    }

    public function confirm(Request $request, Order $order, ConfirmQrOrder $confirm, BranchContext $branches): RedirectResponse
    {
        Gate::authorize('pos.use');
        $branch = $this->branch($branches);
        abort_if($order->branch_id !== $branch->id, 404);

        $confirmed = $confirm->handle($order, $request->user(), $branch);

        Inertia::flash('toast', ['type' => 'success', 'message' => $confirmed->queue_number === null
            ? "Pesanan meja {$confirmed->table_name} diterima."
            : "Pesanan meja {$confirmed->table_name} diterima, antrian {$confirmed->queue_number}."]);

        return back();
    }

    /**
     * Rejecting a guest's QR order is part of serving (`pos.use`); cancelling
     * a bill the kitchen may already be working on needs `order.void`.
     */
    public function cancel(Request $request, Order $order, CancelOpenOrder $cancel, BranchContext $branches): RedirectResponse
    {
        Gate::authorize('pos.use');
        $branch = $this->branch($branches);
        abort_if($order->branch_id !== $branch->id, 404);

        if ($order->confirmed_at !== null) {
            Gate::authorize('order.void');
        }

        $reason = (string) $request->validate(['reason' => ['required', 'string', 'min:3', 'max:200']], [], ['reason' => 'alasan'])['reason'];

        $cancelled = $cancel->handle($order, $request->user(), $branch, trim($reason));

        Inertia::flash('toast', ['type' => 'success', 'message' => "Pesanan {$cancelled->number} dibatalkan."]);

        return back();
    }

    private function branch(BranchContext $branches): Branch
    {
        $branch = $branches->current();
        abort_if($branch === null, 403);

        return $branch;
    }
}
