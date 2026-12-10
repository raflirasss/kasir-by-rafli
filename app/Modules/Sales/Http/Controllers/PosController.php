<?php

namespace App\Modules\Sales\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Discount;
use App\Modules\Catalog\Support\SellableProducts;
use App\Modules\Customers\Support\Loyalty;
use App\Modules\Restaurant\Models\DiningTable;
use App\Modules\Sales\Actions\Checkout;
use App\Modules\Sales\Http\Requests\CheckoutRequest;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\HeldCart;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\Payment;
use App\Modules\Sales\Support\CartPricer;
use App\Modules\Sales\Support\LocalTime;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The cashier screen for the member's current branch.
 */
class PosController extends Controller
{
    public function show(Request $request, BranchContext $branches, LocalTime $time, CartPricer $pricer, Loyalty $loyalty): Response
    {
        Gate::authorize('pos.use');

        $branch = $branches->current();
        $user = $request->user();

        $session = $branch === null || $user === null ? null : CashSession::query()
            ->where('branch_id', $branch->id)
            ->where('opened_by_user_id', $user->id)
            ->whereNull('closed_at')
            ->first();

        return Inertia::render('pos/index', [
            'branch' => $branch?->only(['id', 'name', 'service_charge_bp', 'queue_enabled']),
            'tables' => $session === null ? [] : DiningTable::query()
                ->where('branch_id', $branch->id)
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get(['id', 'name', 'area']),
            'shift' => $session === null ? null : [
                'id' => $session->id,
                'opened_at' => $time->format($session->opened_at, $branch),
                'opening_amount' => $session->opening_amount,
                'expected_cash' => $session->expectedCash(),
                ...$session->summary(),
            ],
            'categories' => $session === null ? [] : Category::query()->orderBy('sort_order')->orderBy('name')->get(['id', 'name']),
            'products' => $session === null ? [] : SellableProducts::for($branch),
            'discounts' => $session === null || ! $user->can('discount.apply') ? [] : $this->availableDiscounts(),
            'held' => $session === null ? [] : $this->heldCarts($branch->id, $pricer, $time, $branch),
            'loyalty' => [
                'enabled' => $loyalty->enabled(),
                'point_value' => $loyalty->program()->loyalty_point_value,
                'spend_per_point' => $loyalty->program()->loyalty_spend_per_point,
            ],
            'open_orders' => $branch === null ? ['bills' => 0, 'waiting' => 0] : [
                'bills' => Order::query()->where('branch_id', $branch->id)->where('status', Order::STATUS_OPEN)->whereNotNull('confirmed_at')->count(),
                'waiting' => Order::query()->where('branch_id', $branch->id)->where('status', Order::STATUS_OPEN)->whereNull('confirmed_at')->count(),
            ],
        ]);
    }

    public function checkout(CheckoutRequest $request, Checkout $checkout, BranchContext $branches, Loyalty $loyalty): RedirectResponse
    {
        $branch = $branches->current();
        $user = $request->user();

        if ($branch === null || $user === null) {
            throw ValidationException::withMessages(['cart' => 'Tidak ada cabang aktif untuk transaksi ini.']);
        }

        ['order' => $order, 'replayed' => $replayed] = $checkout->handle($user, $branch, $request->payload(), null, $request->service());

        $payments = Payment::query()->where('order_id', $order->id)->get();

        Inertia::flash('sale', [
            'id' => $order->id,
            'number' => $order->number,
            'grand_total' => $order->grand_total,
            'tendered' => (int) $payments->where('method', Payment::CASH)->sum('tendered'),
            'card' => (int) $payments->where('method', Payment::CARD)->sum('amount'),
            'change' => $order->change_amount,
            'replayed' => $replayed,
            'queue_number' => $order->queue_number,
            'table_name' => $order->table_name,
            'loyalty' => $loyalty->receipt($order),
        ]);

        return to_route('pos');
    }

    /**
     * Discounts usable right now.
     *
     * @return list<array{id: string, label: string, type: string, value: int, min_subtotal: int}>
     */
    private function availableDiscounts(): array
    {
        $now = CarbonImmutable::now();
        $discounts = [];

        foreach (Discount::query()->where('is_active', true)->orderBy('name')->get() as $discount) {
            if ($discount->isAvailableAt($now)) {
                $discounts[] = [
                    'id' => $discount->id,
                    'label' => $discount->label(),
                    'type' => $discount->type,
                    'value' => $discount->value,
                    'min_subtotal' => $discount->min_subtotal,
                ];
            }
        }

        return $discounts;
    }

    /**
     * Carts held at this branch, newest first, with a total at today's prices
     * (null when an item can no longer be sold).
     *
     * @return list<array<string, mixed>>
     */
    private function heldCarts(string $branchId, CartPricer $pricer, LocalTime $time, Branch $branch): array
    {
        $carts = [];

        foreach (HeldCart::query()->where('branch_id', $branchId)->with('heldBy:id,name')->latest()->latest('id')->get() as $cart) {

            $carts[] = [
                'id' => $cart->id,
                'label' => $cart->label,
                'held_by' => $cart->heldBy->name,
                'held_at' => $time->format($cart->created_at, $branch, 'H.i'),
                'items_count' => array_sum(array_column($cart->items, 'quantity')),
                'total' => $pricer->estimate($cart->items, $branch),
            ];
        }

        return $carts;
    }
}
