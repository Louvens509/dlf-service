<?php

namespace Tests\Feature;

use App\Enums\StockMovementType;
use App\Models\Customer;
use App\Models\ProductVariant;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SaleTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->admin()->create();
        $this->actingAs($this->user);
    }

    public function test_guests_cannot_open_the_cash_register(): void
    {
        auth()->logout();

        $this->get(route('sales.create'))->assertRedirect(route('login'));
    }

    public function test_the_cash_register_lists_the_formats(): void
    {
        ProductVariant::factory()->count(3)->create();

        $this->get(route('sales.create'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('sales/create')
                ->has('variants', 3)
                ->has('paymentMethods', 6));
    }

    public function test_a_sale_lowers_the_stock_and_is_logged(): void
    {
        $variant = ProductVariant::factory()->create(['stock' => 10, 'price' => 500, 'cost' => 300]);

        $response = $this->post(route('sales.store'), [
            'payment_method' => 'especes',
            'discount' => 100,
            'items' => [['variant_id' => $variant->id, 'quantity' => 3, 'unit_price' => 500]],
        ]);

        $sale = Sale::query()->sole();
        $response->assertRedirect(route('sales.show', $sale));

        $this->assertSame('V-00001', $sale->number);
        $this->assertSame(1500, $sale->subtotal);
        $this->assertSame(1400, $sale->total);
        $this->assertSame(1400, $sale->amount_paid);
        $this->assertSame($this->user->id, $sale->user_id);
        $this->assertSame(300, $sale->items()->sole()->unit_cost);
        $this->assertSame(7, $variant->fresh()?->stock);

        $movement = StockMovement::query()->sole();
        $this->assertSame(StockMovementType::Sale, $movement->type);
        $this->assertSame(-3, $movement->quantity);
        $this->assertSame(7, $movement->stock_after);
        $this->assertSame('V-00001', $movement->reference);
    }

    public function test_a_sale_cannot_exceed_the_stock(): void
    {
        $variant = ProductVariant::factory()->create(['stock' => 2]);

        $this->post(route('sales.store'), [
            'payment_method' => 'especes',
            'items' => [['variant_id' => $variant->id, 'quantity' => 5, 'unit_price' => 100]],
        ])->assertSessionHasErrors('items.0.quantity');

        $this->assertSame(0, Sale::query()->count());
        $this->assertSame(2, $variant->fresh()?->stock);
    }

    public function test_a_sale_needs_at_least_one_item(): void
    {
        $this->post(route('sales.store'), ['payment_method' => 'especes', 'items' => []])
            ->assertSessionHasErrors('items');
    }

    public function test_a_credit_sale_needs_a_customer(): void
    {
        $variant = ProductVariant::factory()->create(['stock' => 5]);

        $this->post(route('sales.store'), [
            'payment_method' => 'credit',
            'items' => [['variant_id' => $variant->id, 'quantity' => 1, 'unit_price' => 100]],
        ])->assertSessionHasErrors('customer_id');
    }

    public function test_a_credit_sale_keeps_a_balance_that_can_be_paid_later(): void
    {
        $customer = Customer::factory()->create();
        $variant = ProductVariant::factory()->create(['stock' => 5, 'price' => 1000]);

        $this->post(route('sales.store'), [
            'customer_id' => $customer->id,
            'payment_method' => 'credit',
            'amount_paid' => 300,
            'items' => [['variant_id' => $variant->id, 'quantity' => 2, 'unit_price' => 1000]],
        ])->assertSessionHasNoErrors();

        $sale = Sale::query()->sole();
        $this->assertSame(2000, $sale->total);
        $this->assertSame(300, $sale->amount_paid);
        $this->assertSame(1700, $sale->balance);

        // Le client ne peut pas payer plus que ce qu'il doit.
        $this->post(route('sales.payments.store', $sale), ['amount' => 5000])
            ->assertSessionHasErrors('amount');

        $this->post(route('sales.payments.store', $sale), ['amount' => 1700])
            ->assertSessionHasNoErrors();

        $this->assertSame(0, $sale->fresh()?->balance);
    }

    public function test_cancelling_a_sale_puts_the_items_back_in_stock(): void
    {
        $variant = ProductVariant::factory()->create(['stock' => 10]);

        $this->post(route('sales.store'), [
            'payment_method' => 'moncash',
            'items' => [['variant_id' => $variant->id, 'quantity' => 4, 'unit_price' => 100]],
        ]);
        $sale = Sale::query()->sole();

        $this->delete(route('sales.destroy', $sale))->assertRedirect(route('sales.index'));

        $this->assertSame(10, $variant->fresh()?->stock);
        $this->assertModelMissing($sale);
        $this->assertSame(
            StockMovementType::Cancellation,
            StockMovement::query()->latest('id')->first()?->type,
        );
    }

    public function test_sales_can_be_filtered_by_payment_status(): void
    {
        $customer = Customer::factory()->create();
        Sale::factory()->create(['number' => 'V-00001']);
        Sale::factory()->create(['number' => 'V-00002', 'customer_id' => $customer->id, 'total' => 1000, 'amount_paid' => 200, 'payment_method' => 'credit']);

        $this->get(route('sales.index', ['statut' => 'credit']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('sales/index')
                ->has('sales.data', 1)
                ->where('sales.data.0.number', 'V-00002')
                ->where('summary.due', 800));
    }

    public function test_the_receipt_shows_the_shop_details(): void
    {
        $sale = Sale::factory()->create(['number' => 'V-00001']);

        $this->get(route('sales.show', $sale))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('sales/show')
                ->where('sale.number', 'V-00001')
                ->has('shop.name'));
    }
}
