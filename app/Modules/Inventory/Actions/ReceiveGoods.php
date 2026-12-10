<?php

namespace App\Modules\Inventory\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Inventory\Models\GoodsReceipt;
use App\Modules\Inventory\Models\GoodsReceiptLine;
use App\Modules\Inventory\Models\PurchaseOrder;
use App\Modules\Inventory\Models\PurchaseOrderLine;
use App\Modules\Inventory\Support\Quantity;
use App\Modules\Inventory\Support\StockLedger;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Records goods that arrived against a purchase order and puts them in
 * stock as `purchase` movements carrying their cost.
 *
 * The order is locked first, so two people receiving the same order queue
 * and the second sees what the first received. Cost is the line's price in
 * proportion to the quantity received; the receipt that completes a line
 * takes what is left of its price, so rounding never loses a rupiah.
 */
final class ReceiveGoods
{
    public function __construct(
        private readonly StockLedger $ledger,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array<string, string>  $quantities  order line id => quantity received now
     */
    public function handle(PurchaseOrder $order, string $branchId, array $quantities, ?string $note, User $user): GoodsReceipt
    {
        return DB::transaction(function () use ($order, $branchId, $quantities, $note, $user): GoodsReceipt {
            $order = PurchaseOrder::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if ($order->branch_id !== $branchId) {
                throw ValidationException::withMessages(['order' => 'Purchase order ini untuk cabang lain.']);
            }

            if (! $order->isOpen()) {
                throw ValidationException::withMessages(['order' => 'Purchase order ini sudah selesai atau dibatalkan.']);
            }

            $lines = $order->lines()->get()->keyBy('id');
            $wanted = array_filter($quantities, fn (string $quantity): bool => ! Quantity::isZero($quantity));

            if ($wanted === []) {
                throw ValidationException::withMessages(['lines' => 'Isi jumlah barang yang diterima.']);
            }

            $now = CarbonImmutable::now();
            $receipt = new GoodsReceipt;
            $receipt->purchase_order_id = $order->id;
            $receipt->branch_id = $branchId;
            $receipt->user_id = $user->id;
            $receipt->note = $note;
            $receipt->created_at = $now;
            $receipt->save();

            $ids = array_keys($wanted);
            sort($ids);
            $value = 0;

            foreach ($ids as $lineId) {
                $line = $lines->get($lineId);

                if (! $line instanceof PurchaseOrderLine) {
                    throw ValidationException::withMessages(['lines' => 'Baris tidak ada di purchase order ini.']);
                }

                $quantity = Quantity::normalize($wanted[$lineId]);
                $remaining = $line->remaining();

                if (Quantity::compare($quantity, '0') < 0 || Quantity::compare($quantity, $remaining) > 0) {
                    throw ValidationException::withMessages([
                        "lines.{$lineId}" => sprintf('%s: sisa yang belum diterima %s.', $line->item_name, rtrim(rtrim($remaining, '0'), '.')),
                    ]);
                }

                $completes = Quantity::compare($quantity, $remaining) === 0;
                $cost = $completes
                    ? $line->total_cost - $line->received_cost
                    : (int) round((float) bcdiv(bcmul($quantity, (string) $line->total_cost, 6), $line->quantity, 6));
                $cost = min($cost, $line->total_cost - $line->received_cost);

                $this->ledger->post($branchId, $line->inventory_item_id, 'purchase', $quantity, [
                    'cost_total' => $cost,
                    'source_type' => 'receipt',
                    'source_id' => $receipt->id,
                    'reason' => $order->number,
                    'user_id' => $user->id,
                ]);

                $row = new GoodsReceiptLine;
                $row->goods_receipt_id = $receipt->id;
                $row->purchase_order_line_id = $line->id;
                $row->inventory_item_id = $line->inventory_item_id;
                $row->quantity = $quantity;
                $row->cost_total = $cost;
                $row->created_at = $now;
                $row->save();

                $line->received_quantity = Quantity::add($line->received_quantity, $quantity);
                $line->received_cost += $cost;
                $line->save();
                $value += $cost;
            }

            $complete = $lines->every(fn (PurchaseOrderLine $line): bool => Quantity::isZero($line->remaining()));
            $order->status = $complete ? 'received' : 'partial';
            $order->completed_at = $complete ? $now : null;
            $order->save();

            $this->audit->record('purchase_order.received', $order, [
                'name' => $order->number,
                'items' => count($ids),
                'value' => $value,
            ], $branchId);

            return $receipt;
        });
    }
}
