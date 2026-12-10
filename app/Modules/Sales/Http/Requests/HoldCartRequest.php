<?php

namespace App\Modules\Sales\Http\Requests;

use App\Modules\Sales\Actions\Checkout;
use App\Modules\Sales\Support\CartItems;
use App\Modules\Sales\Support\LineTotals;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class HoldCartRequest extends FormRequest
{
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
            'label' => ['nullable', 'string', 'max:60'],
            'items' => ['required', 'array', 'min:1', 'max:'.Checkout::MAX_LINES],
            'items.*.variant_id' => ['required', 'uuid'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:'.LineTotals::MAX_QUANTITY],
            'items.*.note' => ['nullable', 'string', 'max:200'],
            'items.*.modifier_option_ids' => ['nullable', 'array', 'max:50'],
            'items.*.modifier_option_ids.*' => ['uuid'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return ['label' => 'nama', 'items' => 'keranjang'];
    }

    /**
     * @return array{label: string|null, items: list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>}
     */
    public function payload(): array
    {
        $items = CartItems::from($this->array('items'));

        $label = trim($this->string('label')->toString());

        return ['label' => $label === '' ? null : $label, 'items' => $items];
    }
}
