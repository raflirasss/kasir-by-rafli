<?php

namespace App\Modules\Branches\Http\Requests;

use App\Concerns\ReadsTypedInput;
use App\Modules\Branches\Models\Branch;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveBranchRequest extends FormRequest
{
    use ReadsTypedInput;

    public function authorize(): bool
    {
        $branch = $this->route('branch');

        return $branch instanceof Branch
            ? $this->user()->can('update', $branch)
            : $this->user()->can('create', Branch::class);
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('code'))) {
            $this->merge(['code' => strtoupper(trim($this->input('code')))]);
        }
    }

    /**
     * @return array<string, array<int, ValidationRule|string>>
     */
    public function rules(): array
    {
        $branch = $this->route('branch');
        $tenantId = app(TenantContext::class)->requireTenant()->id;

        $rules = [
            'name' => ['required', 'string', 'max:120'],
            'code' => [
                'required', 'string', 'regex:/^[A-Z0-9][A-Z0-9\-]{1,15}$/',
                Rule::unique('branches', 'code')
                    ->where('tenant_id', $tenantId)
                    ->whereNull('deleted_at')
                    ->ignore($branch instanceof Branch ? $branch->id : null),
            ],
            'phone' => ['nullable', 'string', 'max:32'],
            'address' => ['nullable', 'string', 'max:500'],
            'city' => ['nullable', 'string', 'max:120'],
            'timezone' => ['nullable', 'timezone:all'],
            'service_charge_bp' => ['nullable', 'integer', 'min:0', 'max:3000'],
        ];

        if ($branch instanceof Branch) {
            $rules['is_active'] = ['sometimes', 'boolean'];
            $rules['is_main'] = ['sometimes', 'boolean'];
        }

        return $rules;
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'code.regex' => 'Kode cabang 2–16 karakter: huruf, angka, atau tanda hubung.',
            'code.unique' => 'Kode cabang sudah dipakai.',
        ];
    }

    /**
     * Fields of a new branch. Updates pass validated() instead, because the
     * optional flags (is_active, is_main) only count when they were sent.
     *
     * @return array{name: string, code: string, phone: string|null, address: string|null, city: string|null, timezone: string|null, service_charge_bp: int}
     */
    public function payload(): array
    {
        return [
            'name' => $this->string('name')->toString(),
            'code' => $this->string('code')->toString(),
            'phone' => $this->nullableString('phone'),
            'address' => $this->nullableString('address'),
            'city' => $this->nullableString('city'),
            'timezone' => $this->nullableString('timezone'),
            'service_charge_bp' => $this->integer('service_charge_bp'),
        ];
    }
}
