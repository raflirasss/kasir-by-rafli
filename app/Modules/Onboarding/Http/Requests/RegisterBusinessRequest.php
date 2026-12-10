<?php

namespace App\Modules\Onboarding\Http\Requests;

use App\Concerns\ReadsTypedInput;
use App\Modules\Tenancy\Enums\BusinessType;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RegisterBusinessRequest extends FormRequest
{
    use ReadsTypedInput;

    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, array<int, ValidationRule|string>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'business_type' => ['required', Rule::enum(BusinessType::class)],
            'timezone' => ['required', 'timezone:all'],
            'phone' => ['nullable', 'string', 'max:32'],
            'city' => ['nullable', 'string', 'max:120'],
            'branch_name' => ['nullable', 'string', 'max:120'],
        ];
    }

    /**
     * @return array{name: string, business_type: string, timezone: string, phone: string|null, city: string|null, branch_name: string|null}
     */
    public function payload(): array
    {
        return [
            'name' => $this->string('name')->toString(),
            'business_type' => $this->string('business_type')->toString(),
            'timezone' => $this->string('timezone')->toString(),
            'phone' => $this->nullableString('phone'),
            'city' => $this->nullableString('city'),
            'branch_name' => $this->nullableString('branch_name'),
        ];
    }
}
