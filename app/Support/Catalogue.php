<?php

namespace App\Support;

use App\Models\ProductVariant;

/**
 * La liste des articles vendables (un format = un article), utilisée par la
 * caisse et par le formulaire d'approvisionnement.
 */
final class Catalogue
{
    /**
     * @param  bool  $withCost  le prix d'achat n'est envoyé qu'à l'administrateur
     * @return list<array{id: int, product: string, name: string, category: string, price: int, cost?: int, stock: int, low_stock_threshold: int}>
     */
    public static function variants(bool $withCost = true): array
    {
        $variants = ProductVariant::query()
            ->join('products', 'products.id', '=', 'product_variants.product_id')
            ->orderBy('products.name')
            ->orderBy('product_variants.id')
            ->get([
                'product_variants.id',
                'product_variants.name',
                'product_variants.price',
                'product_variants.cost',
                'product_variants.stock',
                'product_variants.low_stock_threshold',
                'products.name as product_name',
                'products.category as product_category',
            ])
            ->map(fn (ProductVariant $variant) => [
                'id' => $variant->id,
                'product' => (string) $variant->getAttribute('product_name'),
                'name' => $variant->name,
                'category' => (string) $variant->getAttribute('product_category'),
                'price' => $variant->price,
                ...($withCost ? ['cost' => $variant->cost] : []),
                'stock' => $variant->stock,
                'low_stock_threshold' => $variant->low_stock_threshold,
            ]);

        return array_values($variants->all());
    }
}
