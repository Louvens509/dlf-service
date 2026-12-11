<?php

namespace App\Http\Requests;

use App\Enums\PaymentMethod;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class SaleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'payment_method' => ['required', Rule::enum(PaymentMethod::class)],
            // N° de transaction MonCash / NatCash / carte / virement (facultatif).
            'payment_reference' => ['nullable', 'string', 'max:100'],
            'discount' => ['nullable', 'integer', 'min:0', 'max:10000000'],
            'amount_paid' => ['nullable', 'integer', 'min:0', 'max:10000000'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.variant_id' => ['required', 'integer', 'distinct', 'exists:product_variants,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100000'],
            'items.*.unit_price' => ['required', 'integer', 'min:0', 'max:10000000'],
        ];
    }

    /**
     * Une vente à crédit doit être rattachée à un client (pour savoir qui doit l'argent).
     *
     * @return list<callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($this->input('payment_method') === PaymentMethod::Credit->value && ! $this->filled('customer_id')) {
                    $validator->errors()->add('customer_id', 'Choisis un client pour une vente à crédit.');
                }
            },
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'items.required' => 'Ajoute au moins un article à la vente.',
            'items.min' => 'Ajoute au moins un article à la vente.',
            'items.*.variant_id.distinct' => 'Cet article est déjà dans la vente.',
        ];
    }
}
