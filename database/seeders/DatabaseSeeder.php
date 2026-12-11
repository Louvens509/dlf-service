<?php

namespace Database\Seeders;

use App\Enums\ProductCategory;
use App\Enums\StockMovementType;
use App\Enums\UserRole;
use App\Models\Customer;
use App\Models\Product;
use App\Models\User;
use App\Services\StockService;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Remplit la base avec un compte de démonstration, un petit catalogue
     * et un historique d'activité (ventes, achats, dépenses).
     *
     * On peut relancer "php artisan db:seed" sans risque : le compte n'est pas
     * recréé en double et le reste n'est ajouté que si la base est vide.
     */
    public function run(): void
    {
        $demo = User::query()->firstOrCreate(
            ['email' => config('demo.email')],
            [
                'name' => 'Compte démo',
                'password' => Hash::make((string) config('demo.password')),
                'email_verified_at' => now(),
            ],
        );

        // Le compte démo gère la boutique : il est administrateur et déjà validé.
        $demo->forceFill(['is_admin' => true, 'approved_at' => $demo->approved_at ?? now()])->save();

        if (! Product::query()->exists()) {
            DB::transaction(function () {
                $stock = app(StockService::class);
                $openedAt = now()->subDays(46)->setTime(8, 0);

                foreach ($this->catalogue() as $item) {
                    $product = Product::query()->create([
                        'name' => $item['name'],
                        'category' => $item['category'],
                        'description' => $item['description'],
                    ]);

                    // Le stock de départ passe par le service : il apparaît dans le journal des mouvements.
                    foreach ($item['variants'] as $data) {
                        $variant = $product->variants()->create([...$data, 'stock' => 0]);
                        $stock->move($variant, $data['stock'], StockMovementType::Initial, at: $openedAt);
                    }
                }
            });
        }

        // Clients, fournisseurs et six semaines de ventes (seulement si aucune vente n'existe).
        $this->call(DemoBusinessSeeder::class);

        $this->roleAccounts();
    }

    /**
     * Un compte vendeur et un compte client de démonstration. Le client est relié
     * au client qui a le plus d'achats, pour que son espace ait quelque chose à montrer.
     */
    private function roleAccounts(): void
    {
        $seller = $this->demoAccount((string) config('demo.seller_email'), 'Vendeur démo');
        $seller->assignRole(UserRole::Seller);

        $client = $this->demoAccount((string) config('demo.customer_email'), 'Client démo');
        $client->forceFill(['role' => UserRole::Customer])->save();

        if ($client->customer()->doesntExist()) {
            Customer::query()
                ->whereNull('user_id')
                ->withCount('sales')
                ->orderByDesc('sales_count')
                ->first()
                ?->forceFill(['user_id' => $client->id])
                ->save();
        }

        $client->linkCustomer();
    }

    private function demoAccount(string $email, string $name): User
    {
        $user = User::query()->firstOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'password' => Hash::make((string) config('demo.password')),
                'email_verified_at' => now(),
            ],
        );

        $user->forceFill(['is_admin' => false, 'approved_at' => $user->approved_at ?? now()])->save();

        return $user;
    }

    /**
     * Le catalogue de démonstration (prix en gourdes).
     * Quelques formats sont volontairement en stock bas ou épuisés,
     * pour que les alertes du tableau de bord aient quelque chose à montrer.
     *
     * @return list<array{name: string, category: ProductCategory, description: string|null, variants: list<array{name: string, price: int, cost: int, stock: int, low_stock_threshold: int}>}>
     */
    private function catalogue(): array
    {
        return [
            [
                'name' => 'Parfum Vanille ambrée',
                'category' => ProductCategory::Parfum,
                'description' => 'Note douce et chaude, la meilleure vente.',
                'variants' => [
                    ['name' => 'Flacon 50 ml', 'price' => 1500, 'cost' => 900, 'stock' => 24, 'low_stock_threshold' => 5],
                    ['name' => 'Flacon 100 ml', 'price' => 2500, 'cost' => 1500, 'stock' => 3, 'low_stock_threshold' => 5],
                ],
            ],
            [
                'name' => 'Parfum Bois de santal',
                'category' => ProductCategory::Parfum,
                'description' => 'Note boisée, plutôt pour homme.',
                'variants' => [
                    ['name' => 'Flacon 50 ml', 'price' => 1800, 'cost' => 1100, 'stock' => 12, 'low_stock_threshold' => 5],
                    ['name' => 'Recharge 250 ml', 'price' => 4000, 'cost' => 2600, 'stock' => 0, 'low_stock_threshold' => 2],
                ],
            ],
            [
                'name' => 'Parfum Fleur de coton',
                'category' => ProductCategory::Parfum,
                'description' => null,
                'variants' => [
                    ['name' => 'Flacon 30 ml', 'price' => 900, 'cost' => 500, 'stock' => 40, 'low_stock_threshold' => 8],
                ],
            ],
            [
                'name' => 'Javel',
                'category' => ProductCategory::Liquide,
                'description' => 'Eau de Javel concentrée.',
                'variants' => [
                    ['name' => 'Gallon', 'price' => 500, 'cost' => 300, 'stock' => 30, 'low_stock_threshold' => 6],
                    ['name' => 'Demi-gallon', 'price' => 300, 'cost' => 180, 'stock' => 4, 'low_stock_threshold' => 6],
                ],
            ],
            [
                'name' => 'Savon liquide',
                'category' => ProductCategory::Liquide,
                'description' => 'Pour la vaisselle et le ménage.',
                'variants' => [
                    ['name' => 'Gallon', 'price' => 1200, 'cost' => 750, 'stock' => 15, 'low_stock_threshold' => 5],
                    ['name' => 'Litre', 'price' => 450, 'cost' => 260, 'stock' => 2, 'low_stock_threshold' => 5],
                ],
            ],
            [
                'name' => 'Désinfectant citron',
                'category' => ProductCategory::Liquide,
                'description' => null,
                'variants' => [
                    ['name' => 'Gallon', 'price' => 900, 'cost' => 550, 'stock' => 0, 'low_stock_threshold' => 4],
                ],
            ],
            [
                'name' => 'Assouplissant',
                'category' => ProductCategory::Liquide,
                'description' => 'Parfum lavande.',
                'variants' => [
                    ['name' => 'Gallon', 'price' => 1000, 'cost' => 600, 'stock' => 18, 'low_stock_threshold' => 5],
                ],
            ],
            [
                'name' => 'Flacon vide',
                'category' => ProductCategory::Autre,
                'description' => 'Pour reconditionner les parfums.',
                'variants' => [
                    ['name' => '50 ml', 'price' => 75, 'cost' => 35, 'stock' => 120, 'low_stock_threshold' => 20],
                    ['name' => 'Vaporisateur', 'price' => 150, 'cost' => 80, 'stock' => 6, 'low_stock_threshold' => 10],
                ],
            ],
        ];
    }
}
