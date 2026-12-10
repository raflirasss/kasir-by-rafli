<?php

namespace App\Modules\Sales\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Branches\Support\BranchAccess;
use App\Modules\Restaurant\Support\ServiceDetails;
use App\Modules\Sales\Actions\RefundOrder;
use App\Modules\Sales\Actions\VoidOrder;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\OrderItem;
use App\Modules\Sales\Models\OrderItemModifier;
use App\Modules\Sales\Models\Payment;
use App\Modules\Sales\Support\BranchScope;
use App\Modules\Sales\Support\LocalTime;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function index(Request $request, BranchScope $scope, BranchAccess $access, LocalTime $time): Response
    {
        Gate::authorize('viewAny', Order::class);

        $request->validate([
            'date' => ['nullable', 'date_format:Y-m-d'],
            'status' => ['nullable', Rule::in(['open', 'completed', 'voided', 'refunded'])],
            'branch' => ['nullable', 'uuid'],
            'search' => ['nullable', 'string', 'max:40'],
        ]);

        $filters = [
            'date' => $request->string('date')->toString(),
            'status' => $request->string('status')->toString(),
            'branch' => $request->string('branch')->toString(),
            'search' => trim($request->string('search')->toString()),
        ];

        $query = $scope->apply(Order::query())
            ->when($filters['date'] !== '', fn ($q) => $q->whereDate('business_date', $filters['date']))
            ->when($filters['status'] === 'refunded', fn ($q) => $q->where('status', Order::STATUS_COMPLETED)->where('payment_status', Order::PAYMENT_REFUNDED))
            ->when(in_array($filters['status'], ['open', 'completed', 'voided'], true), fn ($q) => $q->where('status', $filters['status']))
            ->when($filters['branch'] !== '', fn ($q) => $q->where('branch_id', $filters['branch']))
            ->when($filters['search'] !== '', fn ($q) => $q->where('number', 'ilike', '%'.addcslashes($filters['search'], '\\%_').'%'));

        // Revenue: completed sales that were not refunded.
        $totals = (clone $query)->where('status', Order::STATUS_COMPLETED)->where('payment_status', Order::PAYMENT_PAID)
            ->selectRaw('count(*) as orders, coalesce(sum(grand_total), 0) as revenue')
            ->toBase()
            ->first();

        $orders = $query
            ->with(['branch:id,name,timezone', 'cashier:id,name'])
            ->latest('completed_at')
            ->latest('id')
            ->paginate(25)
            ->withQueryString()
            ->through(fn (Order $order): array => [
                'id' => $order->id,
                'number' => $order->number,
                'branch' => $order->branch->name,
                'cashier' => $order->cashier_user_id === null ? '—' : $order->cashier->name,
                'completed_at' => $time->format($order->completed_at, $order->branch),
                'status' => $order->status,
                'payment_status' => $order->payment_status,
                'offline' => $order->channel === 'pos_offline',
                'items_count' => $order->items_count,
                'grand_total' => $order->grand_total,
            ]);

        return Inertia::render('orders/index', [
            'orders' => $orders,
            'filters' => $filters,
            'summary' => [
                'orders' => (int) ($totals->orders ?? 0),
                'revenue' => (int) ($totals->revenue ?? 0),
            ],
            'branches' => $access->accessible()->map(fn ($branch): array => ['id' => $branch->id, 'name' => $branch->name])->values(),
        ]);
    }

    public function show(Order $order, LocalTime $time): Response
    {
        Gate::authorize('view', $order);

        return Inertia::render('orders/show', [
            'order' => $this->present($order, $time),
            'can' => [
                'void' => ! $order->isVoided()
                    && Gate::allows('void', $order)
                    && $order->cashSession?->isOpen() === true,
                'refund' => $order->status === Order::STATUS_COMPLETED
                    && $order->payment_status === Order::PAYMENT_PAID
                    && $order->cashSession?->isOpen() !== true
                    && Gate::allows('refund', $order),
            ],
        ]);
    }

    public function receipt(Request $request, Order $order, LocalTime $time, TenantContext $context): Response
    {
        Gate::authorize('view', $order);

        $tenant = $context->requireTenant();

        return Inertia::render('orders/receipt', [
            'order' => $this->present($order, $time),
            'business' => [
                'name' => $tenant->name,
                'phone' => $order->branch->phone ?? $tenant->getAttribute('phone'),
                'address' => $order->branch->address,
                'city' => $order->branch->city,
            ],
            'width' => $request->string('width')->toString() === '80' ? 80 : 58,
            'autoprint' => $request->boolean('print'),
        ]);
    }

    public function refund(Request $request, Order $order, RefundOrder $refund): RedirectResponse
    {
        Gate::authorize('refund', $order);

        $request->validate([
            'reason' => ['required', 'string', 'min:3', 'max:200'],
            'card_reference' => ['nullable', 'string', 'max:40', 'regex:/^[A-Za-z0-9\-]+$/'],
            'restock' => ['boolean'],
        ], attributes: ['reason' => 'alasan', 'card_reference' => 'kode refund EDC']);

        $user = $request->user();
        abort_if($user === null, 403);

        $refund->handle(
            $order,
            $user,
            $request->string('reason')->trim()->toString(),
            $request->filled('card_reference') ? strtoupper($request->string('card_reference')->trim()->toString()) : null,
            $request->boolean('restock'),
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => "Transaksi {$order->number} di-refund."]);

        return to_route('orders.show', $order);
    }

    public function void(Request $request, Order $order, VoidOrder $void): RedirectResponse
    {
        Gate::authorize('void', $order);

        $request->validate([
            'reason' => ['required', 'string', 'min:3', 'max:200'],
        ], attributes: ['reason' => 'alasan']);

        $user = $request->user();
        abort_if($user === null, 403);

        $void->handle($order, $user, $request->string('reason')->trim()->toString());

        Inertia::flash('toast', ['type' => 'success', 'message' => "Transaksi {$order->number} dibatalkan."]);

        return to_route('orders.show', $order);
    }

    /**
     * @return array<string, mixed>
     */
    private function present(Order $order, LocalTime $time): array
    {
        $order->load(['branch', 'cashier:id,name', 'voidedBy:id,name', 'items.modifiers', 'payments', 'cashSession', 'refund.refundedBy:id,name']);

        return [
            'id' => $order->id,
            'number' => $order->number,
            'branch' => $order->branch->name,
            'cashier' => $order->cashier_user_id === null ? '—' : $order->cashier->name,
            'completed_at' => $time->format($order->completed_at, $order->branch),
            'status' => $order->status,
            'payment_status' => $order->payment_status,
            'offline' => $order->channel === 'pos_offline',
            'service_type' => $order->service_type,
            'service_label' => ServiceDetails::TYPES[$order->service_type] ?? $order->service_type,
            'table_name' => $order->table_name,
            'queue_number' => $order->queue_number,
            'customer_name' => $order->customer_name,
            'synced_at' => $time->format($order->synced_at, $order->branch),
            'adjustment_total' => $order->adjustment_total,
            'subtotal' => $order->subtotal,
            'tax_total' => $order->tax_total,
            'discount_total' => $order->discount_total,
            'discount_name' => $order->discount_name,
            'service_charge_total' => $order->service_charge_total,
            'service_charge_bp' => $order->service_charge_bp,
            'grand_total' => $order->grand_total,
            'paid_total' => $order->paid_total,
            'change_amount' => $order->change_amount,
            'voided_at' => $time->format($order->voided_at, $order->branch),
            'voided_by' => $order->voidedBy?->name,
            'void_reason' => $order->void_reason,
            'refund' => $order->refund === null ? null : [
                'at' => $time->format($order->refund->created_at, $order->branch),
                'by' => $order->refund->refundedBy->name,
                'reason' => $order->refund->reason,
                'cash_amount' => $order->refund->cash_amount,
                'card_amount' => $order->refund->card_amount,
                'card_reference' => $order->refund->card_reference,
                'restocked' => $order->refund->restocked,
            ],
            'items' => $order->items->map(fn (OrderItem $item): array => [
                'id' => $item->id,
                'name' => $item->displayName(),
                'sku' => $item->sku,
                'quantity' => $item->quantity,
                'unit_price' => $item->unit_price,
                'tax_name' => $item->tax_name,
                'tax_rate_bp' => $item->tax_rate_bp,
                'tax_inclusive' => $item->tax_inclusive,
                'line_subtotal' => $item->line_subtotal,
                'tax_amount' => $item->tax_amount,
                'line_total' => $item->line_total,
                'note' => $item->note,
                'modifiers' => $item->modifiers->map(fn (OrderItemModifier $modifier): array => [
                    'name' => $modifier->option_name,
                    'price_delta' => $modifier->price_delta,
                ])->all(),
            ])->all(),
            'payments' => $order->payments->map(fn (Payment $payment): array => [
                'id' => $payment->id,
                'method' => $payment->method,
                'status' => $payment->status,
                'amount' => $payment->amount,
                'tendered' => $payment->tendered,
                'change' => $payment->change_amount,
                'reference' => $payment->reference,
            ])->all(),
        ];
    }
}
