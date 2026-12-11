<?php

namespace App\Http\Controllers;

use App\Http\Requests\SupplierRequest;
use App\Models\Purchase;
use App\Models\Supplier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SupplierController extends Controller
{
    /**
     * La liste des fournisseurs, avec le total acheté chez chacun.
     */
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q'));

        $suppliers = Supplier::query()
            ->withCount('purchases')
            ->withSum('purchases as total_purchased', 'total')
            ->withMax('purchases as last_purchase_at', 'purchased_at')
            ->when($search !== '', fn ($query) => $query->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('contact_name', 'like', "%{$search}%")
                ->orWhere('phone', 'like', "%{$search}%")))
            ->orderBy('name')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Supplier $supplier) => [
                ...$supplier->only(['id', 'name', 'contact_name', 'phone', 'email', 'address', 'notes']),
                'purchases_count' => (int) $supplier->getAttribute('purchases_count'),
                'total_purchased' => (int) $supplier->getAttribute('total_purchased'),
                'last_purchase_at' => $supplier->getAttribute('last_purchase_at'),
            ]);

        return Inertia::render('suppliers/index', [
            'suppliers' => $suppliers,
            'search' => $search,
            'summary' => [
                'count' => Supplier::query()->count(),
                'month' => (int) Purchase::query()->where('purchased_at', '>=', now()->startOfMonth())->sum('total'),
            ],
        ]);
    }

    /**
     * La fiche d'un fournisseur et ses approvisionnements.
     */
    public function show(Supplier $supplier): Response
    {
        return Inertia::render('suppliers/show', [
            'supplier' => $supplier,
            'purchases' => $supplier->purchases()->withCount('items')->latest('purchased_at')->paginate(10),
            'stats' => [
                'count' => $supplier->purchases()->count(),
                'total' => (int) $supplier->purchases()->sum('total'),
                'last' => $supplier->purchases()->max('purchased_at'),
            ],
        ]);
    }

    public function store(SupplierRequest $request): RedirectResponse
    {
        $supplier = Supplier::query()->create($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => "Fournisseur « {$supplier->name} » ajouté."]);

        return back();
    }

    public function update(SupplierRequest $request, Supplier $supplier): RedirectResponse
    {
        $supplier->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Fournisseur modifié.']);

        return back();
    }

    public function destroy(Supplier $supplier): RedirectResponse
    {
        $supplier->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Fournisseur supprimé.']);

        return to_route('suppliers.index');
    }
}
