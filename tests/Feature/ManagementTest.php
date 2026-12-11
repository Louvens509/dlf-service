<?php

namespace Tests\Feature;

use App\Models\Expense;
use App\Models\ProductVariant;
use App\Models\User;
use App\Services\SaleService;
use App\Support\ShopSettings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

/**
 * Dépenses, rapports et réglages de la boutique.
 */
class ManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->actingAs(User::factory()->admin()->create());
    }

    public function test_an_expense_can_be_recorded_and_listed(): void
    {
        $this->post(route('expenses.store'), [
            'category' => 'loyer',
            'description' => 'Loyer de décembre',
            'amount' => 15000,
            'payment_method' => 'virement',
            'spent_on' => now()->toDateString(),
        ])->assertSessionHasNoErrors();

        $this->get(route('expenses.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('expenses/index')
                ->has('expenses.data', 1)
                ->where('summary.total', 15000)
                ->where('summary.byCategory.0.label', 'Loyer'));
    }

    public function test_an_expense_cannot_be_on_credit_or_in_the_future(): void
    {
        $this->post(route('expenses.store'), [
            'category' => 'transport',
            'description' => 'Transport',
            'amount' => 500,
            'payment_method' => 'credit',
            'spent_on' => now()->addDays(3)->toDateString(),
        ])->assertSessionHasErrors(['payment_method', 'spent_on']);

        $this->assertSame(0, Expense::query()->count());
    }

    public function test_an_expense_can_be_updated_and_deleted(): void
    {
        $expense = Expense::query()->create([
            'category' => 'transport',
            'description' => 'Tap-tap',
            'amount' => 500,
            'payment_method' => 'especes',
            'spent_on' => now()->toDateString(),
        ]);

        $this->put(route('expenses.update', $expense), [
            'category' => 'transport',
            'description' => 'Tap-tap',
            'amount' => 750,
            'payment_method' => 'especes',
            'spent_on' => now()->toDateString(),
        ])->assertSessionHasNoErrors();
        $this->assertSame(750, $expense->fresh()?->amount);

        $this->delete(route('expenses.destroy', $expense));
        $this->assertModelMissing($expense);
    }

    public function test_reports_show_profit_after_expenses(): void
    {
        $variant = ProductVariant::factory()->create(['stock' => 10, 'cost' => 400]);
        app(SaleService::class)->create([
            'payment_method' => 'especes',
            'items' => [['variant_id' => $variant->id, 'quantity' => 5, 'unit_price' => 1000]],
        ]);
        Expense::query()->create([
            'category' => 'loyer',
            'description' => 'Loyer',
            'amount' => 1000,
            'payment_method' => 'especes',
            'spent_on' => now()->toDateString(),
        ]);

        $this->get(route('reports.index', ['periode' => '7d']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('reports/index')
                ->where('totals.revenue', 5000)
                ->where('totals.profit', 3000)
                ->where('totals.expenses', 1000)
                ->where('totals.net', 2000)
                ->has('series', 7)
                ->where('byCategory.0.revenue', 5000)
                ->where('byPaymentMethod.0.label', 'Espèces'));
    }

    public function test_sales_can_be_exported_as_csv(): void
    {
        $variant = ProductVariant::factory()->create(['stock' => 10]);
        app(SaleService::class)->create([
            'payment_method' => 'moncash',
            'items' => [['variant_id' => $variant->id, 'quantity' => 1, 'unit_price' => 1500]],
        ]);

        $response = $this->get(route('reports.export', ['periode' => 'month']));

        $response->assertOk();
        $this->assertStringContainsString('text/csv', (string) $response->headers->get('Content-Type'));
        $csv = $response->streamedContent();
        $this->assertStringContainsString('V-00001', $csv);
        $this->assertStringContainsString('MonCash', $csv);
    }

    public function test_shop_details_can_be_saved(): void
    {
        $this->get(route('shop.edit'))->assertOk();

        $this->patch(route('shop.update'), [
            'name' => 'Boutique Louvens',
            'phone' => '+509 37 00 0000',
            'receipt_footer' => 'Mèsi anpil !',
        ])->assertSessionHasNoErrors();

        $shop = ShopSettings::all();
        $this->assertSame('Boutique Louvens', $shop['name']);
        $this->assertSame('Mèsi anpil !', $shop['receipt_footer']);
    }
}
