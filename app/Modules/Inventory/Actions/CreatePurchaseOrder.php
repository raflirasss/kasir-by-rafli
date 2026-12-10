<?php

namespace App\Modules\Inventory\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Inventory\Models\PurchaseOrder;
use App\Modules\Inventory\Models\PurchaseOrderLine;
use App\Modules\Inventory\Models\Supplier;
use App\Modules\Inventory\Support\DocumentNumbers;
use App\Modules\Inventory\Support\Quantity;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Places an order with a supplier for a branch. With `receiveNow` the goods
 * are received in the same transaction (bought and brought back at once).
 */
final class CreatePurchaseOrder
{
    public function __construct(
        private readonly DocumentNumbers $numbers,
        private readonly ReceiveGoods $receive,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  list<array{inventory_item_id: string, quantity: string, total_cost: int}>  $lines
     */
    public function handle(string $branchId, Supplier $supplier, array $lines, ?string $note, bool $receiveNow, User $user): PurchaseOrder
    {
        return DB::transaction(function () use ($branchId, $supplier, $lines, $note, $receiveNow, $user): PurchaseOrder {
            $items = InventoryItem::query()->whereIn('id', array_column($lines, 'inventory_item_id'))->get()->keyBy('id');

            if ($items->count() !== count($lines)) {
                throw ValidationException::withMessages(['lines' => 'Ada barang yang tidak ditemukan atau sudah diarsipkan.']);
            }

            $order = new PurchaseOrder;
            $order->number = $this->numbers->next('PO');
            $order->branch_id = $branchId;
            $order->supplier_id = $supplier->id;
            $order->status = 'ordered';
            $order->total = array_sum(array_column($lines, 'total_cost'));
            $order->note = $note;
            $order->created_by = $user->id;
            $order->ordered_at = CarbonImmutable::now();
            $order->save();

            foreach ($lines as $line) {
                /** @var InventoryItem $item */
                $item = $items->get($line['inventory_item_id']);

                $row = new PurchaseOrderLine;
                $row->purchase_order_id = $order->id;
                $row->inventory_item_id = $item->id;
                $row->item_name = $item->name;
                $row->unit = $item->unit;
                $row->quantity = Quantity::normalize($line['quantity']);
                $row->total_cost = $line['total_cost'];
                $row->save();
            }

            $this->audit->record('purchase_order.created', $order, [
                'name' => $order->number,
                'supplier' => $supplier->name,
                'total' => $order->total,
            ], $branchId);

            if ($receiveNow) {
                $order->load('lines');
                $this->receive->handle($order, $branchId, $order->lines->mapWithKeys(fn (PurchaseOrderLine $l): array => [$l->id => $l->quantity])->all(), null, $user);
            }

            return $order->refresh();
        });
    }
}
