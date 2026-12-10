<?php

namespace App\Modules\Team\Http\Requests;

use App\Modules\Team\Models\Invitation;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class InviteMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', Invitation::class);
    }

    /**
     * Role and branch ids are checked against the current tenant in the
     * action (through tenant-scoped queries), not here.
     *
     * @return array<string, array<int, ValidationRule|string>>
     */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email', 'max:255'],
            'role_id' => ['required', 'uuid'],
            'all_branches' => ['required', 'boolean'],
            'branch_ids' => ['array'],
            'branch_ids.*' => ['uuid'],
        ];
    }
}
