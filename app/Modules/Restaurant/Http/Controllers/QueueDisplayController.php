<?php

namespace App\Modules\Restaurant\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Support\BranchContext;
use App\Modules\Restaurant\Models\KitchenTicket;
use App\Modules\Restaurant\Support\QueueDisplay;
use App\Modules\Tenancy\Enums\TenantStatus;
use App\Modules\Tenancy\Models\Tenant;
use App\Modules\Tenancy\Support\TenantContext;
use App\Support\Realtime;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * A screen facing customers: queue numbers being made and ready to collect.
 * Numbers only, no names, items or amounts.
 */
class QueueDisplayController extends Controller
{
    public function __construct(private readonly QueueDisplay $display) {}

    public function show(string $token, TenantContext $context): Response
    {
        $branch = $this->display->find($token);
        abort_if($branch === null, 404);

        $tenant = $context->runAsSystem(fn (): ?Tenant => Tenant::query()->find($branch->tenant_id));
        abort_if($tenant === null || $tenant->status !== TenantStatus::Active, 404);
        $context->set($tenant);
        abort_unless($branch->queue_enabled && $branch->kitchen_enabled, 404);

        $tickets = KitchenTicket::query()
            ->where('kitchen_tickets.branch_id', $branch->id)
            ->where(fn ($q) => $q->whereIn('kitchen_tickets.status', ['new', 'preparing'])
                ->orWhere(fn ($q) => $q->where('kitchen_tickets.status', 'ready')->where('kitchen_tickets.ready_at', '>=', CarbonImmutable::now()->subHours(2))))
            ->join('orders', fn ($join) => $join->on('orders.id', '=', 'kitchen_tickets.order_id')->on('orders.tenant_id', '=', 'kitchen_tickets.tenant_id'))
            ->whereNotNull('orders.queue_number')
            ->orderBy('kitchen_tickets.created_at')
            ->get(['kitchen_tickets.status', 'kitchen_tickets.ready_at', 'orders.queue_number']);

        return Inertia::render('restaurant/queue-display', [
            'business' => $tenant->name,
            'branch' => $branch->name,
            'channel' => 'queue.'.Realtime::queueKey($branch->id),
            'preparing' => $tickets->whereIn('status', ['new', 'preparing'])->pluck('queue_number')->map(fn ($n): int => (int) $n)->values(),
            'ready' => $tickets->where('status', 'ready')->sortByDesc('ready_at')->pluck('queue_number')->map(fn ($n): int => (int) $n)->values(),
        ]);
    }

    /**
     * A new link for the branch's display; the old one stops working.
     */
    public function rotate(BranchContext $branches, AuditLogger $audit): RedirectResponse
    {
        Gate::authorize('restaurant.manage');
        $branch = $branches->current();
        abort_if($branch === null, 403);

        DB::transaction(function () use ($branch, $audit): void {
            $this->display->rotate($branch);
            $branch->save();
            $audit->record('queue_display.rotated', $branch, ['name' => $branch->name], $branch->id);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Link layar antrian diganti. Buka link baru di layar.']);

        return back();
    }
}
