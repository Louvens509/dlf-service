<?php

namespace App\Http\Controllers;

use App\Enums\PaymentMethod;
use App\Http\Requests\SaleRequest;
use App\Models\Customer;
use App\Models\Sale;
use App\Models\User;
use App\Services\SaleService;
use App\Support\Catalogue;
use App\Support\Period;
use App\Support\ShopSettings;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class SaleController extends Controller
{
    public function __construct(private readonly SaleService $sales) {}

    /**
     * L'historique des ventes, filtrable par période, statut de paiement et recherche.
     */
    public function index(Request $request): Response
    {
        $period = Period::fromKey($request->query('periode'), '30d');
        $status = in_array($request->query('statut'), ['payee', 'credit'], true) ? (string) $request->query('statut') : null;
        $search = trim((string) $request->query('q'));
        /** @var User $user */
        $user = $request->user();

        $filtered = fn (): Builder => Sale::query()
            // Un vendeur ne voit que les ventes qu'il a faites lui-même.
            ->when($user->isSeller(), fn ($q) => $q->where('user_id', $user->id))
            ->when($period->from, fn ($q) => $q->whereBetween('sold_at', [$period->from, $period->to]))
            ->when($status === 'payee', fn ($q) => $q->whereColumn('amount_paid', '>=', 'total'))
            ->when($status === 'credit', fn ($q) => $q->whereColumn('amount_paid', '<', 'total'))
            ->when($search !== '', fn ($q) => $q->where(fn ($q) => $q
                ->where('number', 'like', "%{$search}%")
                ->orWhereHas('customer', fn ($c) => $c->where('name', 'like', "%{$search}%"))));

        return Inertia::render('sales/index', [
            'sales' => $filtered()
                ->with(['customer:id,name', 'user:id,name'])
                ->withCount('items')
                ->latest('sold_at')
                ->latest('id')
                ->paginate(20)
                ->withQueryString(),
            'summary' => [
                'count' => $filtered()->count(),
                'revenue' => (int) $filtered()->sum('total'),
                'due' => (int) $filtered()->sum(DB::raw('total - amount_paid')),
            ],
            'filters' => ['periode' => $period->key, 'statut' => $status, 'q' => $search],
            'periods' => Period::options(),
            'paymentMethods' => PaymentMethod::options(),
        ]);
    }

    /**
     * La caisse : choisir les articles, le client et le paiement.
     */
    public function create(Request $request): Response
    {
        return Inertia::render('sales/create', [
            // Les prix d'achat restent cachés au vendeur.
            'variants' => Catalogue::variants(withCost: (bool) $request->user()?->isAdmin()),
            'customers' => Customer::query()->orderBy('name')->get(['id', 'name', 'phone']),
            'paymentMethods' => PaymentMethod::options(),
            // ?client=3 : la vente est déjà au nom de ce client (bouton depuis sa fiche).
            'preselectedCustomer' => $request->integer('client') ?: null,
        ]);
    }

    public function store(SaleRequest $request): RedirectResponse
    {
        /** @var array{customer_id?: int|null, payment_method: string, payment_reference?: string|null, discount?: int|null, amount_paid?: int|null, notes?: string|null, items: list<array{variant_id: int, quantity: int, unit_price: int}>} $data */
        $data = $request->validated();

        $sale = $this->sales->create($data);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Vente {$sale->number} enregistrée."]);

        return to_route('sales.show', $sale);
    }

    /**
     * Le détail d'une vente, présenté comme un reçu imprimable.
     */
    public function show(Request $request, Sale $sale): Response
    {
        self::ensureCanSee($request, $sale);

        return Inertia::render('sales/show', [
            'sale' => $sale->load(['items', 'customer', 'user:id,name']),
            // Nom, adresse et téléphone de la boutique, imprimés en haut du reçu.
            'shop' => ShopSettings::all(),
        ]);
    }

    /**
     * Annule la vente : les articles reviennent en stock.
     */
    public function destroy(Sale $sale): RedirectResponse
    {
        $this->sales->cancel($sale);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Vente {$sale->number} annulée, le stock a été remis."]);

        return to_route('sales.index');
    }

    /**
     * Un vendeur n'ouvre que ses propres ventes ; l'administrateur les voit toutes.
     */
    public static function ensureCanSee(Request $request, Sale $sale): void
    {
        $user = $request->user();

        abort_if(
            $user instanceof User && $user->isSeller() && $sale->user_id !== $user->id,
            403,
            "Cette vente a été faite par quelqu'un d'autre.",
        );
    }
}
