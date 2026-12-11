<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $sale_id
 * @property int|null $product_variant_id
 * @property string $product_name
 * @property string $variant_name
 * @property int $quantity
 * @property int $unit_price
 * @property int $unit_cost
 * @property int $total
 */
#[Fillable(['product_variant_id', 'product_name', 'variant_name', 'quantity', 'unit_price', 'unit_cost', 'total'])]
// Le prix d'achat sert aux calculs de bénéfice (côté serveur) : il n'est jamais envoyé à l'écran.
#[Hidden(['unit_cost'])]
class SaleItem extends Model
{
    /**
     * @return BelongsTo<Sale, $this>
     */
    public function sale(): BelongsTo
    {
        return $this->belongsTo(Sale::class);
    }

    /**
     * @return BelongsTo<ProductVariant, $this>
     */
    public function variant(): BelongsTo
    {
        return $this->belongsTo(ProductVariant::class, 'product_variant_id');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'unit_price' => 'integer',
            'unit_cost' => 'integer',
            'total' => 'integer',
        ];
    }
}
