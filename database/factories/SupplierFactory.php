<?php

namespace Database\Factories;

use App\Models\Supplier;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Faux fournisseurs pour les tests et la démonstration.
 *
 * @extends Factory<Supplier>
 */
class SupplierFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->company(),
            'contact_name' => fake()->name(),
            'phone' => '+509 '.fake()->numerify('2# ## ####'),
            'email' => fake()->companyEmail(),
            'address' => null,
            'notes' => null,
        ];
    }
}
