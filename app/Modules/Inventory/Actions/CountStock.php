<?php

namespace App\Modules\Inventory\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Inventory\Models\StockOpname;
use App\Modules\Inventory\Models\StockOpnameLine;
use App\Modules\Inventory\Support\Quantity;
use App\Modules\Inventory\Support\StockLedger;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Stock opname: the counted quantity becomes the balance. The difference
 * with what the system had at that moment (read under lock, so a sale in
 * between cannot be lost) is posted as an `opname` movement and kept on the
 * count sheet.
 */
final class CountStock
{
    public function __construct(
        private readonly StockLedger $ledger,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array<string, string>  $counts  item id => counted quantity
     */
    public function handle(string $branchId, array $counts, ?string $note, User $user): StockOpname
    {
        return DB::transaction(function () use ($branchId, $counts, $note, $user): StockOpname {
            $now = CarbonImmutable::now();

            $opname = new StockOpname;
            $opname->branch_id = $branchId;
            $opname->user_id = $user->id;
            $opname->note = $note;
            $opname->created_at = $now;
            $opname->save();

            $items = InventoryItem::query()->whereIn('id', array_keys($counts))->get()->keyBy('id');
            $changed = 0;

            // Lock in a fixed order so two counts cannot deadlock.
            $ids = array_keys($counts);
            sort($ids);

            foreach ($ids as $itemId) {
                $item = $items->get($itemId);

                if ($item === null) {
                    continue;
                }

                $counted = Quantity::normalize($counts[$itemId]);
                $system = $this->ledger->lockedQuantity($branchId, $item->id);
                $difference = Quantity::sub($counted, $system);

                $line = new StockOpnameLine;
                $line->stock_opname_id = $opname->id;
                $line->inventory_item_id = $item->id;
                $line->system_quantity = $system;
                $line->counted_quantity = $counted;
                $line->difference = $difference;
                $line->created_at = $now;
                $line->save();

                if (! Quantity::isZero($difference)) {
                    $this->ledger->post($branchId, $item->id, 'opname', $difference, [
                        'source_type' => 'opname',
                        'source_id' => $opname->id,
                        'reason' => $note,
                        'user_id' => $user->id,
                    ]);
                    $changed++;
                }
            }

            $this->audit->record('stock.counted', $opname, [
                'name' => 'Stok opname',
                'items' => count($counts),
                'changed' => $changed,
            ], $branchId);

            return $opname;
        });
    }
}
