<?php

namespace Database\Seeders;

use App\Enums\ExpenseCategory;
use App\Enums\PaymentMethod;
use App\Models\Customer;
use App\Models\Expense;
use App\Models\ProductVariant;
use App\Models\Sale;
use App\Models\Supplier;
use App\Models\User;
use App\Services\PurchaseService;
use App\Services\SaleService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;

/**
 * Six semaines d'activité fictive : clients, fournisseurs, ventes, livraisons
 * et dépenses, pour que le tableau de bord et les rapports aient de quoi montrer.
 *
 * Les ventes et achats passent par les VRAIS services de l'application :
 * le stock, les numéros (V-00001...) et l'historique des mouvements restent cohérents.
 */
class DemoBusinessSeeder extends Seeder
{
    private const DAYS = 45;

    public function __construct(
        private readonly SaleService $sales,
        private readonly PurchaseService $purchases,
    ) {}

    public function run(): void
    {
        // Déjà fait (ou des ventes réelles existent) : on ne touche à rien.
        if (Sale::query()->exists() || ! ProductVariant::query()->exists()) {
            return;
        }

        // Toujours les mêmes données "aléatoires" d'une installation à l'autre.
        mt_srand(2026);

        // Les ventes sont enregistrées au nom du compte de démonstration.
        $user = User::query()->where('email', config('demo.email'))->first();
        if ($user) {
            Auth::setUser($user);
        }

        $customers = $this->customers();
        $suppliers = $this->suppliers();
        $start = CarbonImmutable::today()->subDays(self::DAYS);

        for ($day = 0; $day <= self::DAYS; $day++) {
            $date = $start->addDays($day);

            // Une livraison tous les 6 jours, mais plus rien la dernière semaine et demie :
            // quelques formats arrivent sous leur seuil, les alertes ont de quoi montrer.
            if ($day % 6 === 0 && $day < self::DAYS - 10) {
                $this->restock($date->setTime(8, 30), $suppliers, 0.9);
            }

            $this->expenses($date);

            // Plus de monde le samedi, moins le dimanche.
            $count = match ($date->dayOfWeek) {
                0 => mt_rand(1, 3),
                6 => mt_rand(5, 9),
                default => mt_rand(3, 6),
            };

            for ($i = 0; $i < $count; $i++) {
                $at = $date->setTime(mt_rand(8, 18), mt_rand(0, 59));

                if ($at->isFuture()) {
                    continue;
                }

                $this->sell($at, $customers);
            }
        }

        $this->settleOldCredits();

        Auth::forgetUser();
    }

    /**
     * @return Collection<int, Customer>
     */
    private function customers(): Collection
    {
        $people = [
            ['Marie-Claude Joseph', '+509 37 12 4580', 'Delmas 33'],
            ['Jean-Robert Pierre', '+509 34 88 1022', 'Pétion-Ville'],
            ['Nadège Louis', '+509 38 45 9031', 'Carrefour'],
            ['Wilson Charles', '+509 31 07 6644', 'Tabarre'],
            ['Fabienne Etienne', '+509 36 20 1178', 'Croix-des-Bouquets'],
            ['Salon Belle Femme', '+509 29 40 5512', 'Delmas 75'],
            ['Restaurant Chez Tante Rose', '+509 28 13 0090', 'Lalue'],
            ['Kervens Desir', '+509 33 61 2207', 'Turgeau'],
            ['Guerline Saint-Fleur', '+509 37 99 4410', 'Kenscoff'],
            ['Hôtel Le Flamboyant', '+509 22 45 7700', 'Pétion-Ville'],
        ];

        return collect($people)->map(fn ($p) => Customer::query()->create([
            'name' => $p[0],
            'phone' => $p[1],
            'address' => $p[2],
        ]));
    }

    /**
     * @return Collection<int, Supplier>
     */
    private function suppliers(): Collection
    {
        return collect([
            ['Distribution Caraïbes', 'Marc Antoine', '+509 22 10 4455'],
            ['Parfums d’Orient Import', 'Sabine Noël', '+509 29 33 8120'],
            ['Chimie Plus Haïti', 'Ronald Baptiste', '+509 28 77 0315'],
        ])->map(fn ($s) => Supplier::query()->create([
            'name' => $s[0],
            'contact_name' => $s[1],
            'phone' => $s[2],
        ]));
    }

