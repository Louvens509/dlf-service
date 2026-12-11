<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Sale;
use App\Models\User;
use App\Notifications\AccessGranted;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/**
 * Qui voit quoi : l'administrateur voit tout, le vendeur la caisse et ses ventes,
 * le client seulement son espace.
 */
class RoleAccessTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array<string, array{string}>
     */
    public static function adminPages(): array
    {
        return [
            'rapports' => ['reports.index'],
            'dépenses' => ['expenses.index'],
            'approvisionnements' => ['purchases.index'],
            'fournisseurs' => ['suppliers.index'],
            'mouvements de stock' => ['stock-movements.index'],
            'nouveau produit' => ['products.create'],
            'ma boutique' => ['shop.edit'],
            'utilisateurs' => ['users.index'],
        ];
    }

    #[DataProvider('adminPages')]
    public function test_a_seller_cannot_open_the_admin_pages(string $route): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route($route))
            ->assertForbidden();
    }

    #[DataProvider('adminPages')]
    public function test_a_customer_cannot_open_the_admin_pages(string $route): void
    {
        $this->actingAs(User::factory()->customer()->create())
            ->get(route($route))
            ->assertForbidden();
    }

    public function test_a_customer_cannot_open_the_team_pages(): void
    {
        $customer = User::factory()->customer()->create();
        $sale = Sale::factory()->create();

        foreach ([route('sales.index'), route('sales.create'), route('sales.show', $sale), route('customers.index'), route('products.index')] as $url) {
            $this->actingAs($customer)->get($url)->assertForbidden();
        }
    }

    public function test_the_admin_sees_everything(): void
    {
        $admin = User::factory()->admin()->create();

        foreach ([...array_map(fn (array $page) => $page[0], self::adminPages()), 'sales.index', 'customers.index', 'products.index'] as $route) {
            $this->actingAs($admin)->get(route($route))->assertOk();
        }
    }

    public function test_the_seller_dashboard_shows_only_his_own_sales_and_no_profit(): void
    {
        $seller = User::factory()->create();
        Sale::factory()->create(['user_id' => $seller->id, 'total' => 1000, 'amount_paid' => 600, 'sold_at' => now()]);
        Sale::factory()->create(['total' => 9000, 'amount_paid' => 9000, 'sold_at' => now()]);

        $this->actingAs($seller)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('seller/dashboard')
                ->where('today.count', 1)
                ->where('today.revenue', 1000)
                ->where('today.collected', 600)
                ->where('receivable', 400)
                ->has('recentSales', 1)
                ->missing('stock')
                ->missing('series')
                ->missing('infrastructure'));
    }

    public function test_a_seller_sees_only_his_sales_and_cannot_open_or_cancel_others(): void
    {
        $seller = User::factory()->create();
        $mine = Sale::factory()->create(['user_id' => $seller->id]);
        $other = Sale::factory()->create();

        $this->actingAs($seller)
            ->get(route('sales.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->has('sales.data', 1)
                ->where('sales.data.0.id', $mine->id));

        $this->get(route('sales.show', $mine))->assertOk();
        $this->get(route('sales.show', $other))->assertForbidden();
        $this->post(route('sales.payments.store', $other), ['amount' => 1])->assertForbidden();
        $this->delete(route('sales.destroy', $mine))->assertForbidden();
        $this->assertModelExists($mine);
    }

    public function test_purchase_prices_are_never_sent_to_a_seller(): void
    {
        ProductVariant::factory()->create(['cost' => 321]);
        $seller = User::factory()->create();

        $this->actingAs($seller)
            ->get(route('sales.create'))
            ->assertInertia(fn (Assert $page) => $page->missing('variants.0.cost'));

        $this->get(route('products.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->has('products.0.variants.0.price')
                ->missing('products.0.variants.0.cost'));

        $sale = Sale::factory()->create(['user_id' => $seller->id]);
        $sale->items()->create([
            'product_name' => 'Javel', 'variant_name' => 'Gallon', 'quantity' => 1,
            'unit_price' => 500, 'unit_cost' => 321, 'total' => 500,
        ]);

        $this->get(route('sales.show', $sale))
            ->assertInertia(fn (Assert $page) => $page
                ->has('sale.items.0.unit_price')
                ->missing('sale.items.0.unit_cost'));
    }

    public function test_a_customer_is_sent_to_his_space_and_sees_only_his_purchases(): void
    {
        $user = User::factory()->customer()->create(['email' => 'marie@example.com']);
        $customer = Customer::factory()->create(['email' => 'Marie@Example.com']);
        $mine = Sale::factory()->create(['customer_id' => $customer->id, 'total' => 1500, 'amount_paid' => 500]);
        Sale::factory()->create(['customer_id' => Customer::factory()->create()->id]);

        $this->actingAs($user)->get(route('dashboard'))->assertRedirect(route('client.home'));

        $this->get(route('client.home'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('client/home')
                ->has('sales', 1)
                ->where('sales.0.id', $mine->id)
                ->where('summary.spent', 1500)
                ->where('summary.due', 1000));

        // L'ancienne fiche client (même e-mail) a été reliée au compte.
        $this->assertSame($user->id, $customer->fresh()?->user_id);
    }

    public function test_a_customer_cannot_open_the_receipt_of_someone_else(): void
    {
        $user = User::factory()->customer()->create();
        $mine = Sale::factory()->create(['customer_id' => $user->linkCustomer()->id]);
        $other = Sale::factory()->create(['customer_id' => Customer::factory()->create()->id]);

        $this->actingAs($user)->get(route('client.receipt', $mine))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('client/receipt'));

        $this->get(route('client.receipt', $other))->assertNotFound();
    }

    public function test_the_catalogue_shows_prices_and_availability_but_no_stock_or_cost(): void
    {
        $product = Product::factory()->create();
        ProductVariant::factory()->for($product)->create(['price' => 750, 'cost' => 400, 'stock' => 0]);

        $this->actingAs(User::factory()->customer()->create())
            ->get(route('client.catalogue'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('client/catalogue')
                ->where('products.0.variants.0.price', 750)
                ->where('products.0.variants.0.availability', 'out')
                ->missing('products.0.variants.0.cost')
                ->missing('products.0.variants.0.stock'));
    }

    public function test_sellers_cannot_open_the_customer_space(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('client.home'))
            ->assertForbidden();
    }

    public function test_the_admin_chooses_the_role_when_granting_access(): void
    {
        Notification::fake();
        $admin = User::factory()->admin()->create();
        $seller = User::factory()->pending()->create(['role' => UserRole::Customer]);
        $client = User::factory()->pending()->create();

        $this->actingAs($admin)
            ->post(route('users.approve', $seller), ['role' => 'seller'])
            ->assertRedirect();
        $this->post(route('users.approve', $client))->assertRedirect();

        $this->assertTrue($seller->fresh()?->isSeller());
        $this->assertTrue($client->fresh()?->isCustomer());
        // Un client reçoit sa fiche client, pour retrouver ses achats.
        $this->assertNotNull($client->fresh()?->customer);
        Notification::assertSentTo([$seller, $client], AccessGranted::class);
    }

    public function test_the_role_can_be_chosen_from_the_email_link(): void
    {
        Notification::fake();
        $user = User::factory()->pending()->create();

        $this->post(URL::temporarySignedRoute('access.approve', now()->addDay(), ['user' => $user->id]), ['role' => 'seller'])
            ->assertRedirect(route('access.done', ['statut' => 'accorde']));

        $this->assertTrue($user->fresh()?->isSeller());
    }

    public function test_an_unknown_role_is_refused(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->pending()->create();

        $this->actingAs($admin)
            ->post(route('users.approve', $user), ['role' => 'admin'])
            ->assertSessionHasErrors('role');

        $this->assertFalse($user->fresh()?->isApproved());
    }

    public function test_the_admin_can_switch_a_role_but_not_his_own(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->create();

        $this->actingAs($admin)
            ->patch(route('users.role', $user), ['role' => 'customer'])
            ->assertRedirect();
        $this->assertTrue($user->fresh()?->isCustomer());

        $this->patch(route('users.role', $admin), ['role' => 'customer'])->assertForbidden();
        $this->assertTrue($admin->fresh()?->isAdmin());
    }

    public function test_a_new_registration_is_a_customer_by_default(): void
    {
        User::factory()->admin()->create();

        $this->post(route('register.store'), [
            'name' => 'Nouveau Client',
            'email' => 'nouveau@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

        $user = User::query()->where('email', 'nouveau@example.com')->sole();
        $this->assertSame(UserRole::Customer, $user->role);
        $this->assertFalse($user->isApproved());
    }
}
