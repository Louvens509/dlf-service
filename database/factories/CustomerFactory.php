<?php

namespace Database\Factories;

use App\Models\Customer;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Faux clients pour les tests et la démonstration.
 *
 * @extends Factory<Customer>
 */
class CustomerFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'phone' => '+509 '.fake()->numerify('3# ## ####'),
            'email' => fake()->optional()->safeEmail(),
            'address' => fake()->optional()->randomElement(['Delmas 33', 'Pétion-Ville', 'Carrefour', 'Tabarre', 'Croix-des-Bouquets']),
            'notes' => null,
        ];
    }
}
