<?php

namespace App\Modules\Sales\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Sales\Http\Requests\HoldCartRequest;
use App\Modules\Sales\Models\HeldCart;
use App\Modules\Sales\Support\BranchScope;
use App\Modules\Sales\Support\CartPricer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/**
 * Hold ("tahan") and resume carts at the till. Held carts belong to the
 * branch, so the next cashier can finish them.
 */
class HeldCartController extends Controller
{
    public function store(HoldCartRequest $request, BranchContext $branches, CartPricer $pricer): RedirectResponse
    {
        $branch = $branches->current();
        $user = $request->user();

        if ($branch === null || $user === null) {
            throw ValidationException::withMessages(['cart' => 'Tidak ada cabang aktif.']);
        }

        $data = $request->payload();

        // Refuses unsellable items and invalid modifier choices.
        $pricer->quote($data['items'], $branch);

        if (HeldCart::query()->where('branch_id', $branch->id)->count() >= HeldCart::MAX_PER_BRANCH) {
            throw ValidationException::withMessages(['cart' => 'Terlalu banyak keranjang ditahan di cabang ini. Selesaikan atau hapus yang lama.']);
        }

        $cart = new HeldCart;
        $cart->branch_id = $branch->id;
        $cart->label = $data['label'];
        $cart->items = $data['items'];
        $cart->held_by_user_id = $user->id;
        $cart->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Keranjang ditahan.']);

        return to_route('pos');
    }

    /**
     * Take the cart back into the register. The row is locked and deleted in
     * one transaction, so two cashiers cannot both resume it.
     */
    public function resume(Request $request, HeldCart $heldCart, BranchContext $branches): RedirectResponse
    {
        Gate::authorize('pos.use');

        if ($heldCart->branch_id !== $branches->currentId()) {
            throw ValidationException::withMessages(['cart' => 'Keranjang ini ditahan di cabang lain.']);
        }

        $cart = DB::transaction(function () use ($heldCart): HeldCart {
            $locked = HeldCart::query()->whereKey($heldCart->id)->lockForUpdate()->first();

            if ($locked === null) {
                throw ValidationException::withMessages(['cart' => 'Keranjang ini sudah dilanjutkan oleh kasir lain.']);
            }

            $locked->delete();

            return $locked;
        });

        Inertia::flash('resumed', ['label' => $cart->label, 'items' => $cart->items]);

        return to_route('pos');
    }

    public function destroy(HeldCart $heldCart, BranchScope $scope, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('pos.use');
        abort_unless($scope->allows($heldCart->branch_id), 403);

        $heldCart->delete();

        $audit->record('cart.discarded', $heldCart, [
            'name' => $heldCart->label,
            'items' => count($heldCart->items),
        ], $heldCart->branch_id);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Keranjang ditahan dihapus.']);

        return to_route('pos');
    }
}
