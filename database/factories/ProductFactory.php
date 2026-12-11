<?php

namespace Database\Factories;

use App\Enums\ProductCategory;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Fabrique de faux produits, utilisée par les tests.
 *
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->randomElement(['Parfum', 'Javel', 'Savon liquide', 'Désinfectant']).' '.fake()->colorName(),
            'category' => fake()->randomElement(ProductCategory::cases()),
            'description' => null,
        ];
    }
}
