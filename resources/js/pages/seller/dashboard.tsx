import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    CalendarDays,
    HandCoins,
    PackageCheck,
    Receipt,
    ShoppingCart,
    Wallet,
} from 'lucide-react';
import SaleController from '@/actions/App/Http/Controllers/SaleController';
import { LOGO } from '@/components/app-logo-mark';
import { SaleStatusBadge } from '@/components/business-badges';
import { EmptyState } from '@/components/empty-state';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { formatHTG, formatNumber, formatRelativeDateTime } from '@/lib/format';
import { dashboard } from '@/routes';
import type { Sale } from '@/types';

type Totals = { count: number; revenue: number; collected: number };

type Props = {
    today: Totals;
    month: Totals;
    receivable: number;
    recentSales: (Sale & { items_count: number })[];
    lowStock: {
        id: number;
        product: string;
        variant: string;
        stock: number;
        threshold: number;
    }[];
};

/**
 * Le tableau de bord d'un vendeur : SES ventes, ce qu'il reste à encaisser
 * et les produits presque épuisés. Les bénéfices restent réservés à l'administrateur.
 */
export default function SellerDashboard({
    today,
    month,
    receivable,
    recentSales,
    lowStock,
}: Props) {
    const { auth } = usePage().props;
    const firstName = auth.user.name.split(' ')[0];
    const date = new Intl.DateTimeFormat('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    }).format(new Date());

    return (
        <>
            <Head title="Tableau de bord" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                {/* ── Bienvenue ── */}
                <section className="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-xs sm:p-8">
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-500 to-transparent" />
                    <div className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-brand-500/10 blur-3xl" />

                    <div className="relative flex flex-wrap items-center justify-between gap-6">
                        <div className="flex items-center gap-4">
                            <img
                                src={LOGO.emblem}
                                alt=""
                                className="hidden size-16 rounded-2xl shadow-md ring-1 ring-black/10 sm:block"
                            />
                            <div className="space-y-1">
                                <p className="text-sm font-medium text-brand-700 first-letter:uppercase dark:text-brand-300">
                                    {date}
                                </p>
                                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                                    Bonjour {firstName}
                                </h1>
                                <p className="text-sm text-muted-foreground">
                                    {today.count === 0
                                        ? 'Aucune vente pour l’instant aujourd’hui. C’est parti !'
                                        : `Tu as déjà fait ${formatNumber(today.count)} vente${today.count > 1 ? 's' : ''} aujourd’hui.`}
                                </p>
                            </div>
                        </div>
                        <Button size="lg" asChild>
                            <Link href={SaleController.create()} prefetch>
                                <ShoppingCart />
                                Nouvelle vente
                            </Link>
                        </Button>
                    </div>
                </section>

                {/* ── Mes chiffres ── */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        label="Mes ventes aujourd’hui"
                        value={formatHTG(today.revenue)}
                        hint={`${formatNumber(today.count)} vente${today.count > 1 ? 's' : ''}`}
                        icon={Receipt}
                        tone="brand"
                    />
                    <StatCard
                        label="Encaissé aujourd’hui"
                        value={formatHTG(today.collected)}
                        hint="argent reçu des clients"
                        icon={Wallet}
                        tone="emerald"
                    />
                    <StatCard
                        label="Mes ventes ce mois"
                        value={formatHTG(month.revenue)}
                        hint={`${formatNumber(month.count)} vente${month.count > 1 ? 's' : ''}`}
                        icon={CalendarDays}
                        tone="sky"
                    />
                    <StatCard
                        label="À encaisser"
                        value={formatHTG(receivable)}
                        hint="crédits sur mes ventes"
                        icon={HandCoins}
                        tone={receivable > 0 ? 'amber' : 'emerald'}
                    />
                </div>

                <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
                    {/* ── Mes dernières ventes ── */}
                    <section className="rounded-2xl border bg-card shadow-xs">
                        <header className="flex items-center justify-between gap-3 border-b px-5 py-4">
                            <h2 className="font-semibold">
                                Mes dernières ventes
                            </h2>
                            <Button variant="ghost" size="sm" asChild>
                                <Link href={SaleController.index()}>
                                    Tout voir
                                    <ArrowRight />
                                </Link>
                            </Button>
                        </header>
                        {recentSales.length === 0 ? (
                            <EmptyState
                                icon={Receipt}
                                title="Aucune vente pour l’instant"
                                description="Tes ventes apparaîtront ici dès que tu encaisses à la caisse."
                                className="m-5"
                            />
                        ) : (
                            <ul className="divide-y">
                                {recentSales.map((sale) => (
                                    <li key={sale.id}>
                                        <Link
                                            href={SaleController.show(sale.id)}
                                            className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-muted/40"
                                        >
                                            <span className="min-w-0">
                                                <span className="block truncate text-sm font-medium">
                                                    {sale.customer?.name ??
                                                        'Client de passage'}
                                                </span>
                                                <span className="block text-xs text-muted-foreground">
                                                    {sale.number} ·{' '}
                                                    {formatRelativeDateTime(
                                                        sale.sold_at,
                                                    )}
                                                </span>
                                            </span>
                                            <span className="flex shrink-0 flex-col items-end gap-1">
                                                <span className="text-sm font-semibold tabular-nums">
                                                    {formatHTG(sale.total)}
                                                </span>
                                                <SaleStatusBadge
                                                    sale={sale}
                                                    formatAmount={formatHTG}
                                                />
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    {/* ── Stock bas ── */}
                    <section className="rounded-2xl border bg-card shadow-xs">
                        <header className="border-b px-5 py-4">
                            <h2 className="font-semibold">Bientôt épuisés</h2>
                            <p className="text-xs text-muted-foreground">
                                Préviens l’administrateur pour le
                                réapprovisionnement.
                            </p>
                        </header>
                        {lowStock.length === 0 ? (
                            <EmptyState
                                icon={PackageCheck}
                                title="Le stock est bon"
                                description="Aucun produit n’est presque épuisé."
                                className="m-5"
                            />
                        ) : (
                            <ul className="divide-y">
                                {lowStock.map((item) => (
                                    <li
                                        key={item.id}
                                        className="flex items-center justify-between gap-3 px-5 py-3"
                                    >
                                        <span className="min-w-0">
                                            <span className="block truncate text-sm font-medium">
                                                {item.product}
                                            </span>
                                            <span className="block text-xs text-muted-foreground">
                                                {item.variant}
                                            </span>
                                        </span>
                                        <span
                                            className={
                                                item.stock === 0
                                                    ? 'inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-rose-600/15 ring-inset dark:bg-rose-500/15 dark:text-rose-300'
                                                    : 'inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-600/20 ring-inset dark:bg-amber-500/15 dark:text-amber-300'
                                            }
                                        >
                                            <AlertTriangle className="size-3" />
                                            {item.stock === 0
                                                ? 'Épuisé'
                                                : `Reste ${formatNumber(item.stock)}`}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            </div>
        </>
    );
}

SellerDashboard.layout = {
    breadcrumbs: [{ title: 'Tableau de bord', href: dashboard() }],
};
