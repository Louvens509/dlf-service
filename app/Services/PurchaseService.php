<?php

namespace App\Services;

use App\Enums\StockMovementType;
use App\Models\ProductVariant;
use App\Models\Purchase;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Enregistre et annule les approvisionnements (achats chez un fournisseur).
 * Un approvisionnement fait monter le stock et peut mettre à jour le prix d'achat.
 */
class PurchaseService
{
    public function __construct(private readonly StockService $stock) {}

    /**
     * @param  array{supplier_id?: int|null, update_costs?: bool, notes?: string|null, items: list<array{variant_id: int, quantity: int, unit_cost: int}>}  $data
     */
    public function create(array $data, ?CarbonInterface $purchasedAt = null): Purchase
    {
        return DB::transaction(function () use ($data, $purchasedAt) {
            $variants = ProductVariant::query()
                ->with('product:id,name')
                ->whereIn('id', array_column($data['items'], 'variant_id'))
                ->get()
                ->keyBy('id');

            $purchase = Purchase::query()->create([
                'supplier_id' => $data['supplier_id'] ?? null,
                'user_id' => Auth::id(),
                'total' => array_sum(array_map(fn ($item) => $item['quantity'] * $item['unit_cost'], $data['items'])),
                'purchased_at' => $purchasedAt ?? now(),
                'notes' => $data['notes'] ?? null,
            ]);

            $number = sprintf('A-%05d', $purchase->id);
            // (forceFill : le numéro n'est volontairement pas modifiable depuis un formulaire.)
            $purchase->forceFill(['number' => $number])->save();

            foreach ($data['items'] as $item) {
                $variant = $variants[$item['variant_id']];

                $purchase->items()->create([
                    'product_variant_id' => $variant->id,
                    'product_name' => $variant->product->name,
                    'variant_name' => $variant->name,
                    'quantity' => $item['quantity'],
                    'unit_cost' => $item['unit_cost'],
                    'total' => $item['quantity'] * $item['unit_cost'],
                ]);

                // Le dernier prix payé devient le nouveau prix d'achat (pour calculer les bénéfices).
                if ($data['update_costs'] ?? true) {
                    $variant->update(['cost' => $item['unit_cost']]);
                }

                $this->stock->move($variant, $item['quantity'], StockMovementType::Purchase, $number, at: $purchasedAt);
            }

            return $purchase;
        });
    }

    /**
     * Annule un approvisionnement : la marchandise ressort du stock.
     * Impossible si une partie a déjà été vendue (le stock deviendrait négatif).
     */
    public function cancel(Purchase $purchase): void
    {
        DB::transaction(function () use ($purchase) {
            foreach ($purchase->items()->with('variant.product')->get() as $item) {
                if (! $item->variant) {
                    continue;
                }

                if ($item->variant->stock < $item->quantity) {
                    throw ValidationException::withMessages([
                        'purchase' => "Impossible d'annuler : une partie de « {$item->variant->label()} » a déjà été vendue.",
                    ]);
                }

                $this->stock->move($item->variant, -$item->quantity, StockMovementType::Cancellation, $purchase->number, 'Approvisionnement annulé');
            }

            $purchase->delete();
        });
    }
}
