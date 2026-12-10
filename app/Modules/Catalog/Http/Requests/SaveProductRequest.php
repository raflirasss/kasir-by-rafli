<?php

namespace App\Modules\Catalog\Http\Requests;

use App\Concerns\ReadsTypedInput;
use App\Modules\Catalog\Support\CatalogRules;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class SaveProductRequest extends FormRequest
{
    use ReadsTypedInput;

    public const MAX_VARIANTS = 50;

    public function authorize(): bool
    {
        return $this->user()?->can('catalog.manage') ?? false;
    }

    protected function prepareForValidation(): void
    {
        $variants = $this->input('variants');

        if (! is_array($variants)) {
            return;
        }

        // Blank SKU / barcode means "none"; trim the rest.
        $this->merge(['variants' => array_map(function (mixed $variant): mixed {
            if (! is_array($variant)) {
                return $variant;
            }

            foreach (['name', 'sku', 'barcode'] as $key) {
                $value = $variant[$key] ?? null;
                $variant[$key] = is_string($value) && trim($value) !== '' ? trim($value) : null;
            }

            return $variant;
        }, $variants)]);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'category_id' => ['nullable', 'uuid', CatalogRules::category()],
            'tax_rate_id' => ['nullable', 'uuid', CatalogRules::taxRate()],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['required', 'boolean'],
            'sends_to_kitchen' => ['sometimes', 'boolean'],
            'has_variants' => ['required', 'boolean'],
            'variants' => ['required', 'array', 'min:1', 'max:'.self::MAX_VARIANTS],
            'variants.*.id' => ['nullable', 'uuid'],
            'variants.*.name' => ['nullable', 'required_if_accepted:has_variants', 'string', 'max:80'],
            'variants.*.sku' => ['nullable', 'string', 'max:64', 'regex:/^[A-Za-z0-9._\-]+$/'],
            'variants.*.barcode' => ['nullable', 'string', 'max:64', 'regex:/^[A-Za-z0-9\-]+$/'],
            'variants.*.price' => ['required', 'integer', 'min:0', 'max:'.CatalogRules::MAX_PRICE],
            'variants.*.cost' => ['nullable', 'integer', 'min:0', 'max:'.CatalogRules::MAX_PRICE],
            'variants.*.branch_prices' => ['nullable', 'array', 'max:200'],
            'variants.*.branch_prices.*.branch_id' => ['required', 'uuid', 'distinct', CatalogRules::branch()],
            'variants.*.branch_prices.*.price' => ['required', 'integer', 'min:0', 'max:'.CatalogRules::MAX_PRICE],
            'modifier_group_ids' => ['nullable', 'array', 'max:20'],
            'modifier_group_ids.*' => ['uuid', 'distinct', CatalogRules::modifierGroup()],
        ];
    }

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $variants = $this->array('variants');

                if (! $this->boolean('has_variants') && count($variants) !== 1) {
                    $validator->errors()->add('variants', 'Produk tanpa varian hanya punya satu harga.');
                }

                foreach (['name' => 'Nama varian', 'sku' => 'SKU', 'barcode' => 'Barcode'] as $key => $label) {
                    $values = array_filter(array_map(
                        fn (mixed $variant): ?string => is_array($variant) && is_string($variant[$key] ?? null) ? mb_strtolower($variant[$key]) : null,
                        $variants,
                    ));

                    if (count($values) !== count(array_unique($values))) {
                        $validator->errors()->add('variants', "{$label} tidak boleh sama di dalam satu produk.");
                    }
                }
            },
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'variants.*.name' => 'nama varian',
            'variants.*.price' => 'harga',
            'variants.*.cost' => 'harga pokok',
            'variants.*.sku' => 'SKU',
            'variants.*.barcode' => 'barcode',
        ];
    }

    /**
     * @return array{name: string, category_id: string|null, tax_rate_id: string|null, description: string|null, is_active: bool, sends_to_kitchen: bool, has_variants: bool, modifier_group_ids: list<string>, variants: list<array{id: string|null, name: string|null, sku: string|null, barcode: string|null, price: int, cost: int|null, branch_prices: list<array{branch_id: string, price: int}>}>}
     */
    public function payload(): array
    {
        $hasVariants = $this->boolean('has_variants');
        $variants = [];

        foreach (array_values($this->array('variants')) as $variant) {
            /** @var array<string, mixed> $variant */
            $variants[] = [
                'id' => is_string($variant['id'] ?? null) ? $variant['id'] : null,
                'name' => $hasVariants && is_string($variant['name'] ?? null) ? $variant['name'] : null,
                'sku' => is_string($variant['sku'] ?? null) ? $variant['sku'] : null,
                'barcode' => is_string($variant['barcode'] ?? null) ? $variant['barcode'] : null,
                'price' => (int) $variant['price'],
                'cost' => isset($variant['cost']) && is_numeric($variant['cost']) ? (int) $variant['cost'] : null,
                'branch_prices' => array_values(array_map(
                    fn (array $price): array => ['branch_id' => (string) $price['branch_id'], 'price' => (int) $price['price']],
                    is_array($variant['branch_prices'] ?? null) ? $variant['branch_prices'] : [],
                )),
            ];
        }

        return [
            'name' => $this->string('name')->trim()->toString(),
            'category_id' => $this->nullableString('category_id'),
            'tax_rate_id' => $this->nullableString('tax_rate_id'),
            'description' => $this->nullableString('description'),
            'is_active' => $this->boolean('is_active'),
            'sends_to_kitchen' => $this->has('sends_to_kitchen') ? $this->boolean('sends_to_kitchen') : true,
            'has_variants' => $hasVariants,
            'modifier_group_ids' => $this->stringList('modifier_group_ids'),
            'variants' => $variants,
        ];
    }
}
