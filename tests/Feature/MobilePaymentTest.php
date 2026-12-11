<?php

namespace Tests\Feature;

use App\Models\ProductVariant;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/**
 * Les paiements MonCash / NatCash : les numéros de la boutique et le n° de transaction.
 */
class MobilePaymentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->actingAs(User::factory()->admin()->create());
    }

    public function test_the_shop_numbers_are_shared_with_every_page(): void
    {
        $this->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('shop.moncash_number', '36358878')
                ->where('shop.natcash_number', '35698088'));
    }

    public function test_the_numbers_can_be_changed_and_are_validated(): void
    {
        $this->patch(route('shop.update'), [
            'name' => 'DLF-Service',
            'moncash_number' => 'pas un numéro',
        ])->assertSessionHasErrors('moncash_number');

        $this->patch(route('shop.update'), [
            'name' => 'DLF-Service',
            'moncash_number' => '3700 1122',
            'natcash_number' => '',
        ])->assertSessionHasNoErrors();

        $this->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('shop.moncash_number', '3700 1122')
                ->where('shop.natcash_number', null));
    }

    public function test_a_moncash_sale_keeps_the_transaction_number(): void
    {
        $variant = ProductVariant::factory()->create(['stock' => 5, 'price' => 1500]);

        $this->post(route('sales.store'), [
            'payment_method' => 'moncash',
            'payment_reference' => '  MC-123456  ',
            'items' => [['variant_id' => $variant->id, 'quantity' => 1, 'unit_price' => 1500]],
        ])->assertSessionHasNoErrors();

        $sale = Sale::query()->sole();
        $this->assertSame('MC-123456', $sale->payment_reference);
        $this->assertSame(1500, $sale->amount_paid);

        $this->get(route('sales.show', $sale))
            ->assertInertia(fn (Assert $page) => $page
                ->component('sales/show')
                ->where('sale.payment_reference', 'MC-123456'));
    }

    public function test_a_cash_sale_has_no_transaction_number(): void
    {
        $variant = ProductVariant::factory()->create(['stock' => 5, 'price' => 500]);

        $this->post(route('sales.store'), [
            'payment_method' => 'especes',
            'payment_reference' => 'ignoré',
            'items' => [['variant_id' => $variant->id, 'quantity' => 1, 'unit_price' => 500]],
        ])->assertSessionHasNoErrors();

        $this->assertNull(Sale::query()->sole()->payment_reference);
    }
}
