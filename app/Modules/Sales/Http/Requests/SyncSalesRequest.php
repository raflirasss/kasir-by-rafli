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
 * A batch of sales queued on a device while it was offline. The same rules
 * as a live checkout apply to every sale; the server prices them again.
 */
class SyncSalesRequest extends FormRequest
{
    public const MAX_BATCH = 50;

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
            'sales' => ['required', 'array', 'min:1', 'max:'.self::MAX_BATCH],
            'sales.*.client_uuid' => ['required', 'uuid', 'distinct'],
            'sales.*.shift_id' => ['required', 'uuid'],
            'sales.*.sold_at' => ['required', 'date'],
            'sales.*.device_id' => ['nullable', 'uuid'],
            'sales.*.expected_total' => ['required', 'integer', 'min:0', 'max:'.(CatalogRules::MAX_PRICE * 10)],
            'sales.*.tendered' => ['required', 'integer', 'min:0', 'max:'.CheckoutRequest::MAX_TENDERED],
            'sales.*.card_amount' => ['nullable', 'integer', 'min:0', 'max:'.(CatalogRules::MAX_PRICE * 10)],
            'sales.*.card_reference' => ['nullable', 'string', 'max:40', 'regex:/^[A-Za-z0-9\-]+$/'],
            'sales.*.discount_id' => ['nullable', 'uuid'],
            'sales.*.items' => ['required', 'array', 'min:1', 'max:'.Checkout::MAX_LINES],
            'sales.*.items.*.variant_id' => ['required', 'uuid'],
            'sales.*.items.*.quantity' => ['required', 'integer', 'min:1', 'max:'.LineTotals::MAX_QUANTITY],
            'sales.*.items.*.note' => ['nullable', 'string', 'max:200'],
            'sales.*.items.*.modifier_option_ids' => ['nullable', 'array', 'max:50'],
            'sales.*.items.*.modifier_option_ids.*' => ['uuid'],
            ...ServiceDetails::rules('sales.*.'),
        ];
    }

    /**
     * @return list<array{client_uuid: string, shift_id: string, sold_at: string, device_id: string|null, expected_total: int, tendered: int, card_amount: int, card_reference: string|null, discount_id: string|null, items: list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>, service_type: string|null, table_id: string|null, customer_name: string|null}>
     */
    public function sales(): array
    {
        $sales = [];

        foreach (array_values($this->array('sales')) as $sale) {
            /** @var array<string, mixed> $sale */
            $reference = is_string($sale['card_reference'] ?? null) ? strtoupper(trim($sale['card_reference'])) : '';

            $sales[] = [
                'client_uuid' => strtolower((string) $sale['client_uuid']),
                'shift_id' => strtolower((string) $sale['shift_id']),
                'sold_at' => (string) $sale['sold_at'],
                'device_id' => is_string($sale['device_id'] ?? null) ? strtolower($sale['device_id']) : null,
                'expected_total' => (int) $sale['expected_total'],
                'tendered' => (int) $sale['tendered'],
                'card_amount' => (int) ($sale['card_amount'] ?? 0),
                'card_reference' => $reference === '' ? null : $reference,
                'discount_id' => is_string($sale['discount_id'] ?? null) ? strtolower($sale['discount_id']) : null,
                'items' => CartItems::from(is_array($sale['items']) ? $sale['items'] : []),
                'service_type' => is_string($sale['service_type'] ?? null) ? $sale['service_type'] : null,
                'table_id' => is_string($sale['table_id'] ?? null) ? strtolower($sale['table_id']) : null,
                'customer_name' => is_string($sale['customer_name'] ?? null) ? $sale['customer_name'] : null,
            ];
        }

        return $sales;
    }
}
