<?php

namespace App\Modules\Restaurant\Support;

/**
 * How an order is served, as chosen at the till: takeaway or dine in, the
 * table (dine in only) and a name to call. All optional; the default is a
 * takeaway with no name.
 */
final readonly class ServiceDetails
{
    public const TYPES = [
        'takeaway' => 'Bawa pulang',
        'dine_in' => 'Makan di tempat',
    ];

    public function __construct(
        public string $type = 'takeaway',
        public ?string $tableId = null,
        public ?string $customerName = null,
    ) {}

    /**
     * @param  array<array-key, mixed>  $input  service_type, table_id, customer_name
     */
    public static function fromInput(array $input): self
    {
        $type = ($input['service_type'] ?? null) === 'dine_in' ? 'dine_in' : 'takeaway';
        $table = is_string($input['table_id'] ?? null) && $input['table_id'] !== '' ? strtolower($input['table_id']) : null;
        $name = is_string($input['customer_name'] ?? null) ? trim($input['customer_name']) : '';

        return new self($type, $type === 'dine_in' ? $table : null, $name === '' ? null : mb_substr($name, 0, 60));
    }

    /**
     * Validation rules for the three fields, under an optional prefix
     * (`sales.*.` for offline batches).
     *
     * @return array<string, list<string>>
     */
    public static function rules(string $prefix = ''): array
    {
        return [
            $prefix.'service_type' => ['nullable', 'in:takeaway,dine_in'],
            $prefix.'table_id' => ['nullable', 'uuid'],
            $prefix.'customer_name' => ['nullable', 'string', 'max:60'],
        ];
    }
}
