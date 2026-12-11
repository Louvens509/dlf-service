<?php

namespace Tests\Feature;

use App\Enums\ExpenseCategory;
use App\Models\Expense;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Services\SaleService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $response = $this->get(route('dashboard'));
        $response->assertRedirect(route('login'));
    }

    public function test_authenticated_users_can_visit_the_dashboard()
    {
        $user = User::factory()->admin()->create();
        $this->actingAs($user);

        $response = $this->get(route('dashboard'));
        $response->assertOk();
    }

    public function test_dashboard_shows_stock_figures_and_low_stock_formats()
    {
        $javel = Product::factory()->create(['name' => 'Javel']);
        ProductVariant::factory()->for($javel)->create([
            'name' => 'Gallon', 'stock' => 10, 'cost' => 100, 'price' => 150, 'low_stock_threshold' => 5,
        ]);
        ProductVariant::factory()->for($javel)->create([
            'name' => 'Demi-gallon', 'stock' => 2, 'cost' => 50, 'price' => 80, 'low_stock_threshold' => 5,
        ]);

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->where('stock.products', 1)
                ->where('stock.variants', 2)
                ->where('stock.units', 12)
                ->where('stock.value', 10 * 100 + 2 * 50)
                ->where('stock.retailValue', 10 * 150 + 2 * 80)
                ->where('stock.lowStock', 1)
                ->has('lowStock', 1)
                ->where('lowStock.0.product', 'Javel')
                ->where('lowStock.0.variant', 'Demi-gallon')
                ->has('series', 30)
                ->where('infrastructure.database.driver', 'sqlite'));
    }

    public function test_dashboard_shows_todays_sales_and_net_profit()
    {
        $user = User::factory()->admin()->create();
        $this->actingAs($user);

        $variant = ProductVariant::factory()->create(['price' => 1000, 'cost' => 600, 'stock' => 10]);
        app(SaleService::class)->create([
            'payment_method' => 'especes',
            'items' => [['variant_id' => $variant->id, 'quantity' => 2, 'unit_price' => 1000]],
        ]);
        Expense::query()->create([
            'category' => ExpenseCategory::Transport,
            'description' => 'Tap-tap',
            'amount' => 300,
            'payment_method' => 'especes',
            'spent_on' => now()->toDateString(),
        ]);

        $this->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('sales.today.revenue', 2000)
                ->where('sales.today.count', 1)
                ->where('sales.today.profit', 2000 - 1200)
                ->where('sales.month.expenses', 300)
                ->where('sales.month.net', 2000 - 1200 - 300)
                ->has('recentSales', 1)
                ->where('topProducts.0.quantity', 2));
    }

    public function test_infrastructure_panel_can_be_disabled()
    {
        config(['app.infra_panel' => false]);

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page->where('infrastructure', null));
    }
}
