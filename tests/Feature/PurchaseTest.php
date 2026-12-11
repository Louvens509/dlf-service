<?php

namespace Tests\Feature;

use App\Enums\StockMovementType;
use App\Models\ProductVariant;
use App\Models\Purchase;
use App\Models\StockMovement;
use App\Models\Supplier;
use App\Models\User;
use App\Services\SaleService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PurchaseTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->actingAs(User::factory()->admin()->create());
    }

    public function test_a_purchase_raises_the_stock_and_updates_the_cost(): void
    {
        $supplier = Supplier::factory()->create();
        $variant = ProductVariant::factory()->create(['stock' => 2, 'cost' => 300]);

        $response = $this->post(route('purchases.store'), [
            'supplier_id' => $supplier->id,
            'update_costs' => true,
            'items' => [['variant_id' => $variant->id, 'quantity' => 20, 'unit_cost' => 320]],
        ]);

        $purchase = Purchase::query()->sole();
        $response->assertRedirect(route('purchases.show', $purchase));

        $this->assertSame('A-00001', $purchase->number);
        $this->assertSame(6400, $purchase->total);
        $this->assertSame(22, $variant->fresh()?->stock);
        $this->assertSame(320, $variant->fresh()?->cost);
        $this->assertSame(StockMovementType::Purchase, StockMovement::query()->sole()->type);
    }

    public function test_the_cost_can_be_kept_unchanged(): void
    {
        $variant = ProductVariant::factory()->create(['stock' => 0, 'cost' => 300]);

        $this->post(route('purchases.store'), [
            'update_costs' => false,
            'items' => [['variant_id' => $variant->id, 'quantity' => 5, 'unit_cost' => 999]],
        ])->assertSessionHasNoErrors();

        $this->assertSame(300, $variant->fresh()?->cost);
        $this->assertSame(5, $variant->fresh()?->stock);
    }

    public function test_cancelling_a_purchase_removes_the_goods_from_stock(): void
    {
        $variant = ProductVariant::factory()->create(['stock' => 0]);
        $this->post(route('purchases.store'), [
            'items' => [['variant_id' => $variant->id, 'quantity' => 10, 'unit_cost' => 100]],
        ]);

        $this->delete(route('purchases.destroy', Purchase::query()->sole()))
            ->assertRedirect(route('purchases.index'));

        $this->assertSame(0, $variant->fresh()?->stock);
        $this->assertSame(0, Purchase::query()->count());
    }

    public function test_a_purchase_already_sold_cannot_be_cancelled(): void
    {
        $variant = ProductVariant::factory()->create(['stock' => 0]);
        $this->post(route('purchases.store'), [
            'items' => [['variant_id' => $variant->id, 'quantity' => 10, 'unit_cost' => 100]],
        ]);
        app(SaleService::class)->create([
            'payment_method' => 'especes',
            'items' => [['variant_id' => $variant->id, 'quantity' => 4, 'unit_price' => 200]],
        ]);

        $this->delete(route('purchases.destroy', Purchase::query()->sole()))
            ->assertSessionHasErrors('purchase');

        $this->assertSame(6, $variant->fresh()?->stock);
        $this->assertSame(1, Purchase::query()->count());
    }

    public function test_the_purchase_form_can_be_prefilled_from_a_low_stock_alert(): void
    {
        $variant = ProductVariant::factory()->create();

        $this->get(route('purchases.create', ['format' => $variant->id]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('purchases/create')
                ->where('preselected', $variant->id));
    }

    public function test_stock_movements_page_lists_the_journal(): void
    {
        $variant = ProductVariant::factory()->create(['stock' => 5]);
        $this->post(route('stock.store', $variant), ['quantity' => 2, 'direction' => 'out', 'note' => 'Cassé']);

        $this->get(route('stock-movements.index', ['type' => 'sortie']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('stock-movements/index')
                ->has('movements.data', 1)
                ->where('movements.data.0.quantity', -2)
                ->where('movements.data.0.note', 'Cassé'));
    }

    public function test_more_stock_than_available_cannot_be_removed(): void
    {
        $variant = ProductVariant::factory()->create(['stock' => 1]);

        $this->post(route('stock.store', $variant), ['quantity' => 3, 'direction' => 'out'])
            ->assertSessionHasErrors('quantity');

        $this->assertSame(1, $variant->fresh()?->stock);
    }
}
