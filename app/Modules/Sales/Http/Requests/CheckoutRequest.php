<?php

namespace App\Modules\Sales\Http\Requests;

use App\Modules\Catalog\Support\CatalogRules;
use App\Modules\Sales\Actions\Checkout;
use App\Modules\Sales\Support\CartItems;
use App\Modules\Sales\Support\LineTotals;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Only choices are accepted from the client: which variants, how many, the
 * cash handed over and the total the cashier saw. Prices are not accepted.
 */
class CheckoutRequest extends FormRequest
{
    /** Rp 100 million in one cash payment is plenty for a POS. */
    public const MAX_TENDERED = 100_000_000;

    public function authorize(): bool
    {
        return $this->user()?->can('pos.use') ?? false;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'client_uuid' => ['required', 'uuid'],
            'items' => ['required', 'array', 'min:1', 'max:'.Checkout::MAX_LINES],
            'items.*.variant_id' => ['required', 'uuid'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:'.LineTotals::MAX_QUANTITY],
            'items.*.note' => ['nullable', 'string', 'max:200'],
            'items.*.modifier_option_ids' => ['nullable', 'array', 'max:50'],
            'items.*.modifier_option_ids.*' => ['uuid'],
            'discount_id' => ['nullable', 'uuid'],
            'tendered' => ['required', 'integer', 'min:0', 'max:'.self::MAX_TENDERED],
            'expected_total' => ['required', 'integer', 'min:0', 'max:'.(CatalogRules::MAX_PRICE * 10)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'items' => 'keranjang',
            'items.*.quantity' => 'jumlah',
            'items.*.note' => 'catatan',
            'tendered' => 'uang diterima',
        ];
    }

    /**
     * @return array{client_uuid: string, expected_total: int, tendered: int, discount_id: string|null, items: list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>}
     */
    public function payload(): array
    {
        $items = CartItems::from($this->array('items'));

        return [
            'client_uuid' => $this->string('client_uuid')->lower()->toString(),
            'expected_total' => $this->integer('expected_total'),
            'tendered' => $this->integer('tendered'),
            'discount_id' => $this->filled('discount_id') ? $this->string('discount_id')->lower()->toString() : null,
            'items' => $items,
        ];
    }
}
