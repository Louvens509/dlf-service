<?php

namespace App\Http\Controllers;

use App\Enums\ProductCategory;
use App\Enums\StockMovementType;
use App\Http\Requests\ProductRequest;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\StockService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function __construct(private readonly StockService $stock) {}

    /**
     * La liste des produits (page /produits), avec recherche et filtre par catégorie.
     */
    public function index(Request $request): Response
    {
        // ?categorie=parfum dans l'adresse => on ne garde que les parfums
        $category = ProductCategory::tryFrom((string) $request->query('categorie'));
        // ?q=vanille => recherche dans le nom du produit, sa description ou ses formats
        $search = trim((string) $request->query('q'));

        $products = Product::query()
            ->with('variants')
            ->when($category, fn ($query) => $query->where('category', $category))
            ->when($search !== '', fn ($query) => $query->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('description', 'like', "%{$search}%")
                ->orWhereHas('variants', fn ($v) => $v->where('name', 'like', "%{$search}%"))))
            ->orderBy('name')
            ->get();

        // Le vendeur voit les prix de vente et le stock, jamais les prix d'achat.
        if (! $request->user()?->isAdmin()) {
            $products->each(fn (Product $product) => $product->variants->each->makeHidden('cost'));
        }

        return Inertia::render('products/index', [
            'products' => $products,
            'categories' => ProductCategory::options(),
            'currentCategory' => $category?->value,
            'search' => $search,
        ]);
    }

    /**
     * Le formulaire "Nouveau produit".
     */
    public function create(): Response
    {
        return Inertia::render('products/create', [
            'categories' => ProductCategory::options(),
        ]);
    }

    /**
     * Enregistre un nouveau produit et ses formats.
     * Le stock de départ est enregistré comme un mouvement "Stock initial".
     */
    public function store(ProductRequest $request): RedirectResponse
    {
        // Une "transaction" : soit tout est enregistré, soit rien (en cas d'erreur).
        DB::transaction(function () use ($request) {
            $product = Product::query()->create($request->safe()->only(['name', 'category', 'description']));

            foreach ($request->variants() as $data) {
                $this->createVariant($product, $data);
            }
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Produit ajouté.']);

        return to_route('products.index');
    }

    /**
     * Le formulaire "Modifier le produit".
     */
    public function edit(Product $product): Response
    {
        return Inertia::render('products/edit', [
            'product' => $product->load('variants'),
            'categories' => ProductCategory::options(),
        ]);
    }

    /**
     * Enregistre les modifications d'un produit.
     * Les formats sont synchronisés : modifiés, ajoutés ou supprimés.
     * Un changement de stock est tracé comme un "Ajustement".
     */
    public function update(ProductRequest $request, Product $product): RedirectResponse
    {
        DB::transaction(function () use ($request, $product) {
            $product->update($request->safe()->only(['name', 'category', 'description']));

            $keptIds = [];

            foreach ($request->variants() as $data) {
                $variant = $data['id'] ? $product->variants()->find($data['id']) : null;

                if ($variant) {
                    // Format existant : on modifie tout sauf le stock...
                    $variant->update(Arr::except($data, ['id', 'stock']));

                    // ...qui passe par le service pour laisser une trace.
                    $difference = $data['stock'] - $variant->stock;
                    if ($difference !== 0) {
                        $this->stock->move($variant, $difference, StockMovementType::Adjustment, note: 'Modification du produit');
                    }
                } else {
                    $variant = $this->createVariant($product, $data);
                }

                $keptIds[] = $variant->id;
            }

            // Les formats retirés du formulaire sont supprimés.
            $product->variants()->whereNotIn('id', $keptIds)->delete();
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Produit modifié.']);

        return to_route('products.index');
    }

    /**
     * Supprime un produit (ses formats sont supprimés avec lui).
     * Les ventes passées gardent le nom du produit : l'historique reste juste.
     */
    public function destroy(Product $product): RedirectResponse
    {
        $product->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Produit supprimé.']);

        return to_route('products.index');
    }

    /**
     * Crée un format avec un stock à 0, puis ajoute le stock de départ.
     *
     * @param  array{id: int|null, name: string, price: int, cost: int, stock: int, low_stock_threshold: int}  $data
     */
    private function createVariant(Product $product, array $data): ProductVariant
    {
        $variant = $product->variants()->create([...Arr::except($data, ['id', 'stock']), 'stock' => 0]);
        $variant->setRelation('product', $product);

        if ($data['stock'] > 0) {
            $this->stock->move($variant, $data['stock'], StockMovementType::Initial);
        }

        return $variant;
    }
}
