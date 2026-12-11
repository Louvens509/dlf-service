<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Sale;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/**
 * Clients et fournisseurs.
 */
class ContactsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->actingAs(User::factory()->admin()->create());
    }

    public function test_a_customer_can_be_added_updated_and_deleted(): void
    {
        $this->post(route('customers.store'), ['name' => 'Marie Joseph', 'phone' => '+509 37 00 0000'])
            ->assertSessionHasNoErrors();

        $customer = Customer::query()->sole();
        $this->assertSame('Marie Joseph', $customer->name);

        $this->put(route('customers.update', $customer), ['name' => 'Marie-Claude Joseph'])
            ->assertSessionHasNoErrors();
        $this->assertSame('Marie-Claude Joseph', $customer->fresh()?->name);

        $this->delete(route('customers.destroy', $customer))->assertRedirect(route('customers.index'));
        $this->assertModelMissing($customer);
    }

    public function test_a_customer_needs_a_name_and_a_valid_email(): void
    {
        $this->post(route('customers.store'), ['name' => '', 'email' => 'pas-un-email'])
            ->assertSessionHasErrors(['name', 'email']);
    }

    public function test_the_customer_list_shows_what_each_customer_owes(): void
    {
        $customer = Customer::factory()->create(['name' => 'Wilson']);
        Sale::factory()->create(['customer_id' => $customer->id, 'total' => 1000, 'amount_paid' => 1000]);
        Sale::factory()->create(['customer_id' => $customer->id, 'total' => 500, 'amount_paid' => 100, 'payment_method' => 'credit']);

        $this->get(route('customers.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('customers/index')
                ->where('customers.data.0.sales_count', 2)
                ->where('customers.data.0.total_spent', 1500)
                ->where('customers.data.0.balance', 400)
                ->where('summary.receivable', 400));
    }

    public function test_customers_can_be_searched(): void
    {
        Customer::factory()->create(['name' => 'Nadège Louis']);
        Customer::factory()->create(['name' => 'Kervens Desir']);

        $this->get(route('customers.index', ['q' => 'nadège']))
            ->assertInertia(fn (Assert $page) => $page
                ->has('customers.data', 1)
                ->where('customers.data.0.name', 'Nadège Louis'));
    }

    public function test_the_customer_page_shows_their_history(): void
    {
        $customer = Customer::factory()->create();
        Sale::factory()->count(2)->create(['customer_id' => $customer->id, 'total' => 700, 'amount_paid' => 700]);

        $this->get(route('customers.show', $customer))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('customers/show')
                ->has('sales.data', 2)
                ->where('stats.total', 1400)
                ->where('stats.balance', 0));
    }

    public function test_deleting_a_customer_keeps_their_sales(): void
    {
        $customer = Customer::factory()->create();
        $sale = Sale::factory()->create(['customer_id' => $customer->id]);

        $this->delete(route('customers.destroy', $customer));

        $this->assertNull($sale->fresh()?->customer_id);
    }

    public function test_a_supplier_can_be_added_and_shown(): void
    {
        $this->post(route('suppliers.store'), ['name' => 'Chimie Plus', 'contact_name' => 'Ronald'])
            ->assertSessionHasNoErrors();

        $supplier = Supplier::query()->sole();

        $this->get(route('suppliers.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('suppliers/index')
                ->where('suppliers.data.0.name', 'Chimie Plus'));

        $this->get(route('suppliers.show', $supplier))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('suppliers/show'));
    }
}
