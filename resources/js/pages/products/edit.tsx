import { Head } from '@inertiajs/react';
import ProductController from '@/actions/App/Http/Controllers/ProductController';
import Heading from '@/components/heading';
import ProductForm from '@/components/products/product-form';
import type { CategoryOption, Product } from '@/types';

export default function ProductsEdit({
    product,
    categories,
}: {
    product: Product;
    categories: CategoryOption[];
}) {
    return (
        <>
            <Head title={`Modifier ${product.name}`} />
            <div className="mx-auto w-full max-w-4xl p-4 md:p-6">
                <Heading
                    title={`Modifier « ${product.name} »`}
                    description="Change le nom, la catégorie, les prix ou les formats."
                />
                <ProductForm categories={categories} product={product} />
            </div>
        </>
    );
}

ProductsEdit.layout = {
    breadcrumbs: [
        { title: 'Produits', href: ProductController.index() },
        { title: 'Modifier', href: '' },
    ],
};
