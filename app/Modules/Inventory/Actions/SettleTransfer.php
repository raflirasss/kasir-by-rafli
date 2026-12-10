<?php

namespace App\Modules\Inventory\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Inventory\Models\StockTransfer;
use App\Modules\Inventory\Models\StockTransferLine;
use App\Modules\Inventory\Support\StockLedger;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Ends a transfer in transit: received by the destination branch, or
 * cancelled by the sending branch (the stock goes back where it came from).
 * Either way the stock comes in with the value it left with.
 */
final class SettleTransfer
{
    public function __construct(
        private readonly StockLedger $ledger,
        private readonly AuditLogger $audit,
    ) {}

    public function receive(StockTransfer $transfer, string $branchId, User $user): StockTransfer
    {
        return $this->settle($transfer, $branchId, $user, null);
    }

    public function cancel(StockTransfer $transfer, string $branchId, User $user, string $reason): StockTransfer
    {
        return $this->settle($transfer, $branchId, $user, $reason);
    }

    private function settle(StockTransfer $transfer, string $branchId, User $user, ?string $cancelReason): StockTransfer
    {
        return DB::transaction(function () use ($transfer, $branchId, $user, $cancelReason): StockTransfer {
            $transfer = StockTransfer::query()->whereKey($transfer->id)->lockForUpdate()->firstOrFail();
            $cancelling = $cancelReason !== null;

            if ($transfer->status !== 'in_transit') {
                throw ValidationException::withMessages(['transfer' => 'Transfer ini sudah diterima atau dibatalkan.']);
            }

            if ($branchId !== ($cancelling ? $transfer->from_branch_id : $transfer->to_branch_id)) {
                throw ValidationException::withMessages(['transfer' => $cancelling
                    ? 'Transfer hanya bisa dibatalkan oleh cabang pengirim.'
                    : 'Transfer hanya bisa diterima oleh cabang tujuan.']);
            }

            $lines = $transfer->lines()->get()->sortBy('inventory_item_id');

            /** @var StockTransferLine $line */
            foreach ($lines as $line) {
                $this->ledger->post($branchId, $line->inventory_item_id, 'transfer_in', $line->quantity, [
                    'cost_total' => $line->cost_total,
                    'source_type' => 'transfer',
                    'source_id' => $transfer->id,
                    'reason' => $cancelling ? "{$transfer->number} dibatalkan" : $transfer->number,
                    'user_id' => $user->id,
                ]);
            }

            $now = CarbonImmutable::now();

            if ($cancelling) {
                $transfer->status = 'cancelled';
                $transfer->cancelled_by = $user->id;
                $transfer->cancelled_at = $now;
                $transfer->cancel_reason = $cancelReason;
            } else {
                $transfer->status = 'received';
                $transfer->received_by = $user->id;
                $transfer->received_at = $now;
            }

            $transfer->save();

            $this->audit->record($cancelling ? 'transfer.cancelled' : 'transfer.received', $transfer, array_filter([
                'name' => $transfer->number,
                'items' => $lines->count(),
                'reason' => $cancelReason,
            ]), $branchId);

            return $transfer;
        });
    }
}
