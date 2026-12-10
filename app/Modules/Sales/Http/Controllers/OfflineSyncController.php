<?php

namespace App\Modules\Sales\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\Sales\Actions\ResolveOfflineConflict;
use App\Modules\Sales\Actions\SyncOfflineSale;
use App\Modules\Sales\Http\Requests\SyncSalesRequest;
use App\Modules\Sales\Models\OfflineSaleConflict;
use App\Modules\Sales\Support\BranchScope;
use App\Modules\Sales\Support\LocalTime;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Offline sales: the sync endpoint used by the cashier screen when the
 * connection is back, and the conflict review for managers.
 */
class OfflineSyncController extends Controller
{
    public function sync(SyncSalesRequest $request, SyncOfflineSale $sync): JsonResponse
    {
        $user = $request->user();
        abort_if($user === null, 403);

        $results = [];

        foreach ($request->sales() as $sale) {
            $results[] = $sync->handle($user, $sale);
        }

        return response()->json(['results' => $results]);
    }

    public function index(Request $request, BranchScope $scope, LocalTime $time): Response
    {
        Gate::authorize('offline.resolve');

        $status = $request->string('status')->toString() === 'resolved' ? 'resolved' : 'pending';

        $conflicts = $scope->apply(OfflineSaleConflict::query())
            ->when($status === 'pending', fn ($q) => $q->where('status', OfflineSaleConflict::PENDING))
            ->when($status === 'resolved', fn ($q) => $q->where('status', '!=', OfflineSaleConflict::PENDING))
            ->with(['branch:id,name,timezone', 'cashier:id,name', 'resolvedBy:id,name', 'order:id,number', 'cashSession:id,closed_at'])
            ->latest('created_at')
            ->latest('id')
            ->paginate(25)
            ->withQueryString()
            ->through(fn (OfflineSaleConflict $conflict): array => [
                'id' => $conflict->id,
                'branch' => $conflict->branch->name,
                'cashier' => $conflict->cashier->name,
                'sold_at' => $time->format($conflict->sold_at, $conflict->branch),
                'reason' => $conflict->reason,
                'reason_label' => OfflineSaleConflict::REASONS[$conflict->reason] ?? $conflict->reason,
                'message' => $conflict->message,
                'device_total' => $conflict->device_total,
                'server_total' => $conflict->server_total,
                'items' => array_sum(array_column(is_array($conflict->payload['items'] ?? null) ? $conflict->payload['items'] : [], 'quantity')),
                'status' => $conflict->status,
                'resolved_by' => $conflict->resolvedBy?->name,
                'resolved_at' => $time->format($conflict->resolved_at, $conflict->branch),
                'resolution_note' => $conflict->resolution_note,
                'order' => $conflict->order === null ? null : ['id' => $conflict->order->id, 'number' => $conflict->order->number],
                'can_accept' => $conflict->isAcceptable() && $conflict->cashSession->closed_at === null,
            ]);

        return Inertia::render('pos/conflicts', [
            'conflicts' => $conflicts,
            'status' => $status,
        ]);
    }

    public function accept(Request $request, OfflineSaleConflict $conflict, ResolveOfflineConflict $resolve, BranchScope $scope): RedirectResponse
    {
        $user = $this->authorizeFor($request, $conflict, $scope);

        $request->validate(['note' => ['nullable', 'string', 'max:500']]);
        $note = trim($request->string('note')->toString());

        $resolve->accept($conflict, $user, $note === '' ? null : $note);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Transaksi offline diterima.']);

        return to_route('offline-conflicts.index');
    }

    public function reject(Request $request, OfflineSaleConflict $conflict, ResolveOfflineConflict $resolve, BranchScope $scope): RedirectResponse
    {
        $user = $this->authorizeFor($request, $conflict, $scope);

        $request->validate(['note' => ['required', 'string', 'min:5', 'max:500']], attributes: ['note' => 'catatan']);

        $resolve->reject($conflict, $user, $request->string('note')->trim()->toString());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Transaksi offline ditolak dan dicatat.']);

        return to_route('offline-conflicts.index');
    }

    private function authorizeFor(Request $request, OfflineSaleConflict $conflict, BranchScope $scope): User
    {
        Gate::authorize('offline.resolve');
        abort_unless($scope->allows($conflict->branch_id), 403);

        $user = $request->user();
        abort_if($user === null, 403);

        return $user;
    }
}
