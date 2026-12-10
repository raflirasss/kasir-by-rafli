<?php

namespace App\Modules\Sales\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Sales\Actions\Checkout;
use App\Modules\Sales\Http\Requests\CheckoutRequest;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Support\LocalTime;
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
    public function show(Request $request, BranchContext $branches, LocalTime $time): Response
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
            'branch' => $branch?->only(['id', 'name']),
            'shift' => $session === null ? null : [
                'id' => $session->id,
                'opened_at' => $time->format($session->opened_at, $branch),
                'opening_amount' => $session->opening_amount,
                'expected_cash' => $session->expectedCash(),
                ...$session->summary(),
            ],
            'categories' => $session === null ? [] : Category::query()->orderBy('sort_order')->orderBy('name')->get(['id', 'name']),
            'products' => $session === null ? [] : $this->sellableProducts(),
        ]);
    }

    public function checkout(CheckoutRequest $request, Checkout $checkout, BranchContext $branches): RedirectResponse
    {
        $branch = $branches->current();
        $user = $request->user();

        if ($branch === null || $user === null) {
            throw ValidationException::withMessages(['cart' => 'Tidak ada cabang aktif untuk transaksi ini.']);
        }

        ['order' => $order, 'replayed' => $replayed] = $checkout->handle($user, $branch, $request->payload());

        Inertia::flash('sale', [
            'id' => $order->id,
            'number' => $order->number,
            'grand_total' => $order->grand_total,
            'tendered' => $order->paid_total + $order->change_amount,
            'change' => $order->change_amount,
            'replayed' => $replayed,
        ]);

        return to_route('pos');
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function sellableProducts(): array
    {
        return Product::query()
            ->where('is_active', true)
            ->with(['taxRate', 'variants'])
            ->orderBy('name')
            ->get()
            ->filter(fn (Product $product): bool => $product->variants->isNotEmpty())
            ->map(fn (Product $product): array => [
                'id' => $product->id,
                'name' => $product->name,
                'category_id' => $product->category_id,
                'tax' => $product->taxRate === null ? null : [
                    'name' => $product->taxRate->name,
                    'rate_bp' => $product->taxRate->rate_bp,
                    'inclusive' => $product->taxRate->is_inclusive,
                ],
                'variants' => $product->variants->map(fn (ProductVariant $variant): array => [
                    'id' => $variant->id,
                    'name' => $variant->name,
                    'sku' => $variant->sku,
                    'barcode' => $variant->barcode,
                    'price' => $variant->price,
                ])->all(),
            ])
            ->values()
            ->all();
    }
}
