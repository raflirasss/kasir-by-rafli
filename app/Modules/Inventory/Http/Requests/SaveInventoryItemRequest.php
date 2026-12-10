<?php

namespace App\Modules\Inventory\Http\Requests;

use App\Modules\Catalog\Support\CatalogRules;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveInventoryItemRequest extends FormRequest
{
    /** Up to 10 digits and 3 decimals, dot as separator. */
    public const QUANTITY = '/^\d{1,10}(\.\d{1,3})?$/';

    public function authorize(): bool
    {
        return $this->user()?->can('inventory.manage') ?? false;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $tenantId = app(TenantContext::class)->requireTenant()->id;

        return [
            'kind' => ['required', 'in:variant,ingredient'],
            'product_variant_id' => [
                'required_if:kind,variant', 'nullable', 'uuid',
                Rule::exists('product_variants', 'id')->where('tenant_id', $tenantId)->whereNull('deleted_at'),
                Rule::unique('inventory_items', 'product_variant_id')->where('tenant_id', $tenantId)->whereNull('deleted_at'),
            ],
            'name' => [
                'required_if:kind,ingredient', 'nullable', 'string', 'max:120',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if ($this->input('kind') === 'ingredient' && is_string($value)
                        && InventoryItem::query()->whereRaw('lower(name) = ?', [mb_strtolower(trim($value))])->exists()) {
                        $fail('Nama ini sudah dipakai.');
                    }
                },
            ],
            'unit' => ['required_if:kind,ingredient', 'nullable', 'string', 'in:'.implode(',', array_keys(InventoryItem::UNITS))],
            'min_stock' => ['nullable', 'string', 'regex:'.self::QUANTITY],
            'opening_quantity' => ['nullable', 'string', 'regex:'.self::QUANTITY],
            'opening_unit_cost' => ['nullable', 'integer', 'min:0', 'max:'.CatalogRules::MAX_PRICE],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'product_variant_id' => 'produk',
            'name' => 'nama',
            'unit' => 'satuan',
            'min_stock' => 'stok minimum',
            'opening_quantity' => 'stok awal',
            'opening_unit_cost' => 'harga beli per satuan',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'product_variant_id.unique' => 'Stok produk ini sudah dihitung.',
            '*.regex' => 'Isi angka, maksimal 3 angka di belakang koma.',
        ];
    }

    /**
     * Every key present; null when not given.
     *
     * @return array{kind: string, product_variant_id: string|null, name: string|null, unit: string|null, min_stock: string|null, opening_quantity: string|null, opening_unit_cost: int|null}
     */
    public function item(): array
    {
        $data = $this->validated();
        $string = fn (string $key): ?string => is_string($data[$key] ?? null) && trim($data[$key]) !== '' ? trim($data[$key]) : null;

        return [
            'kind' => (string) $data['kind'],
            'product_variant_id' => $string('product_variant_id'),
            'name' => $string('name'),
            'unit' => $string('unit'),
            'min_stock' => $string('min_stock'),
            'opening_quantity' => $string('opening_quantity'),
            'opening_unit_cost' => isset($data['opening_unit_cost']) ? (int) $data['opening_unit_cost'] : null,
        ];
    }
}
