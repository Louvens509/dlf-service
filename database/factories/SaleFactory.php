<?php

namespace Database\Factories;

use App\Enums\PaymentMethod;
use App\Models\Sale;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Fausse vente (sans lignes) pour les tests.
 *
 * @extends Factory<Sale>
 */
class SaleFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $total = fake()->numberBetween(500, 5000);

        return [
            'subtotal' => $total,
            'discount' => 0,
            'total' => $total,
            'amount_paid' => $total,
            'payment_method' => PaymentMethod::Cash,
            'sold_at' => now(),
        ];
    }
}
