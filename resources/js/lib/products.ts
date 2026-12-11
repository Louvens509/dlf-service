import type { ProductVariant } from '@/types';

/**
 * Un format est en "stock bas" quand il reste autant ou moins que le seuil d'alerte.
 */
export function isLowStock(variant: ProductVariant): boolean {
    return variant.stock <= variant.low_stock_threshold;
}
