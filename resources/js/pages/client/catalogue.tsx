import { Head } from '@inertiajs/react';
import { Droplets, Package, Search, ShoppingBag, Sparkles } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import ClientAreaController from '@/actions/App/Http/Controllers/ClientAreaController';
import { EmptyState } from '@/components/empty-state';
import { MobileNumbers } from '@/components/mobile-payment';
import { PageHeader } from '@/components/page-header';
import { Input } from '@/components/ui/input';
import { formatHTG } from '@/lib/format';
import { cn } from '@/lib/utils';

type Availability = 'available' | 'low' | 'out';

type CatalogueProduct = {
    id: number;
    name: string;
    category: string;
    categoryLabel: string;
    description: string | null;
    variants: {
        id: number;
        name: string;
        price: number;
        availability: Availability;
    }[];
};

const CATEGORY_ICONS: Record<string, LucideIcon> = {
    parfum: Sparkles,
    liquide: Droplets,
};

const AVAILABILITY: Record<Availability, { label: string; className: string }> =
    {
        available: {
            label: 'Disponible',
            className:
                'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300',
        },
        low: {
            label: 'Bientôt épuisé',
            className:
                'bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300',
        },
        out: {
            label: 'Épuisé',
            className:
                'bg-zinc-100 text-zinc-600 ring-zinc-500/15 dark:bg-zinc-800 dark:text-zinc-300',
        },
    };

/**
 * Le catalogue vu par un client : les produits, leurs formats, le prix et la
 * disponibilité. Ni les prix d'achat, ni les quantités en stock.
 */
export default function ClientCatalogue({
    products,
}: {
    products: CatalogueProduct[];
}) {
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState<string | null>(null);

    const categories = useMemo(
        () =>
            Array.from(
                new Map(
                    products.map((product) => [
                        product.category,
                        product.categoryLabel,
                    ]),
                ),
            ),
        [products],
    );

    const visible = useMemo(() => {
        const query = search.trim().toLowerCase();

        return products.filter(
            (product) =>
                (category === null || product.category === category) &&
                (query === '' ||
                    product.name.toLowerCase().includes(query) ||
                    product.variants.some((variant) =>
                        variant.name.toLowerCase().includes(query),
                    )),
        );
    }, [products, search, category]);

    return (
        <>
            <Head title="Catalogue" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Catalogue"
                    description="Les produits de la boutique et leurs prix, en gourdes. Les prix peuvent changer : le prix payé est celui du reçu."
                    icon={ShoppingBag}
                />

                <div className="flex flex-wrap items-center gap-3">
                    <div className="relative w-full sm:max-w-xs">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Chercher un produit…"
                            className="pl-9"
                            aria-label="Chercher un produit"
                        />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        <Chip
                            active={category === null}
                            onClick={() => setCategory(null)}
                        >
                            Tout
                        </Chip>
                        {categories.map(([value, label]) => (
                            <Chip
                                key={value}
                                active={category === value}
                                onClick={() => setCategory(value)}
                            >
                                {label}
                            </Chip>
                        ))}
                    </div>
                </div>

                {visible.length === 0 ? (
                    <EmptyState
                        icon={Search}
                        title="Aucun produit trouvé"
                        description="Essaie un autre mot, ou choisis « Tout »."
                    />
                ) : (
                    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {visible.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </ul>
                )}

                <section className="flex flex-col gap-4 rounded-3xl border bg-card p-6 shadow-xs lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-1">
                        <h2 className="font-semibold">Payer par téléphone</h2>
                        <p className="text-sm text-muted-foreground">
                            Envoie le montant par MonCash ou NatCash, puis
                            montre le n° de transaction à la boutique.
                        </p>
                    </div>
                    <MobileNumbers className="lg:min-w-[28rem]" />
                </section>
            </div>
        </>
    );
}

ClientCatalogue.layout = {
    breadcrumbs: [
        { title: 'Mon espace', href: ClientAreaController.home() },
        { title: 'Catalogue', href: ClientAreaController.catalogue() },
    ],
};

function ProductCard({ product }: { product: CatalogueProduct }) {
    const Icon = CATEGORY_ICONS[product.category] ?? Package;

    return (
        <li className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-xs transition hover:border-foreground/15 hover:shadow-sm">
            <div className="flex items-start gap-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-sm">
                    <Icon className="size-5" />
                </span>
                <div className="min-w-0">
                    <p className="text-xs font-medium text-brand-700 dark:text-brand-300">
                        {product.categoryLabel}
                    </p>
                    <h2 className="truncate font-semibold">{product.name}</h2>
                    {product.description && (
                        <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                            {product.description}
                        </p>
                    )}
                </div>
            </div>

            <ul className="mt-auto divide-y rounded-xl border">
                {product.variants.map((variant) => {
                    const status = AVAILABILITY[variant.availability];

                    return (
                        <li
                            key={variant.id}
                            className="flex items-center justify-between gap-3 px-3 py-2.5"
                        >
                            <span className="min-w-0">
                                <span className="block truncate text-sm font-medium">
                                    {variant.name}
                                </span>
                                <span
                                    className={cn(
                                        'mt-0.5 inline-flex rounded-full px-1.5 py-px text-[11px] font-medium ring-1 ring-inset',
                                        status.className,
                                    )}
                                >
                                    {status.label}
                                </span>
                            </span>
                            <span
                                className={cn(
                                    'shrink-0 font-semibold tabular-nums',
                                    variant.availability === 'out' &&
                                        'text-muted-foreground',
                                )}
                            >
                                {formatHTG(variant.price)}
                            </span>
                        </li>
                    );
                })}
            </ul>
        </li>
    );
}

function Chip({
    active,
    onClick,
    children,
}: {
    active: boolean;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={cn(
                'rounded-full border px-3 py-1.5 text-sm font-medium transition',
                active
                    ? 'border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200'
                    : 'bg-card text-muted-foreground hover:text-foreground',
            )}
        >
            {children}
        </button>
    );
}
