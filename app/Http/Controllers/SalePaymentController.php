<?php

namespace App\Http\Controllers;

use App\Models\Sale;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SalePaymentController extends Controller
{
    /**
     * Le client rembourse tout ou partie d'une vente à crédit.
     */
    public function store(Request $request, Sale $sale): RedirectResponse
    {
        SaleController::ensureCanSee($request, $sale);

        $validated = $request->validate(
            ['amount' => ['required', 'integer', 'min:1', 'max:'.max(1, $sale->balance)]],
            ['amount.max' => 'Le client ne doit que :max HTG sur cette vente.'],
            ['amount' => 'montant'],
        );

        $sale->increment('amount_paid', (int) $validated['amount']);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $sale->balance === 0 ? 'Paiement enregistré : la vente est soldée.' : 'Paiement enregistré.',
        ]);

        return back();
    }
}
