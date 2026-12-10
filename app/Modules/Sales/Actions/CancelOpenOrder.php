<?php

namespace App\Modules\Sales\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Inventory\Actions\SaleStock;
use App\Modules\Restaurant\Support\OrderService;
use App\Modules\Sales\Models\Order;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Cancels an order that was never paid: an open bill, or a QR order staff
 * rejects. Nothing was paid, so nothing is refunded; the stock it took comes
 * back and it leaves the kitchen display. The order stays, voided, with the
 * reason.
 */
final class CancelOpenOrder
{
    public function __construct(
        private readonly SaleStock $stock,
        private readonly OrderService $service,
        private readonly AuditLogger $audit,
    ) {}

    public function handle(Order $order, User $user, Branch $branch, string $reason): Order
    {
        return DB::transaction(function () use ($order, $user, $branch, $reason): Order {
            $locked = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if ($locked->branch_id !== $branch->id) {
                throw ValidationException::withMessages(['order' => 'Pesanan ini milik cabang lain.']);
            }

            if (! $locked->isOpen()) {
                throw ValidationException::withMessages(['order' => 'Pesanan ini sudah dibayar atau dibatalkan.']);
            }

            $rejected = $locked->confirmed_at === null;

            $locked->status = Order::STATUS_VOIDED;
            $locked->voided_at = CarbonImmutable::now();
            $locked->voided_by_user_id = $user->id;
            $locked->void_reason = $reason;
            $locked->save();

            $this->stock->giveBack($locked, 'void', $user->id, $reason);
            $this->service->cancelTicket($locked);

            $this->audit->record($rejected ? 'qr_order.rejected' : 'order.cancelled', $locked, [
                'name' => $locked->number,
                'amount' => $locked->grand_total,
                'reason' => $reason,
            ], $branch->id);

            return $locked;
        });
    }
}
