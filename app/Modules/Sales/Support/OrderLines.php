<?php

namespace App\Modules\Sales\Support;

use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Models\OrderItem;
use App\Modules\Sales\Models\OrderItemModifier;

/**
 * The lines of an order as screens show them (expects `items.modifiers`
 * loaded).
 */
final class OrderLines
{
    /**
     * @return array<int, array{id: string, name: string, quantity: int, line_total: int, note: string|null, modifiers: array<int, string>}>
     */
    public static function of(Order $order): array
    {
        return $order->items->map(fn (OrderItem $item): array => [
            'id' => $item->id,
            'name' => $item->variant_name === null ? $item->product_name : $item->product_name.' · '.$item->variant_name,
            'quantity' => $item->quantity,
            'line_total' => $item->line_total,
            'note' => $item->note,
            'modifiers' => $item->modifiers->map(fn (OrderItemModifier $modifier): string => $modifier->option_name)->values()->all(),
        ])->values()->all();
    }
}
