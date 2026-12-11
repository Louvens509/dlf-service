import { Head, Link } from '@inertiajs/react';
import { AlertTriangle, Package, Pencil, Plus } from 'lucide-react';
import ProductController from '@/actions/App/Http/Controllers/ProductController';
import {
    applyFilters,
    FilterBar,
    FilterPills,
    SearchInput,
} from '@/components/filters';
import { PageHeader } from '@/components/page-header';
import AddStockDialog from '@/components/products/add-stock-dialog';
import DeleteProductDialog from '@/components/products/delete-product-dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { useAccess } from '@/hooks/use-access';
import { formatHTG } from '@/lib/format';
import { isLowStock } from '@/lib/products';
import type {
    CategoryOption,
    Product,
    ProductCategory,
    ProductVariant,
} from '@/types';

type Props = {
    products: Product[];
    categories: CategoryOption[];
    currentCategory: ProductCategory | null;
    search: string;
};

export default function ProductsIndex({
    products,
    categories,
    currentCategory,
    search,
}: Props) {
    const { isAdmin } = useAccess();
    const filters = { categorie: currentCategory, q: search };

    // { parfum: 'Parfum', liquide: 'Liquide', ... } pour afficher les noms
    const categoryLabels = Object.fromEntries(
        categories.map((category) => [category.value, category.label]),
    );

    const lowStockCount = products
        .flatMap((product) => product.variants)
        .filter(isLowStock).length;

    return (
        <>
            <Head title="Produits" />

            <div className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-6">
                {/* ── En-tête ── */}
                <PageHeader
                    title="Produits"
                    description="Tes parfums, liquides et autres articles, avec leurs formats et leur stock."
                    icon={Package}
                    actions={
                        isAdmin && (
                            <Button asChild>
                                <Link href={ProductController.create()}>
                                    <Plus />
                                    Nouveau produit
                                </Link>
                            </Button>
                        )
                    }
                />

                {/* ── Recherche et filtres par catégorie ── */}
                <FilterBar>
                    <SearchInput
                        value={search}
                        placeholder="Rechercher un produit ou un format…"
                        onSearch={(q) => applyFilters(filters, { q })}
                    />
                    <FilterPills
                        label="Catégorie"
                        value={currentCategory}
                        onChange={(categorie) =>
                            applyFilters(filters, { categorie })
                        }
                        options={[
                            { value: null, label: 'Tous' },
                            ...categories,
                        ]}
                    />
                </FilterBar>

                {/* ── Alerte stock bas ── */}
                {lowStockCount > 0 && (
                    <Alert className="border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
                        <AlertTriangle />
                        <AlertTitle>
                            {lowStockCount === 1
                                ? '1 format est presque épuisé'
                                : `${lowStockCount} formats sont presque épuisés`}
                        </AlertTitle>
                        <AlertDescription className="text-amber-800 dark:text-amber-200/80">
                            {isAdmin
                                ? 'Pense à racheter ou utilise le bouton « Stock » pour enregistrer une livraison.'
                                : 'Préviens l’administrateur pour le réapprovisionnement.'}
                        </AlertDescription>
                    </Alert>
                )}

                {/* ── Liste des produits ── */}
                {products.length === 0 ? (
                    <EmptyState
                        filtered={currentCategory !== null || search !== ''}
                        manage={isAdmin}
                    />
                ) : (
                    <div className="space-y-4">
                        {products.map((product) => (
                            <Card key={product.id} className="gap-4 py-4">
                                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 px-4">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <CardTitle className="text-base">
                                                {product.name}
                                            </CardTitle>
                                            <Badge variant="secondary">
                                                {
                                                    categoryLabels[
                                                        product.category
                                                    ]
                                                }
                                            </Badge>
                                        </div>
                                        {product.description && (
                                            <CardDescription>
                                                {product.description}
                                            </CardDescription>
                                        )}
                                    </div>
                                    {isAdmin && (
                                        <div className="flex gap-1">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                asChild
                                            >
                                                <Link
                                                    href={ProductController.edit(
                                                        product.id,
                                                    )}
                                                >
                                                    <Pencil />
                                                    Modifier
                                                </Link>
                                            </Button>
                                            <DeleteProductDialog
                                                product={product}
                                            />
                                        </div>
                                    )}
                                </CardHeader>

                                <CardContent className="px-4">
                                    <VariantsTable
                                        product={product}
                                        manage={isAdmin}
                                    />
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

ProductsIndex.layout = {
    breadcrumbs: [{ title: 'Produits', href: ProductController.index() }],
};

/** manage : l'administrateur voit le prix d'achat et peut ajouter du stock. */
function VariantsTable({
    product,
    manage,
}: {
    product: Product;
    manage: boolean;
}) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b text-left text-muted-foreground">
                        <th className="py-2 pr-4 font-medium">Format</th>
                        <th className="py-2 pr-4 text-right font-medium">
                            Prix de vente
                        </th>
                        {manage && (
                            <th className="py-2 pr-4 text-right font-medium">
                                Prix d'achat
                            </th>
                        )}
                        <th className="py-2 pr-4 text-right font-medium">
                            Stock
                        </th>
                        {manage && (
                            <th className="py-2 text-right">
                                <span className="sr-only">Actions</span>
                            </th>
                        )}
                    </tr>
                </thead>
                <tbody>
                    {product.variants.map((variant) => (
                        <tr key={variant.id} className="border-b last:border-0">
                            <td className="py-2 pr-4 font-medium">
                                {variant.name}
                            </td>
                            <td className="py-2 pr-4 text-right tabular-nums">
                                {formatHTG(variant.price)}
                            </td>
                            {manage && (
                                <td className="py-2 pr-4 text-right text-muted-foreground tabular-nums">
                                    {formatHTG(variant.cost)}
                                </td>
                            )}
                            <td className="py-2 pr-4 text-right">
                                <StockLevel variant={variant} />
                            </td>
                            {manage && (
                                <td className="py-1 text-right">
                                    <AddStockDialog
                                        product={product}
                                        variant={variant}
                                    />
                                </td>
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function StockLevel({ variant }: { variant: ProductVariant }) {
    return (
        <span className="inline-flex items-center justify-end gap-2">
            {variant.stock === 0 ? (
                <Badge variant="destructive">Épuisé</Badge>
            ) : (
                isLowStock(variant) && (
                    <Badge className="border-transparent bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
                        Stock bas
                    </Badge>
                )
            )}
            <span className="tabular-nums">{variant.stock}</span>
        </span>
    );
}

function EmptyState({
    filtered,
    manage,
}: {
    filtered: boolean;
    manage: boolean;
}) {
    return (
        <Card className="items-center gap-4 py-12 text-center">
            <Package className="size-10 text-muted-foreground" />
            <div className="space-y-1">
                <p className="font-medium">
                    {filtered
                        ? 'Aucun produit ne correspond'
                        : "Aucun produit pour l'instant"}
                </p>
                <p className="text-sm text-muted-foreground">
                    Ajoute ton premier produit, par exemple un parfum ou un
                    liquide en gallon.
                </p>
            </div>
            {manage && (
                <Button asChild>
                    <Link href={ProductController.create()}>
                        <Plus />
                        Nouveau produit
                    </Link>
                </Button>
            )}
        </Card>
    );
}
