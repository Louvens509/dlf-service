<?php

namespace App\Http\Controllers;

use App\Enums\StockMovementType;
use App\Models\ProductVariant;
use App\Services\StockService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class StockController extends Controller
{
    /**
     * Entrée rapide (ex. : on vient de recevoir 10 gallons)
     * ou sortie (casse, perte, usage interne).
     */
    public function store(Request $request, ProductVariant $variant, StockService $stock): RedirectResponse
    {
        $validated = $request->validate(
            [
                'quantity' => ['required', 'integer', 'min:1', 'max:100000'],
                'direction' => ['nullable', 'in:in,out'],
                'note' => ['nullable', 'string', 'max:255'],
            ],
            [],
            ['quantity' => 'quantité', 'note' => 'motif'],
        );

        $quantity = (int) $validated['quantity'];
        $isOut = ($validated['direction'] ?? 'in') === 'out';

        if ($isOut && $quantity > $variant->stock) {
            throw ValidationException::withMessages([
                'quantity' => "Il ne reste que {$variant->stock} en stock.",
            ]);
        }

        $stock->move(
            $variant,
            $isOut ? -$quantity : $quantity,
            $isOut ? StockMovementType::Out : StockMovementType::In,
            note: $validated['note'] ?? null,
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Stock mis à jour : {$variant->product->name} ({$variant->name}).",
        ]);

        return back();
    }
}
