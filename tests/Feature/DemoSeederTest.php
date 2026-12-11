<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DemoSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeder_creates_the_demo_account_and_catalogue()
    {
        $this->seed(DatabaseSeeder::class);

        $this->assertTrue(User::query()->where('email', config('demo.email'))->exists());
        $this->assertGreaterThan(0, Product::query()->count());
    }

    public function test_seeder_can_run_twice_without_duplicates()
    {
        $this->seed(DatabaseSeeder::class);
        $products = Product::query()->count();

        $this->seed(DatabaseSeeder::class);

        $this->assertSame(1, User::query()->where('email', config('demo.email'))->count());
        $this->assertSame(1, User::query()->where('email', config('demo.customer_email'))->count());
        $this->assertSame($products, Product::query()->count());
    }

    public function test_seeder_creates_a_demo_seller_and_a_demo_customer_with_purchases()
    {
        $this->seed(DatabaseSeeder::class);

        $seller = User::query()->where('email', config('demo.seller_email'))->sole();
        $client = User::query()->where('email', config('demo.customer_email'))->sole();

        $this->assertTrue($seller->isSeller());
        $this->assertTrue($client->isCustomer());
        $this->assertTrue($client->customer?->sales()->exists());
    }
}
