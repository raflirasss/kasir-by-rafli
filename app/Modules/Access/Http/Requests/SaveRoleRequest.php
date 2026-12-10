<?php

namespace App\Modules\Access\Http\Requests;

use App\Concerns\ReadsTypedInput;
use App\Modules\Access\Models\Role;
use App\Modules\Access\Support\PermissionCatalog;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveRoleRequest extends FormRequest
{
    use ReadsTypedInput;

    public function authorize(): bool
    {
        $role = $this->route('role');

        return $role instanceof Role
            ? $this->user()->can('update', $role)
            : $this->user()->can('create', Role::class);
    }

    /**
     * @return array<string, array<int, ValidationRule|string>>
     */
    public function rules(): array
    {
        $role = $this->route('role');
        $tenantId = app(TenantContext::class)->requireTenant()->id;

        return [
            'name' => [
                'required', 'string', 'max:80',
                Rule::unique('roles', 'name')
                    ->where('tenant_id', $tenantId)
                    ->ignore($role instanceof Role ? $role->id : null),
            ],
            'description' => ['nullable', 'string', 'max:255'],
            'permissions' => ['present', 'array'],
            'permissions.*' => ['string', Rule::in(PermissionCatalog::keys())],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.unique' => 'Nama peran sudah dipakai.',
        ];
    }

    /**
     * @return array{name: string, description: string|null, permissions: list<string>}
     */
    public function payload(): array
    {
        return [
            'name' => $this->string('name')->toString(),
            'description' => $this->nullableString('description'),
            'permissions' => $this->stringList('permissions'),
        ];
    }
}
