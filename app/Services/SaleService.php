<?php

namespace App\Services;

use App\Enums\PaymentMethod;
use App\Enums\StockMovementType;
use App\Models\ProductVariant;
use App\Models\Sale;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Enregistre et annule les ventes.
 * Une vente fait baisser le stock ; l'annuler le remet.
 */
class SaleService
{
    public function __construct(private readonly StockService $stock) {}

    /**
     * @param  array{customer_id?: int|null, payment_method: string, payment_reference?: string|null, discount?: int|null, amount_paid?: int|null, notes?: string|null, items: list<array{variant_id: int, quantity: int, unit_price: int}>}  $data
     */
    public function create(array $data, ?CarbonInterface $soldAt = null): Sale
    {
        return DB::transaction(function () use ($data, $soldAt) {
            $variants = ProductVariant::query()
                ->with('product:id,name')
                ->whereIn('id', array_column($data['items'], 'variant_id'))
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            // 1. On vérifie qu'il y a assez de stock pour chaque article.
            foreach ($data['items'] as $index => $item) {
                $variant = $variants[$item['variant_id']];

                if ($item['quantity'] > $variant->stock) {
                    throw ValidationException::withMessages([
                        "items.{$index}.quantity" => "Stock insuffisant pour {$variant->label()} : il en reste {$variant->stock}.",
                    ]);
                }
            }

            // 2. Les montants.
            $subtotal = array_sum(array_map(fn ($item) => $item['quantity'] * $item['unit_price'], $data['items']));
            $discount = min((int) ($data['discount'] ?? 0), $subtotal);
            $total = $subtotal - $discount;
            $method = PaymentMethod::from($data['payment_method']);

            // Payé comptant => tout est payé. À crédit => seulement l'acompte éventuel.
            $amountPaid = $method === PaymentMethod::Credit
                ? min((int) ($data['amount_paid'] ?? 0), $total)
                : $total;

            $sale = Sale::query()->create([
                'customer_id' => $data['customer_id'] ?? null,
                'user_id' => Auth::id(),
                'subtotal' => $subtotal,
                'discount' => $discount,
                'total' => $total,
                'amount_paid' => $amountPaid,
                'payment_method' => $method,
                // Un n° de transaction n'a de sens que pour un paiement électronique.
                'payment_reference' => $method->hasReference() ? (trim((string) ($data['payment_reference'] ?? '')) ?: null) : null,
                'sold_at' => $soldAt ?? now(),
                'notes' => $data['notes'] ?? null,
            ]);

            // Le numéro dépend de l'id, connu seulement après l'insertion.
            // (forceFill : le numéro n'est volontairement pas modifiable depuis un formulaire.)
            $sale->forceFill(['number' => sprintf('V-%05d', $sale->id)])->save();

            // 3. Les lignes de la vente, et la sortie de stock correspondante.
            foreach ($data['items'] as $item) {
                $variant = $variants[$item['variant_id']];

                $sale->items()->create([
                    'product_variant_id' => $variant->id,
                    'product_name' => $variant->product->name,
                    'variant_name' => $variant->name,
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'unit_cost' => $variant->cost,
                    'total' => $item['quantity'] * $item['unit_price'],
                ]);

                $this->stock->move($variant, -$item['quantity'], StockMovementType::Sale, $sale->number, at: $soldAt);
            }

            return $sale;
        });
    }

    /**
     * Annule une vente : les articles reviennent en stock, puis la vente est supprimée.
     */
    public function cancel(Sale $sale): void
    {
        DB::transaction(function () use ($sale) {
            foreach ($sale->items()->with('variant.product')->get() as $item) {
                if ($item->variant) {
                    $this->stock->move($item->variant, $item->quantity, StockMovementType::Cancellation, $sale->number, 'Vente annulée');
                }
            }

            $sale->delete();
        });
    }
}
