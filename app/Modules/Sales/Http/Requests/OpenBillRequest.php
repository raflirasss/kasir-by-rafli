<?php

namespace App\Modules\Sales\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;

/**
 * A cart saved as a bill to be paid later: the same choices as a sale, no
 * money.
 */
class OpenBillRequest extends CheckoutRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $rules = parent::rules();
        unset($rules['tendered'], $rules['card_amount'], $rules['card_reference'], $rules['points']);

        return $rules;
    }
}
