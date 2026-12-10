<?php

namespace App\Http\Requests\Settings;

use App\Concerns\PasswordValidationRules;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class PasswordUpdateRequest extends FormRequest
{
    use PasswordValidationRules;

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        // An account made with Google sets its first password: there is no
        // current one, so a recent confirmation (with Google) stands in; see after().
        if ($this->settingFirstPassword()) {
            return ['password' => $this->passwordRules()];
        }

        return [
            'current_password' => $this->currentPasswordRules(),
            'password' => $this->passwordRules(),
        ];
    }

    /**
     * @return array<int, Closure(Validator): void>
     */
    public function after(): array
    {
        return [function (Validator $validator): void {
            if (! $this->settingFirstPassword()) {
                return;
            }

            $confirmedAt = (int) $this->session()->get('auth.password_confirmed_at', 0);

            if (time() - $confirmedAt > (int) config('auth.password_timeout', 10800)) {
                $validator->errors()->add('current_password', 'Konfirmasi dengan Google dulu, lalu buat kata sandi.');
            }
        }];
    }

    private function settingFirstPassword(): bool
    {
        return $this->user() !== null && $this->user()->password === null;
    }
}
