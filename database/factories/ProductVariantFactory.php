<?php

namespace Database\Factories;

use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Fabrique de faux formats, utilisée par les tests.
 *
 * @extends Factory<ProductVariant>
 */
class ProductVariantFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'product_id' => Product::factory(),
            'name' => fake()->randomElement(['Gallon', 'Demi-gallon', 'Flacon 50 ml']),
            'price' => fake()->numberBetween(500, 5000),
            'cost' => fake()->numberBetween(200, 400),
            'stock' => fake()->numberBetween(0, 50),
            'low_stock_threshold' => 5,
        ];
    }
}
