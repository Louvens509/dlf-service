<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Sale;
use App\Models\User;
use App\Support\ShopSettings;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * L'espace d'un client : le catalogue avec les prix, SES achats et ses reçus,
 * ce qu'il doit encore, et les numéros MonCash / NatCash pour payer.
 * Il ne voit rien d'autre (ni les autres clients, ni les chiffres de la boutique).
 */
class ClientAreaController extends Controller
{
    public function home(Request $request): Response
    {
        $customer = $this->user($request)->linkCustomer();

        $sales = $customer->sales()
            ->withCount('items')
            ->latest('sold_at')
            ->latest('id')
            ->get(['id', 'number', 'customer_id', 'subtotal', 'discount', 'total', 'amount_paid', 'payment_method', 'payment_reference', 'sold_at']);

        $last = $sales->first();

        return Inertia::render('client/home', [
            'sales' => $sales,
            'summary' => [
                'count' => $sales->count(),
                'spent' => (int) $sales->sum('total'),
                'due' => (int) $sales->sum('balance'),
                'lastPurchaseAt' => $last instanceof Sale ? $last->sold_at->toIso8601String() : null,
            ],
        ]);
    }

    /**
     * Les produits et leurs formats, avec le prix de vente et la disponibilité seulement.
     */
    public function catalogue(): Response
    {
        $products = Product::query()
            ->with('variants')
            ->orderBy('name')
            ->get()
            ->map(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'category' => $product->category->value,
                'categoryLabel' => $product->category->label(),
                'description' => $product->description,
                'variants' => array_values($product->variants->map(fn (ProductVariant $variant) => [
                    'id' => $variant->id,
                    'name' => $variant->name,
                    'price' => $variant->price,
                    'availability' => match (true) {
                        $variant->stock <= 0 => 'out',
                        $variant->stock <= $variant->low_stock_threshold => 'low',
                        default => 'available',
                    },
                ])->all()),
            ]);

        return Inertia::render('client/catalogue', [
            'products' => array_values($products->all()),
        ]);
    }

    /**
     * Le reçu d'un de SES achats (un client ne peut pas ouvrir celui d'un autre).
     */
    public function receipt(Request $request, Sale $sale): Response
    {
        $customer = $this->user($request)->linkCustomer();

        abort_unless($sale->customer_id === $customer->id, 404);

        return Inertia::render('client/receipt', [
            'sale' => $sale->load(['items', 'customer:id,name', 'user:id,name']),
            'shop' => ShopSettings::all(),
        ]);
    }

    private function user(Request $request): User
    {
        /** @var User */
        return $request->user();
    }
}
