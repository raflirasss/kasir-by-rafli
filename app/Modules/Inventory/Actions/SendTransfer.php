<?php

namespace App\Modules\Inventory\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Inventory\Models\StockTransfer;
use App\Modules\Inventory\Models\StockTransferLine;
use App\Modules\Inventory\Support\DocumentNumbers;
use App\Modules\Inventory\Support\Quantity;
use App\Modules\Inventory\Support\StockLedger;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Sends stock to another branch. It leaves the sender now, valued at the
 * sender's average, and is in transit until the receiver confirms. Sending
 * more than the sender has is refused (checked under the balance lock).
 */
final class SendTransfer
{
    public function __construct(
        private readonly StockLedger $ledger,
        private readonly DocumentNumbers $numbers,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array<string, string>  $quantities  item id => quantity
     */
    public function handle(Branch $from, Branch $to, array $quantities, ?string $note, User $user): StockTransfer
    {
        if ($from->id === $to->id) {
            throw ValidationException::withMessages(['to_branch_id' => 'Pilih cabang tujuan yang lain.']);
        }

        if (! $to->is_active) {
            throw ValidationException::withMessages(['to_branch_id' => 'Cabang tujuan tidak aktif.']);
        }

        return DB::transaction(function () use ($from, $to, $quantities, $note, $user): StockTransfer {
            $items = InventoryItem::query()->whereIn('id', array_keys($quantities))->get()->keyBy('id');

            if ($items->count() !== count($quantities)) {
                throw ValidationException::withMessages(['lines' => 'Ada barang yang tidak ditemukan atau sudah diarsipkan.']);
            }

            $now = CarbonImmutable::now();
            $transfer = new StockTransfer;
            $transfer->number = $this->numbers->next('TRF');
            $transfer->from_branch_id = $from->id;
            $transfer->to_branch_id = $to->id;
            $transfer->status = 'in_transit';
            $transfer->note = $note;
            $transfer->sent_by = $user->id;
            $transfer->sent_at = $now;
            $transfer->save();

            $ids = array_keys($quantities);
            sort($ids);

            foreach ($ids as $itemId) {
                /** @var InventoryItem $item */
                $item = $items->get($itemId);
                $quantity = Quantity::normalize($quantities[$itemId]);
                $available = $this->ledger->lockedQuantity($from->id, $item->id);

                if (Quantity::compare($quantity, $available) > 0) {
                    throw ValidationException::withMessages([
                        "lines.{$itemId}" => sprintf('%s: stok di %s hanya %s %s.', $item->name, $from->name, rtrim(rtrim($available, '0'), '.'), InventoryItem::UNITS[$item->unit] ?? $item->unit),
                    ]);
                }

                $movement = $this->ledger->post($from->id, $item->id, 'transfer_out', Quantity::negate($quantity), [
                    'source_type' => 'transfer',
                    'source_id' => $transfer->id,
                    'reason' => "{$transfer->number} ke {$to->name}",
                    'user_id' => $user->id,
                ]);

                $line = new StockTransferLine;
                $line->stock_transfer_id = $transfer->id;
                $line->inventory_item_id = $item->id;
                $line->item_name = $item->name;
                $line->unit = $item->unit;
                $line->quantity = $quantity;
                $line->cost_total = (int) $movement->cost_total;
                $line->created_at = $now;
                $line->save();
            }

            $this->audit->record('transfer.sent', $transfer, [
                'name' => $transfer->number,
                'to' => $to->name,
                'items' => count($ids),
            ], $from->id);

            return $transfer;
        });
    }
}