    /**
     * Rachète les formats qui baissent, chez un fournisseur au hasard.
     *
     * @param  Collection<int, Supplier>  $suppliers
     */
    private function restock(CarbonImmutable $at, Collection $suppliers, float $chance): void
    {
        $items = ProductVariant::query()
            ->get()
            ->filter(fn (ProductVariant $v) => $v->stock < $v->low_stock_threshold * 3 && mt_rand(1, 100) <= $chance * 100)
            ->map(fn (ProductVariant $v) => [
                'variant_id' => $v->id,
                'quantity' => max(1, $v->low_stock_threshold * 5 - $v->stock),
                'unit_cost' => $v->cost,
            ]);

        // array_values() : une vraie liste [0, 1, 2...], comme celle d'un formulaire.
        $items = array_values($items->all());

        if ($items === []) {
            return;
        }

        $this->purchases->create([
            'supplier_id' => $suppliers->random()->id,
            'items' => $items,
        ], $at);
    }

    /**
     * Une vente de 1 à 3 articles, payée surtout en espèces ou MonCash.
     *
     * @param  Collection<int, Customer>  $customers
     */
    private function sell(CarbonImmutable $at, Collection $customers): void
    {
        $available = ProductVariant::query()->where('stock', '>', 0)->get();

        if ($available->isEmpty()) {
            return;
        }

        // Mélange piloté par mt_rand() : mêmes données à chaque installation (voir mt_srand).
        $picked = $available
            ->sortBy(fn () => mt_rand())
            ->take(mt_rand(1, min(3, $available->count())))
            ->map(fn (ProductVariant $v) => [
                'variant_id' => $v->id,
                'quantity' => min($v->stock, mt_rand(1, 100) <= 75 ? 1 : mt_rand(2, 3)),
                'unit_price' => $v->price,
            ]);

        $items = array_values($picked->all());

        $roll = mt_rand(1, 100);
        $method = match (true) {
            $roll <= 48 => PaymentMethod::Cash,
            $roll <= 74 => PaymentMethod::MonCash,
            $roll <= 82 => PaymentMethod::NatCash,
            $roll <= 87 => PaymentMethod::Card,
            $roll <= 90 => PaymentMethod::Transfer,
            default => PaymentMethod::Credit,
        };

        // Les ventes à crédit ont toujours un client ; les autres, 4 fois sur 10.
        $customer = $method === PaymentMethod::Credit || mt_rand(1, 100) <= 40
            ? $customers->random()
            : null;

        $subtotal = array_sum(array_map(fn ($i) => $i['quantity'] * $i['unit_price'], $items));

        $this->sales->create([
            'customer_id' => $customer?->id,
            'payment_method' => $method->value,
            // Petite remise de temps en temps pour les bons clients.
            'discount' => $customer && mt_rand(1, 100) <= 15 ? (int) (round($subtotal * 0.05 / 25) * 25) : 0,
            'amount_paid' => $method === PaymentMethod::Credit ? (int) (round($subtotal * mt_rand(0, 5) / 10 / 50) * 50) : null,
            'items' => $items,
        ], $at);
    }

    /**
     * Les charges de la boutique : loyer, électricité, transport, emballages.
     */
    private function expenses(CarbonImmutable $date): void
    {
        $add = fn (ExpenseCategory $category, string $description, int $amount, PaymentMethod $method = PaymentMethod::Cash) => Expense::query()->create([
            'user_id' => Auth::id(),
            'category' => $category,
            'description' => $description,
            'amount' => $amount,
            'payment_method' => $method,
            'spent_on' => $date->toDateString(),
        ]);

        if ($date->day === 1) {
            $add(ExpenseCategory::Rent, 'Loyer de la boutique — '.$date->translatedFormat('F'), 15000, PaymentMethod::Transfer);
            $add(ExpenseCategory::Salaries, 'Salaire de l’aide-vendeuse', 12000);
        }

        if ($date->day === 15) {
            $add(ExpenseCategory::Utilities, 'Électricité (EDH) et eau', 3200, PaymentMethod::MonCash);
        }

        if ($date->dayOfWeek === 1) {
            $add(ExpenseCategory::Transport, 'Transport marchandise (tap-tap)', mt_rand(6, 15) * 100);
        }

        if ($date->day === 10 || $date->day === 25) {
            $add(ExpenseCategory::Packaging, 'Sachets et étiquettes', mt_rand(8, 20) * 100);
        }

        if ($date->day === 20) {
            $add(ExpenseCategory::Marketing, 'Publicité sponsorisée sur les réseaux', 2500, PaymentMethod::Card);
        }
    }

    /**
     * La plupart des vieux crédits ont été remboursés ; les récents sont encore dus.
     */
    private function settleOldCredits(): void
    {
        Sale::query()
            ->whereColumn('amount_paid', '<', 'total')
            ->where('sold_at', '<', now()->subDays(12))
            ->get()
            ->each(function (Sale $sale) {
                if (mt_rand(1, 100) <= 80) {
                    $sale->update(['amount_paid' => $sale->total]);
                }
            });
    }
}
