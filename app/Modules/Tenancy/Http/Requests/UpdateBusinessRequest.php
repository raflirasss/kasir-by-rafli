<?php

namespace App\Modules\Tenancy\Http\Requests;

use App\Modules\Tenancy\Enums\BusinessType;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateBusinessRequest extends FormRequest
{
    /**
     * Indonesian time zones offered in the UI. Any valid IANA zone is accepted.
     *
     * @var list<array{value: string, label: string}>
     */
    public const TIMEZONES = [
        ['value' => 'Asia/Jakarta', 'label' => 'WIB — Jakarta'],
        ['value' => 'Asia/Makassar', 'label' => 'WITA — Makassar'],
        ['value' => 'Asia/Jayapura', 'label' => 'WIT — Jayapura'],
    ];

    public function authorize(): bool
    {
        return $this->user()?->can('tenant.update') ?? false;
    }

    /**
     * @return array<string, array<int, ValidationRule|string>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'business_type' => ['required', Rule::enum(BusinessType::class)],
            'timezone' => ['required', 'timezone:all'],
            'phone' => ['nullable', 'string', 'max:32'],
            'email' => ['nullable', 'email', 'max:255'],
            'address' => ['nullable', 'string', 'max:500'],
            'city' => ['nullable', 'string', 'max:120'],
        ];
    }
}
