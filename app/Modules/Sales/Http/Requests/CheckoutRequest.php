<?php

namespace App\Modules\Sales\Http\Requests;

use App\Modules\Catalog\Support\CatalogRules;
use App\Modules\Restaurant\Support\ServiceDetails;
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
            'card_amount' => ['nullable', 'integer', 'min:0', 'max:'.(CatalogRules::MAX_PRICE * 10)],
            'card_reference' => ['nullable', 'string', 'max:40', 'regex:/^[A-Za-z0-9\-]+$/'],
            'customer_id' => ['nullable', 'uuid'],
            'points' => ['nullable', 'integer', 'min:0', 'max:10000000'],
            'expected_total' => ['required', 'integer', 'min:0', 'max:'.(CatalogRules::MAX_PRICE * 10)],
            ...ServiceDetails::rules(),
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
            'card_amount' => 'jumlah kartu',
            'card_reference' => 'kode approval',
            'customer_name' => 'nama pelanggan',
            'customer_id' => 'pelanggan',
            'points' => 'poin',
        ];
    }

    public function service(): ServiceDetails
    {
        return ServiceDetails::fromInput($this->only(['service_type', 'table_id', 'customer_name']));
    }

    /**
     * @return array{client_uuid: string, expected_total: int, tendered: int, card_amount: int, card_reference: string|null, discount_id: string|null, customer_id?: string|null, points?: int, items: list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>}
     */
    public function payload(): array
    {
        $items = CartItems::from($this->array('items'));

        return [
            'client_uuid' => $this->string('client_uuid')->lower()->toString(),
            'expected_total' => $this->integer('expected_total'),
            'tendered' => $this->integer('tendered'),
            'card_amount' => $this->integer('card_amount'),
            'card_reference' => $this->filled('card_reference') ? strtoupper($this->string('card_reference')->trim()->toString()) : null,
            'discount_id' => $this->filled('discount_id') ? $this->string('discount_id')->lower()->toString() : null,
            'customer_id' => $this->filled('customer_id') ? $this->string('customer_id')->lower()->toString() : null,
            'points' => $this->integer('points'),
            'items' => $items,
        ];
    }
}
