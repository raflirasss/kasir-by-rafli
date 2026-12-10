<?php

namespace App\Modules\Inventory\Http\Requests;

use App\Modules\Catalog\Support\CatalogRules;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class AdjustStockRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('inventory.manage') ?? false;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'direction' => ['required', 'in:in,out'],
            'type' => ['required', 'in:adjustment,wastage'],
            'quantity' => ['required', 'string', 'regex:'.SaveInventoryItemRequest::QUANTITY, 'not_regex:/^0+(\.0+)?$/'],
            'unit_cost' => ['nullable', 'integer', 'min:0', 'max:'.CatalogRules::MAX_PRICE],
            'reason' => ['required', 'string', 'min:3', 'max:200'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return ['quantity' => 'jumlah', 'unit_cost' => 'harga beli per satuan', 'reason' => 'alasan'];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'quantity.regex' => 'Isi angka, maksimal 3 angka di belakang koma.',
            'quantity.not_regex' => 'Jumlah harus lebih dari nol.',
        ];
    }

    /**
     * @return array{direction: 'in'|'out', type: 'adjustment'|'wastage', quantity: string, unit_cost?: int|null, reason: string}
     */
    public function validated($key = null, $default = null): array
    {
        /** @var array{direction: 'in'|'out', type: 'adjustment'|'wastage', quantity: string, unit_cost?: int|null, reason: string} $data */
        $data = parent::validated($key, $default);
        $data['reason'] = trim($data['reason']);

        return $data;
    }
}
