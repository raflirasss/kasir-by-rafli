<?php

namespace App\Modules\Restaurant\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Restaurant\Models\KitchenTicket;
use App\Modules\Restaurant\Support\ServiceDetails;
use App\Modules\Sales\Models\OrderItem;
use App\Modules\Sales\Models\OrderItemModifier;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Kitchen display of the current branch. The page refreshes itself every
 * few seconds; each tap moves a ticket one step on.
 */
class KitchenController extends Controller
{
    public function index(BranchContext $branches): Response
    {
        Gate::authorize('kitchen.use');
        $branch = $this->branch($branches);

        $tickets = KitchenTicket::query()
            ->where('branch_id', $branch->id)
            ->where(fn ($q) => $q->whereIn('status', ['new', 'preparing', 'ready'])
                ->orWhere(fn ($q) => $q->where('status', 'served')->where('served_at', '>=', CarbonImmutable::now()->subMinutes(30))))
            ->with(['order.items' => fn ($q) => $q->where('to_kitchen', true)->orderBy('position'), 'order.items.modifiers'])
            ->orderBy('created_at')
            ->get();

        return Inertia::render('kitchen/index', [
            'branch' => $branch->only(['id', 'name']),
            'enabled' => $branch->kitchen_enabled,
            'tickets' => $tickets->map(fn (KitchenTicket $ticket): array => [
                'id' => $ticket->id,
                'status' => $ticket->status,
                'number' => $ticket->order->number,
                'queue_number' => $ticket->order->queue_number,
                'service_type' => $ticket->order->service_type,
                'service_label' => ServiceDetails::TYPES[$ticket->order->service_type] ?? $ticket->order->service_type,
                'table_name' => $ticket->order->table_name,
                'customer_name' => $ticket->order->customer_name,
                'created_at' => $ticket->created_at->toIso8601String(),
                'ready_at' => $ticket->ready_at?->toIso8601String(),
                'served_at' => $ticket->served_at?->toIso8601String(),
                'items' => $ticket->order->items->map(fn (OrderItem $item): array => [
                    'id' => $item->id,
                    'name' => $item->variant_name === null ? $item->product_name : $item->product_name.' · '.$item->variant_name,
                    'quantity' => $item->quantity,
                    'note' => $item->note,
                    'modifiers' => $item->modifiers->map(fn (OrderItemModifier $modifier): string => $modifier->option_name)->values(),
                ])->values(),
            ])->values(),
            'now' => CarbonImmutable::now()->toIso8601String(),
        ]);
    }

    /**
     * Moves a ticket from `from` to the next status. Sending the status the
     * screen showed makes a double tap (or two screens) harmless.
     */
    public function advance(Request $request, KitchenTicket $ticket, BranchContext $branches): RedirectResponse
    {
        Gate::authorize('kitchen.use');
        $branch = $this->branch($branches);
        abort_if($ticket->branch_id !== $branch->id, 404);

        $from = (string) $request->validate(['from' => ['required', 'in:new,preparing,ready']])['from'];

        DB::transaction(function () use ($ticket, $from): void {
            $locked = KitchenTicket::query()->whereKey($ticket->id)->lockForUpdate()->firstOrFail();

            if ($locked->status !== $from) {
                throw ValidationException::withMessages(['ticket' => 'Pesanan ini sudah diubah di layar lain.']);
            }

            $now = CarbonImmutable::now();
            $locked->status = KitchenTicket::NEXT[$from];
            match ($locked->status) {
                'preparing' => $locked->started_at = $now,
                'ready' => $locked->ready_at = $now,
                'served' => $locked->served_at = $now,
            };
            $locked->save();
        });

        return back();
    }

    private function branch(BranchContext $branches): Branch
    {
        $branch = $branches->current();
        abort_if($branch === null, 403);

        return $branch;
    }
}
