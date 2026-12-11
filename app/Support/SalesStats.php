<?php

namespace App\Support;

use App\Enums\PaymentMethod;
use App\Enums\ProductCategory;
use App\Models\Expense;
use App\Models\Sale;
use App\Models\SaleItem;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Les calculs sur les ventes : chiffre d'affaires, bénéfice, ventes par jour...
 * Utilisés par le tableau de bord et la page Rapports.
 *
 * Bénéfice = ce que les clients ont payé (après remise) − ce que la marchandise
 * avait coûté (prix d'achat au moment de la vente).
 */
final class SalesStats
{
    public function __construct(
        private readonly CarbonInterface $from,
        private readonly CarbonInterface $to,
    ) {}

    /**
     * @return array{revenue: int, cost: int, profit: int, expenses: int, net: int, count: int, average: int, units: int, discount: int}
     */
    public function totals(): array
    {
        $expenses = (int) Expense::query()
            ->whereBetween('spent_on', [$this->from->toDateString(), $this->to->toDateString()])
            ->sum('amount');

        $sales = Sale::query()
            ->whereBetween('sold_at', [$this->from, $this->to])
            ->toBase()
            ->selectRaw('COUNT(*) AS count, COALESCE(SUM(total), 0) AS revenue, COALESCE(SUM(discount), 0) AS discount')
            ->first();

        $items = $this->items()
            ->selectRaw('COALESCE(SUM(sale_items.quantity * sale_items.unit_cost), 0) AS cost, COALESCE(SUM(sale_items.quantity), 0) AS units')
            ->first();

        $revenue = (int) ($sales->revenue ?? 0);
        $count = (int) ($sales->count ?? 0);
        $cost = (int) ($items->cost ?? 0);

        return [
            'revenue' => $revenue,
            'cost' => $cost,
            'profit' => $revenue - $cost,
            // Bénéfice net = bénéfice sur les ventes − dépenses (loyer, transport...).
            'expenses' => $expenses,
            'net' => $revenue - $cost - $expenses,
            'count' => $count,
            'average' => $count > 0 ? intdiv($revenue, $count) : 0,
            'units' => (int) ($items->units ?? 0),
            'discount' => (int) ($sales->discount ?? 0),
        ];
    }

    /**
     * Une valeur par jour (ou par mois si la période dépasse deux mois),
     * y compris les jours sans vente (à 0) pour que le graphique soit régulier.
     *
     * @return list<array{date: string, label: string, revenue: int, profit: int, count: int}>
     */
    public function series(): array
    {
        $byDay = Sale::query()
            ->whereBetween('sold_at', [$this->from, $this->to])
            ->toBase()
            ->selectRaw('DATE(sold_at) AS day, COUNT(*) AS count, SUM(total) AS revenue')
            ->groupBy('day')
            ->get()
            ->keyBy('day');

        $costByDay = $this->items()
            ->selectRaw('DATE(sales.sold_at) AS day, SUM(sale_items.quantity * sale_items.unit_cost) AS cost')
            ->groupBy('day')
            ->get()
            ->keyBy('day');

        $monthly = $this->from->diffInDays($this->to) > 62;
        $points = [];

        // Dates "immuables" : addDay() renvoie une NOUVELLE date, d'où la réaffectation.
        for ($day = CarbonImmutable::instance($this->from)->startOfDay(); $day->lte($this->to); $day = $day->addDay()) {
            $key = $monthly ? $day->format('Y-m') : $day->format('Y-m-d');
            $sales = $byDay->get($day->format('Y-m-d'));
            $cost = (int) ($costByDay->get($day->format('Y-m-d'))->cost ?? 0);
            $revenue = (int) ($sales->revenue ?? 0);

            $points[$key] ??= [
                'date' => $key,
                'label' => $monthly ? ucfirst($day->translatedFormat('M Y')) : $day->translatedFormat('j M'),
                'revenue' => 0,
                'profit' => 0,
                'count' => 0,
            ];
            $points[$key]['revenue'] += $revenue;
            $points[$key]['profit'] += $revenue - $cost;
            $points[$key]['count'] += (int) ($sales->count ?? 0);
        }

        return array_values($points);
    }

    /**
     * Les articles qui rapportent le plus.
     *
     * @return list<array{product: string, variant: string, quantity: int, revenue: int, profit: int}>
     */
    public function topProducts(int $limit = 5): array
    {
        $rows = $this->items()
            ->selectRaw('sale_items.product_name AS product, sale_items.variant_name AS variant, SUM(sale_items.quantity) AS quantity, SUM(sale_items.total) AS revenue, SUM(sale_items.total - sale_items.quantity * sale_items.unit_cost) AS profit')
            ->groupBy('sale_items.product_name', 'sale_items.variant_name')
            ->orderByDesc('revenue')
            ->limit($limit)
            ->get();

        return array_values($rows->map(fn ($row) => [
            'product' => (string) $row->product,
            'variant' => (string) $row->variant,
            'quantity' => (int) $row->quantity,
            'revenue' => (int) $row->revenue,
            'profit' => (int) $row->profit,
        ])->all());
    }

    /**
     * Les ventes par catégorie (parfum, liquide, autre).
     *
     * @return list<array{category: string, label: string, revenue: int, quantity: int}>
     */
    public function byCategory(): array
    {
        $rows = $this->items()
            ->leftJoin('product_variants', 'product_variants.id', '=', 'sale_items.product_variant_id')
            ->leftJoin('products', 'products.id', '=', 'product_variants.product_id')
            ->selectRaw("COALESCE(products.category, 'autre') AS category, SUM(sale_items.total) AS revenue, SUM(sale_items.quantity) AS quantity")
            ->groupBy('category')
            ->orderByDesc('revenue')
            ->get();

        return array_values($rows->map(fn ($row) => [
            'category' => (string) $row->category,
            'label' => ProductCategory::tryFrom((string) $row->category)?->label() ?? 'Autre',
            'revenue' => (int) $row->revenue,
            'quantity' => (int) $row->quantity,
        ])->all());
    }

    /**
     * Les ventes par moyen de paiement (espèces, MonCash...).
     *
     * @return list<array{method: string, label: string, count: int, total: int}>
     */
    public function byPaymentMethod(): array
    {
        $rows = Sale::query()
            ->whereBetween('sold_at', [$this->from, $this->to])
            ->toBase()
            ->selectRaw('payment_method, COUNT(*) AS count, SUM(total) AS total')
            ->groupBy('payment_method')
            ->orderByDesc('total')
            ->get();

        return array_values($rows->map(fn ($row) => [
            'method' => (string) $row->payment_method,
            'label' => PaymentMethod::tryFrom((string) $row->payment_method)?->label() ?? (string) $row->payment_method,
            'count' => (int) $row->count,
            'total' => (int) $row->total,
        ])->all());
    }

    /**
     * Les lignes de vente de la période (jointure avec la vente pour la date).
     */
    private function items(): Builder
    {
        return SaleItem::query()
            ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->whereBetween('sales.sold_at', [$this->from, $this->to])
            ->toBase();
    }

    /**
     * Total encore dû par les clients (ventes à crédit non soldées), toutes dates confondues.
     */
    public static function receivable(): int
    {
        return (int) Sale::query()->sum(DB::raw('total - amount_paid'));
    }
}
