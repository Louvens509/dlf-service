<?php

namespace App\Services;

use App\Enums\StockMovementType;
use App\Models\ProductVariant;
use App\Models\StockMovement;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

/**
 * Le SEUL endroit de l'application qui modifie le stock.
 *
 * Chaque changement (vente, achat, livraison, perte...) passe par move() :
 * le stock est mis à jour ET une ligne est ajoutée dans l'historique
 * (stock_movements). On sait donc toujours qui a fait quoi, et quand.
 */
class StockService
{
    /**
     * Ajoute (quantité positive) ou retire (quantité négative) du stock.
     */
    public function move(
        ProductVariant $variant,
        int $quantity,
        StockMovementType $type,
        ?string $reference = null,
        ?string $note = null,
        ?CarbonInterface $at = null,
    ): StockMovement {
        return DB::transaction(function () use ($variant, $quantity, $type, $reference, $note, $at) {
            // On relit le format en le "verrouillant" : deux ventes simultanées
            // ne peuvent pas lire le même stock et se marcher dessus.
            $fresh = ProductVariant::query()
                ->with('product:id,name')
                ->lockForUpdate()
                ->findOrFail($variant->id);

            $fresh->stock += $quantity;
            $fresh->save();

            // L'objet reçu en paramètre reflète aussi le nouveau stock.
            $variant->stock = $fresh->stock;

            return StockMovement::query()->create([
                'product_variant_id' => $fresh->id,
                'user_id' => Auth::id(),
                'product_name' => $fresh->product->name,
                'variant_name' => $fresh->name,
                'type' => $type,
                'quantity' => $quantity,
                'stock_after' => $fresh->stock,
                'reference' => $reference,
                'note' => $note,
                'created_at' => $at ?? now(),
            ]);
        });
    }
}
