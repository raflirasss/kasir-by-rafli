<?php

namespace App\Modules\Sales\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Sales\Actions\CloseCashSession;
use App\Modules\Sales\Actions\OpenCashSession;
use App\Modules\Sales\Actions\RecordCashMovement;
use App\Modules\Sales\Http\Requests\CheckoutRequest;
use App\Modules\Sales\Models\CashMovement;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Support\BranchScope;
use App\Modules\Sales\Support\LocalTime;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ShiftController extends Controller
{
    public function index(Request $request, BranchScope $scope, LocalTime $time): Response
    {
        Gate::authorize('viewAny', CashSession::class);

        $user = $request->user();
        $seesAll = $user?->can('shift.view') ?? false;

        $sessions = $scope->apply(CashSession::query())
            ->when(! $seesAll, fn ($query) => $query->where('opened_by_user_id', $user?->id))
            ->with(['branch:id,name,timezone', 'openedBy:id,name'])
            ->latest('opened_at')
            ->latest('id')
            ->paginate(20)
            ->through(fn (CashSession $session): array => [
                'id' => $session->id,
                'branch' => $session->branch->name,
                'cashier' => $session->openedBy->name,
                'opened_at' => $time->format($session->opened_at, $session->branch),
                'closed_at' => $time->format($session->closed_at, $session->branch),
                'opening_amount' => $session->opening_amount,
                'expected_amount' => $session->expected_amount,
                'counted_amount' => $session->counted_amount,
            ]);

        return Inertia::render('shifts/index', [
            'sessions' => $sessions,
            'seesAll' => $seesAll,
        ]);
    }

    public function show(Request $request, CashSession $session, LocalTime $time): Response
    {
        Gate::authorize('view', $session);

        $session->load(['branch:id,name,timezone', 'openedBy:id,name', 'closedBy:id,name']);

        $movements = CashMovement::query()
            ->where('cash_session_id', $session->id)
            ->with(['user:id,name', 'order:id,number'])
            ->orderBy('created_at')
            ->orderBy('id')
            ->get()
            ->map(fn (CashMovement $movement): array => [
                'id' => $movement->id,
                'type' => $movement->type,
                'amount' => $movement->amount,
                'reason' => $movement->reason,
                'order_id' => $movement->order_id,
                'order_number' => $movement->order?->number,
                'user' => $movement->user->name,
                'at' => $time->format($movement->created_at, $session->branch, 'H.i'),
            ]);

        return Inertia::render('shifts/show', [
            'session' => [
                'id' => $session->id,
                'branch' => $session->branch->name,
                'cashier' => $session->openedBy->name,
                'closed_by' => $session->closedBy?->name,
                'opened_at' => $time->format($session->opened_at, $session->branch),
                'closed_at' => $time->format($session->closed_at, $session->branch),
                'is_open' => $session->isOpen(),
                'opening_amount' => $session->opening_amount,
                // While open, the expected amount is shown only to someone
                // who may see all shifts: the cashier counts blind.
                'expected_amount' => $session->isOpen()
                    ? ($request->user()?->can('shift.view') ? $session->expectedCash() : null)
                    : $session->expected_amount,
                'counted_amount' => $session->counted_amount,
                'closing_note' => $session->closing_note,
                'card_settlement_amount' => $session->card_settlement_amount,
                'opened_by_me' => $session->opened_by_user_id === $request->user()?->id,
                'voided_orders' => Order::query()->where('cash_session_id', $session->id)->where('status', Order::STATUS_VOIDED)->count(),
                ...$session->summary(),
            ],
            'movements' => $movements,
            'can' => [
                'operate' => $session->isOpen() && Gate::allows('operate', $session),
                'close' => $session->isOpen() && Gate::allows('close', $session),
            ],
        ]);
    }

    public function store(Request $request, OpenCashSession $open, BranchContext $branches): RedirectResponse
    {
        Gate::authorize('pos.use');

        $request->validate([
            'opening_amount' => ['required', 'integer', 'min:0', 'max:'.CheckoutRequest::MAX_TENDERED],
        ], attributes: ['opening_amount' => 'modal awal']);

        $branch = $branches->current();
        $user = $request->user();

        if ($branch === null || $user === null) {
            throw ValidationException::withMessages(['opening_amount' => 'Tidak ada cabang aktif.']);
        }

        $open->handle($user, $branch, $request->integer('opening_amount'));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Shift dibuka. Selamat bekerja!']);

        return to_route('pos');
    }

    public function movement(Request $request, CashSession $session, RecordCashMovement $record): RedirectResponse
    {
        Gate::authorize('operate', $session);

        $request->validate([
            'type' => ['required', Rule::in(['cash_in', 'cash_out'])],
            'amount' => ['required', 'integer', 'min:1', 'max:'.CheckoutRequest::MAX_TENDERED],
            'reason' => ['required', 'string', 'min:3', 'max:200'],
        ], attributes: ['amount' => 'jumlah', 'reason' => 'alasan']);

        /** @var 'cash_in'|'cash_out' $type */
        $type = $request->string('type')->toString();
        $user = $request->user();
        abort_if($user === null, 403);

        $record->handle($session, $user, $type, $request->integer('amount'), $request->string('reason')->trim()->toString());

        Inertia::flash('toast', ['type' => 'success', 'message' => $type === 'cash_in' ? 'Kas masuk dicatat.' : 'Kas keluar dicatat.']);

        return back();
    }

    public function close(Request $request, CashSession $session, CloseCashSession $close): RedirectResponse
    {
        Gate::authorize('close', $session);

        $request->validate([
            'card_settlement_amount' => ['nullable', 'integer', 'min:0', 'max:'.CheckoutRequest::MAX_TENDERED * 10],
            'counted_amount' => ['required', 'integer', 'min:0', 'max:'.CheckoutRequest::MAX_TENDERED * 10],
            'note' => ['nullable', 'string', 'max:500'],
        ], attributes: ['counted_amount' => 'uang dihitung', 'note' => 'catatan']);

        $user = $request->user();
        abort_if($user === null, 403);

        $note = trim($request->string('note')->toString());
        $close->handle(
            $session,
            $user,
            $request->integer('counted_amount'),
            $note === '' ? null : $note,
            $request->filled('card_settlement_amount') ? $request->integer('card_settlement_amount') : null,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Shift ditutup.']);

        return to_route('shifts.show', $session);
    }
}
