<?php

namespace App\Http\Controllers;

use App\Http\Requests\PurchaseRequest;
use App\Models\Purchase;
use App\Models\Supplier;
use App\Services\PurchaseService;
use App\Support\Catalogue;
use App\Support\Period;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PurchaseController extends Controller
{
    public function __construct(private readonly PurchaseService $purchases) {}

    /**
     * L'historique des approvisionnements.
     */
    public function index(Request $request): Response
    {
        $period = Period::fromKey($request->query('periode'), 'all');
        $search = trim((string) $request->query('q'));

        $filtered = fn (): Builder => Purchase::query()
            ->when($period->from, fn ($q) => $q->whereBetween('purchased_at', [$period->from, $period->to]))
            ->when($search !== '', fn ($q) => $q->where(fn ($q) => $q
                ->where('number', 'like', "%{$search}%")
                ->orWhereHas('supplier', fn ($s) => $s->where('name', 'like', "%{$search}%"))));

        return Inertia::render('purchases/index', [
            'purchases' => $filtered()
                ->with(['supplier:id,name', 'user:id,name'])
                ->withCount('items')
                ->withSum('items as units', 'quantity')
                ->latest('purchased_at')
                ->latest('id')
                ->paginate(20)
                ->withQueryString(),
            'summary' => [
                'count' => $filtered()->count(),
                'total' => (int) $filtered()->sum('total'),
            ],
            'filters' => ['periode' => $period->key, 'q' => $search],
            'periods' => Period::options(),
        ]);
    }

    public function create(Request $request): Response
    {
        return Inertia::render('purchases/create', [
            'variants' => Catalogue::variants(),
            'suppliers' => Supplier::query()->orderBy('name')->get(['id', 'name']),
            // ?format=12 : pré-remplit la liste (lien "Racheter" depuis une alerte de stock).
            'preselected' => $request->integer('format') ?: null,
            // ?fournisseur=2 : bouton depuis la fiche du fournisseur.
            'preselectedSupplier' => $request->integer('fournisseur') ?: null,
        ]);
    }

    public function store(PurchaseRequest $request): RedirectResponse
    {
        /** @var array{supplier_id?: int|null, update_costs?: bool, notes?: string|null, items: list<array{variant_id: int, quantity: int, unit_cost: int}>} $data */
        $data = $request->validated();

        $purchase = $this->purchases->create($data);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Approvisionnement {$purchase->number} enregistré : le stock a été mis à jour."]);

        return to_route('purchases.show', $purchase);
    }

    public function show(Purchase $purchase): Response
    {
        return Inertia::render('purchases/show', [
            'purchase' => $purchase->load(['items', 'supplier', 'user:id,name']),
        ]);
    }

    public function destroy(Purchase $purchase): RedirectResponse
    {
        $this->purchases->cancel($purchase);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Approvisionnement {$purchase->number} annulé."]);

        return to_route('purchases.index');
    }
}
