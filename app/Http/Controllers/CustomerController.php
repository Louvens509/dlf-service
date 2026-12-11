<?php

namespace App\Http\Controllers;

use App\Http\Requests\CustomerRequest;
use App\Models\Customer;
use App\Models\Sale;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class CustomerController extends Controller
{
    /**
     * Le carnet des clients, avec ce que chacun a acheté et ce qu'il doit encore.
     */
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q'));

        $customers = Customer::query()
            ->withCount('sales')
            ->withSum('sales as total_spent', 'total')
            ->withSum('sales as total_paid', 'amount_paid')
            ->withMax('sales as last_sale_at', 'sold_at')
            ->when($search !== '', fn ($query) => $query->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('phone', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%")))
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Customer $customer) => [
                ...$customer->only(['id', 'name', 'phone', 'email', 'address', 'notes']),
                'sales_count' => (int) $customer->getAttribute('sales_count'),
                'total_spent' => (int) $customer->getAttribute('total_spent'),
                'balance' => (int) $customer->getAttribute('total_spent') - (int) $customer->getAttribute('total_paid'),
                'last_sale_at' => $customer->getAttribute('last_sale_at'),
            ]);

        return Inertia::render('customers/index', [
            'customers' => $customers,
            'search' => $search,
            'summary' => [
                'count' => Customer::query()->count(),
                // Pour un vendeur : seulement ce qui reste à encaisser sur ses propres ventes.
                'receivable' => (int) Sale::query()
                    ->whereNotNull('customer_id')
                    ->when($request->user()?->isSeller(), fn ($q) => $q->where('user_id', $request->user()?->id))
                    ->sum(DB::raw('total - amount_paid')),
            ],
        ]);
    }

    /**
     * La fiche d'un client : ses coordonnées, ses achats et sa dette.
     */
    public function show(Request $request, Customer $customer): Response
    {
        $sales = $customer->sales()
            // Un vendeur ne voit, dans la liste, que les ventes qu'il a faites lui-même.
            ->when($request->user()?->isSeller(), fn ($q) => $q->where('user_id', $request->user()?->id))
            ->withCount('items')
            ->latest('sold_at')
            ->paginate(10);

        return Inertia::render('customers/show', [
            'customer' => $customer,
            'sales' => $sales,
            'stats' => [
                'count' => $customer->sales()->count(),
                'total' => (int) $customer->sales()->sum('total'),
                'balance' => (int) $customer->sales()->sum(DB::raw('total - amount_paid')),
                'first' => $customer->sales()->min('sold_at'),
            ],
        ]);
    }

    public function store(CustomerRequest $request): RedirectResponse
    {
        $customer = Customer::query()->create($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => "Client « {$customer->name} » ajouté."]);

        return back();
    }

    public function update(CustomerRequest $request, Customer $customer): RedirectResponse
    {
        $customer->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Client modifié.']);

        return back();
    }

    /**
     * Supprime le client. Ses ventes restent (sans nom de client).
     */
    public function destroy(Customer $customer): RedirectResponse
    {
        $customer->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Client supprimé.']);

        return to_route('customers.index');
    }
}
