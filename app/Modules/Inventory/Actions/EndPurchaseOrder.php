<?php

namespace App\Modules\Inventory\Actions;

use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Inventory\Models\PurchaseOrder;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Stops waiting for an order: cancelled when nothing arrived, closed (what
 * arrived stays in stock) when part of it did.
 */
final class EndPurchaseOrder
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function handle(PurchaseOrder $order, string $branchId, string $reason): PurchaseOrder
    {
        return DB::transaction(function () use ($order, $branchId, $reason): PurchaseOrder {
            $order = PurchaseOrder::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if ($order->branch_id !== $branchId) {
                throw ValidationException::withMessages(['order' => 'Purchase order ini untuk cabang lain.']);
            }

            if (! $order->isOpen()) {
                throw ValidationException::withMessages(['order' => 'Purchase order ini sudah selesai atau dibatalkan.']);
            }

            $now = CarbonImmutable::now();

            if ($order->status === 'ordered') {
                $order->status = 'cancelled';
                $order->cancelled_at = $now;
            } else {
                $order->status = 'closed';
                $order->completed_at = $now;
            }

            $order->cancel_reason = $reason;
            $order->save();

            $this->audit->record($order->status === 'cancelled' ? 'purchase_order.cancelled' : 'purchase_order.closed', $order, [
                'name' => $order->number,
                'reason' => $reason,
            ], $branchId);

            return $order;
        });
    }
}
