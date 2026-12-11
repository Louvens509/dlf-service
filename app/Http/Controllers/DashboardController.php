<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Sale;
use App\Models\User;
use App\Support\SalesStats;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class DashboardController extends Controller
{
    /**
     * Le tableau de bord : les ventes du jour et du mois, le stock, les alertes
     * et, pour la démonstration Docker, un panneau qui montre où tourne l'application.
     */
    public function __invoke(Request $request): Response|RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        // Un client a son propre espace ; un vendeur ne voit que ses ventes, sans les bénéfices.
        if ($user->isCustomer()) {
            return to_route('client.home');
        }

        if ($user->isSeller()) {
            return $this->seller($user);
        }

        $now = now();

        $today = new SalesStats($now->startOfDay(), $now->endOfDay());
        $yesterday = new SalesStats($now->subDay()->startOfDay(), $now->subDay()->endOfDay());
        $month = new SalesStats($now->startOfMonth(), $now->endOfDay());
        // Même nombre de jours le mois dernier, pour comparer à périmètre égal.
        $lastMonth = new SalesStats($now->subMonthNoOverflow()->startOfMonth(), $now->subMonthNoOverflow()->endOfDay());

        return Inertia::render('dashboard', [
            'sales' => [
                'today' => $today->totals(),
                'yesterday' => $yesterday->totals(),
                'month' => $month->totals(),
                'lastMonth' => $lastMonth->totals(),
                'receivable' => SalesStats::receivable(),
                'debtors' => Customer::query()
                    ->whereHas('sales', fn ($q) => $q->whereColumn('amount_paid', '<', 'total'))
                    ->count(),
            ],
            'stock' => $this->stock(),
            'series' => (new SalesStats($now->subDays(29)->startOfDay(), $now->endOfDay()))->series(),
            'topProducts' => $month->topProducts(5),
            'paymentMethods' => $month->byPaymentMethod(),
            'recentSales' => Sale::query()
                ->with('customer:id,name')
                ->withCount('items')
                ->latest('sold_at')
                ->latest('id')
                ->limit(6)
                ->get(),
            'lowStock' => $this->lowStock(),
            // Désactivable avec APP_INFRA_PANEL=false (à faire en production).
            'infrastructure' => config('app.infra_panel') ? $this->infrastructure() : null,
        ]);
    }

    /**
     * Le tableau de bord d'un vendeur : ses ventes à lui, ce qu'il reste à encaisser
     * et les produits presque épuisés. Ni bénéfice, ni prix d'achat, ni dépenses.
     */
    private function seller(User $user): Response
    {
        $now = now();
        $mine = fn (): Builder => Sale::query()->where('user_id', $user->id);

        return Inertia::render('seller/dashboard', [
            'today' => $this->sellerTotals($mine()->whereBetween('sold_at', [$now->startOfDay(), $now->endOfDay()])),
            'month' => $this->sellerTotals($mine()->whereBetween('sold_at', [$now->startOfMonth(), $now->endOfDay()])),
            'receivable' => (int) $mine()->whereColumn('amount_paid', '<', 'total')->sum(DB::raw('total - amount_paid')),
            'recentSales' => $mine()
                ->with('customer:id,name')
                ->withCount('items')
                ->latest('sold_at')
                ->latest('id')
                ->limit(8)
                ->get(),
            'lowStock' => $this->lowStock(),
        ]);
    }

    /**
     * @param  Builder<Sale>  $query
     * @return array{count: int, revenue: int, collected: int}
     */
    private function sellerTotals(Builder $query): array
    {
        $row = $query->toBase()
            ->selectRaw('COUNT(*) AS count, COALESCE(SUM(total), 0) AS revenue, COALESCE(SUM(amount_paid), 0) AS collected')
            ->first();

        return [
            'count' => (int) ($row->count ?? 0),
            'revenue' => (int) ($row->revenue ?? 0),
            'collected' => (int) ($row->collected ?? 0),
        ];
    }

    /**
     * Les chiffres clés du stock, calculés directement par la base de données.
     *
     * @return array{products: int, variants: int, units: int, value: int, retailValue: int, lowStock: int, outOfStock: int}
     */
    private function stock(): array
    {
        $totals = ProductVariant::query()
            ->toBase()
            ->selectRaw('COUNT(*) AS variants, COALESCE(SUM(stock), 0) AS units, COALESCE(SUM(stock * cost), 0) AS stock_value, COALESCE(SUM(stock * price), 0) AS retail_value')
            ->first();

        return [
            'products' => Product::query()->count(),
            'variants' => (int) ($totals->variants ?? 0),
            'units' => (int) ($totals->units ?? 0),
            'value' => (int) ($totals->stock_value ?? 0),
            // Ce que rapporterait le stock s'il était entièrement vendu.
            'retailValue' => (int) ($totals->retail_value ?? 0),
            'lowStock' => ProductVariant::query()->whereColumn('stock', '<=', 'low_stock_threshold')->count(),
            'outOfStock' => ProductVariant::query()->where('stock', 0)->count(),
        ];
    }

    /**
     * Les formats presque épuisés, du plus urgent au moins urgent.
     *
     * @return list<array{id: int, product: string, variant: string, stock: int, threshold: int}>
     */
    private function lowStock(): array
    {
        $variants = ProductVariant::query()
            ->with('product:id,name')
            ->whereColumn('stock', '<=', 'low_stock_threshold')
            ->orderBy('stock')
            ->orderBy('id')
            ->limit(6)
            ->get()
            ->map(fn (ProductVariant $variant) => [
                'id' => $variant->id,
                'product' => $variant->product->name,
                'variant' => $variant->name,
                'stock' => $variant->stock,
                'threshold' => $variant->low_stock_threshold,
            ]);

        // array_values() garantit une liste [0, 1, 2...] => un tableau JSON côté React.
        return array_values($variants->all());
    }

    /**
     * Où et comment l'application s'exécute : machine, base de données, cache...
     * Dans Docker, "host" vaut le nom du service Compose (ex. : db) et "hostname"
     * le nom du conteneur : c'est la preuve que les services se parlent par le réseau Docker.
     *
     * @return array{hostname: string, inDocker: bool, environment: string, php: string, laravel: string, database: array{driver: string, host: string, version: string|null}, cache: string, session: string}
     */
    private function infrastructure(): array
    {
        $connection = DB::connection();
        $name = $connection->getName();
        $driver = $connection->getDriverName();

        $host = $driver === 'sqlite'
            ? basename((string) config("database.connections.{$name}.database"))
            : config("database.connections.{$name}.host").':'.config("database.connections.{$name}.port");

        try {
            $version = $connection->getServerVersion();
        } catch (Throwable) {
            $version = null;
        }

        return [
            'hostname' => (string) gethostname(),
            // Docker crée ce fichier à la racine de chaque conteneur.
            'inDocker' => file_exists('/.dockerenv'),
            'environment' => (string) app()->environment(),
            'php' => PHP_VERSION,
            'laravel' => app()->version(),
            'database' => [
                'driver' => $driver,
                'host' => $host,
                'version' => $version,
            ],
            'cache' => (string) config('cache.default'),
            'session' => (string) config('session.driver'),
        ];
    }
}
