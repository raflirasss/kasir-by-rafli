<?php

namespace App\Modules\Sales\Support;

/**
 * Normalises validated cart items from a request.
 */
final class CartItems
{
    /**
     * @param  array<mixed>  $input  validated `items`
     * @return list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>
     */
    public static function from(array $input): array
    {
        $items = [];

        foreach (array_values($input) as $item) {
            /** @var array{variant_id: string, quantity: int|string, note?: string|null, modifier_option_ids?: list<string>|null} $item */
            $note = isset($item['note']) ? trim($item['note']) : '';
            $options = array_map('strtolower', $item['modifier_option_ids'] ?? []);
            sort($options);

            $items[] = [
                'variant_id' => strtolower($item['variant_id']),
                'quantity' => (int) $item['quantity'],
                'note' => $note === '' ? null : $note,
                'modifier_option_ids' => $options,
            ];
        }

        return $items;
    }
}
