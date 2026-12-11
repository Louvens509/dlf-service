// La "forme" des données produits envoyées par Laravel.
// TypeScript s'en sert pour vérifier qu'on utilise les bons champs.

export type ProductCategory = 'parfum' | 'liquide' | 'autre';

export type CategoryOption = {
    value: ProductCategory;
    label: string;
};

export type ProductVariant = {
    id: number;
    product_id: number;
    name: string;
    price: number;
    cost: number;
    stock: number;
    low_stock_threshold: number;
};

export type Product = {
    id: number;
    name: string;
    category: ProductCategory;
    description: string | null;
    variants: ProductVariant[];
};
