<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $purchase_id
 * @property int|null $product_variant_id
 * @property string $product_name
 * @property string $variant_name
 * @property int $quantity
 * @property int $unit_cost
 * @property int $total
 */
#[Fillable(['product_variant_id', 'product_name', 'variant_name', 'quantity', 'unit_cost', 'total'])]
class PurchaseItem extends Model
{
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
            'unit_cost' => 'integer',
            'total' => 'integer',
        ];
    }
}
