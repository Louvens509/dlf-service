import { Head } from '@inertiajs/react';
import ProductController from '@/actions/App/Http/Controllers/ProductController';
import Heading from '@/components/heading';
import ProductForm from '@/components/products/product-form';
import type { CategoryOption } from '@/types';

export default function ProductsCreate({
    categories,
}: {
    categories: CategoryOption[];
}) {
    return (
        <>
            <Head title="Nouveau produit" />
            <div className="mx-auto w-full max-w-4xl p-4 md:p-6">
                <Heading
                    title="Nouveau produit"
                    description="Ajoute un parfum, un liquide ou un autre article, avec ses formats."
                />
                <ProductForm categories={categories} />
            </div>
        </>
    );
}

ProductsCreate.layout = {
    breadcrumbs: [
        { title: 'Produits', href: ProductController.index() },
        { title: 'Nouveau produit', href: ProductController.create() },
    ],
};
