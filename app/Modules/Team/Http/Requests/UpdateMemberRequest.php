<?php

namespace App\Modules\Team\Http\Requests;

use App\Concerns\ReadsTypedInput;
use App\Modules\Tenancy\Enums\MembershipStatus;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMemberRequest extends FormRequest
{
    use ReadsTypedInput;

    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('member'));
    }

    /**
     * @return array<string, array<int, ValidationRule|string>>
     */
    public function rules(): array
    {
        return [
            'role_ids' => ['required', 'array', 'min:1'],
            'role_ids.*' => ['uuid'],
            'all_branches' => ['required', 'boolean'],
            'branch_ids' => ['array'],
            'branch_ids.*' => ['uuid'],
            'status' => ['required', Rule::enum(MembershipStatus::class)],
        ];
    }

    /**
     * @return array{role_ids: list<string>, all_branches: bool, branch_ids: list<string>, status: string}
     */
    public function payload(): array
    {
        return [
            'role_ids' => $this->stringList('role_ids'),
            'all_branches' => $this->boolean('all_branches'),
            'branch_ids' => $this->stringList('branch_ids'),
            'status' => $this->string('status')->toString(),
        ];
    }
}
