<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProductTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_see_products(): void
    {
        $this->get(route('products.index'))->assertRedirect(route('login'));
    }

    public function test_products_page_lists_products_with_their_formats(): void
    {
        $product = Product::factory()->create(['name' => 'Javel']);
        ProductVariant::factory()->for($product)->create(['name' => 'Gallon']);

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('products.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('products/index')
                ->has('products', 1)
                ->where('products.0.name', 'Javel')
                ->where('products.0.variants.0.name', 'Gallon'));
    }

    public function test_products_can_be_filtered_by_category(): void
    {
        Product::factory()->create(['category' => 'parfum']);
        Product::factory()->create(['category' => 'liquide']);

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('products.index', ['categorie' => 'liquide']))
            ->assertInertia(fn (Assert $page) => $page
                ->has('products', 1)
                ->where('products.0.category', 'liquide')
                ->where('currentCategory', 'liquide'));
    }

    public function test_a_product_can_be_created_with_several_formats(): void
    {
        $this->actingAs(User::factory()->admin()->create())
            ->post(route('products.store'), [
                'name' => 'Savon liquide',
                'category' => 'liquide',
                'variants' => [
                    ['name' => 'Gallon', 'price' => '1500', 'cost' => '1000', 'stock' => '12'],
                    ['name' => 'Demi-gallon', 'price' => '800', 'cost' => '', 'stock' => '0'],
                ],
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('products.index'));

        $product = Product::with('variants')->sole();

        $this->assertSame('Savon liquide', $product->name);
        $this->assertCount(2, $product->variants);
        $this->assertSame(1500, $product->variants[0]->price);
        $this->assertSame(12, $product->variants[0]->stock);
        $this->assertSame(0, $product->variants[1]->cost);           // vide => 0
        $this->assertSame(5, $product->variants[1]->low_stock_threshold); // valeur par défaut
    }

    public function test_a_product_needs_a_name_and_at_least_one_format(): void
    {
        $this->actingAs(User::factory()->admin()->create())
            ->post(route('products.store'), [
                'name' => '',
                'category' => 'parfum',
                'variants' => [],
            ])
            ->assertSessionHasErrors(['name', 'variants']);

        $this->assertDatabaseCount('products', 0);
    }

    public function test_two_formats_cannot_have_the_same_name(): void
    {
        $this->actingAs(User::factory()->admin()->create())
            ->post(route('products.store'), [
                'name' => 'Parfum Vanille',
                'category' => 'parfum',
                'variants' => [
                    ['name' => 'Gallon', 'price' => 100, 'stock' => 1],
                    ['name' => 'gallon', 'price' => 200, 'stock' => 1],
                ],
            ])
            ->assertSessionHasErrors('variants.1.name');
    }

    public function test_updating_a_product_updates_adds_and_removes_formats(): void
    {
        $product = Product::factory()->create(['category' => 'liquide']);
        $kept = ProductVariant::factory()->for($product)->create(['name' => 'Gallon', 'price' => 1000]);
        $removed = ProductVariant::factory()->for($product)->create(['name' => 'Flacon']);

        $this->actingAs(User::factory()->admin()->create())
            ->put(route('products.update', $product), [
                'name' => 'Javel',
                'category' => 'liquide',
                'variants' => [
                    ['id' => $kept->id, 'name' => 'Gallon', 'price' => 1200, 'cost' => 900, 'stock' => 4],
                    ['id' => null, 'name' => 'Demi-gallon', 'price' => 650, 'cost' => 450, 'stock' => 10],
                ],
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('products.index'));

        $this->assertSame('Javel', $product->fresh()?->name);
        $this->assertSame(1200, $kept->fresh()?->price);
        $this->assertModelMissing($removed);
        $this->assertDatabaseHas('product_variants', ['product_id' => $product->id, 'name' => 'Demi-gallon']);
    }

    public function test_a_format_from_another_product_is_not_modified(): void
    {
        $product = Product::factory()->create();
        $other = ProductVariant::factory()->create(['name' => 'Autre', 'price' => 999]);

        $this->actingAs(User::factory()->admin()->create())
            ->put(route('products.update', $product), [
                'name' => 'Test',
                'category' => 'autre',
                'variants' => [
                    ['id' => $other->id, 'name' => 'Piraté', 'price' => 1, 'stock' => 0],
                ],
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame(999, $other->fresh()?->price);
        $this->assertSame('Autre', $other->fresh()?->name);
    }

    public function test_stock_can_be_added_to_a_format(): void
    {
        $variant = ProductVariant::factory()->create(['stock' => 3]);

        $this->actingAs(User::factory()->admin()->create())
            ->from(route('products.index'))
            ->post(route('stock.store', $variant), ['quantity' => 10])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('products.index'));

        $this->assertSame(13, $variant->fresh()?->stock);
    }

    public function test_added_stock_must_be_a_positive_number(): void
    {
        $variant = ProductVariant::factory()->create(['stock' => 3]);

        $this->actingAs(User::factory()->admin()->create())
            ->post(route('stock.store', $variant), ['quantity' => 0])
            ->assertSessionHasErrors('quantity');

        $this->assertSame(3, $variant->fresh()?->stock);
    }

    public function test_deleting_a_product_also_deletes_its_formats(): void
    {
        $variant = ProductVariant::factory()->create();

        $this->actingAs(User::factory()->admin()->create())
            ->delete(route('products.destroy', $variant->product_id))
            ->assertRedirect(route('products.index'));

        $this->assertDatabaseCount('products', 0);
        $this->assertModelMissing($variant);
    }
}
