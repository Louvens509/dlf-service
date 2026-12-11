import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    Boxes,
    CircleCheck,
    Container,
    HandCoins,
    Monitor,
    PackagePlus,
    Plus,
    Receipt,
    ShoppingCart,
    TrendingUp,
    Trophy,
    Wallet,
    Warehouse,
} from 'lucide-react';
import type { ReactNode } from 'react';
import CustomerController from '@/actions/App/Http/Controllers/CustomerController';
import ProductController from '@/actions/App/Http/Controllers/ProductController';
import PurchaseController from '@/actions/App/Http/Controllers/PurchaseController';
import ReportController from '@/actions/App/Http/Controllers/ReportController';
import SaleController from '@/actions/App/Http/Controllers/SaleController';
import { PaymentBadge, SaleStatusBadge } from '@/components/business-badges';
import { LOGO } from '@/components/app-logo-mark';
import { BarList } from '@/components/charts/bar-list';
import { RevenueChart } from '@/components/charts/revenue-chart';
import { EmptyState } from '@/components/empty-state';
import { Panel } from '@/components/panel';
import { StatCard } from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useInitials } from '@/hooks/use-initials';
import {
    formatCompactHTG,
    formatHTG,
    formatNumber,
    formatRelativeDateTime,
    percentChange,
} from '@/lib/format';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import type {
    DashboardProps,
    Infrastructure,
    LowStockItem,
    Sale,
} from '@/types';

export default function Dashboard({
    sales,
    stock,
    series,
    topProducts,
    paymentMethods,
    recentSales,
    lowStock,
    infrastructure,
}: DashboardProps) {
    const { auth } = usePage().props;
    const firstName = auth.user?.name.split(' ')[0] ?? '';
    const { today, yesterday, month, lastMonth } = sales;
    const total30 = series.reduce((sum, point) => sum + point.revenue, 0);
    const profit30 = series.reduce((sum, point) => sum + point.profit, 0);
    const margin =
        month.revenue > 0
            ? Math.round((month.profit / month.revenue) * 100)
            : 0;

    return (
        <>
            <Head title="Tableau de bord" />

            <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
                {/* ── Bandeau d'accueil ── */}
                <WelcomeBanner
                    firstName={firstName}
                    todayRevenue={today.revenue}
                    todayCount={today.count}
                    lowStock={stock.lowStock}
                />

                {/* ── Chiffres clés ── */}
                <section
                    aria-label="Chiffres clés"
                    className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
                >
                    <StatCard
                        label="Ventes du jour"
                        value={formatCompactHTG(today.revenue)}
                        icon={ShoppingCart}
                        tone="brand"
                        change={percentChange(today.revenue, yesterday.revenue)}
                        changeLabel="vs hier"
                        hint={`· ${formatNumber(today.count)} vente${today.count > 1 ? 's' : ''}`}
                    />
                    <StatCard
                        label="Chiffre d'affaires du mois"
                        value={formatCompactHTG(month.revenue)}
                        icon={TrendingUp}
                        tone="sky"
                        change={percentChange(month.revenue, lastMonth.revenue)}
                        changeLabel="vs mois dernier"
                    />
                    <StatCard
                        label="Bénéfice net du mois"
                        value={formatCompactHTG(month.net)}
                        icon={HandCoins}
                        tone="emerald"
                        change={percentChange(month.net, lastMonth.net)}
                        changeLabel="vs mois dernier"
                        hint={
                            month.expenses > 0
                                ? `· après ${formatCompactHTG(month.expenses)} de dépenses`
                                : undefined
                        }
                    />
                    <StatCard
                        label="Valeur du stock"
                        value={formatCompactHTG(stock.value)}
                        icon={Boxes}
                        tone="amber"
                        hint={`${formatNumber(stock.units)} unités · revente ${formatCompactHTG(stock.retailValue)}`}
                    />
                </section>

                {/* ── Graphique + meilleures ventes ── */}
                <div className="grid gap-4 xl:grid-cols-3">
                    <Panel
                        className="xl:col-span-2"
                        title="Ventes des 30 derniers jours"
                        description={
                            <>
                                <span className="font-medium text-foreground tabular-nums">
                                    {formatHTG(total30)}
                                </span>{' '}
                                de chiffre d'affaires, dont{' '}
                                <span className="font-medium text-foreground tabular-nums">
                                    {formatHTG(profit30)}
                                </span>{' '}
                                de bénéfice.
                            </>
                        }
                        action={
                            <Button variant="outline" size="sm" asChild>
                                <Link href={ReportController.index()}>
                                    Rapports
                                    <ArrowRight />
                                </Link>
                            </Button>
                        }
                    >
                        <RevenueChart data={series} />
                    </Panel>

                    <Panel
                        title="Meilleures ventes du mois"
                        description={`Marge moyenne : ${margin} %`}
                        action={<Trophy className="size-5 text-amber-500" />}
                    >
                        {topProducts.length === 0 ? (
                            <EmptyState
                                icon={Trophy}
                                title="Pas encore de vente ce mois-ci"
                                className="py-8"
                            />
                        ) : (
                            <BarList
                                rank
                                items={topProducts.map((item) => ({
                                    key: `${item.product}-${item.variant}`,
                                    label: item.product,
                                    sublabel: `${item.variant} · ${formatNumber(item.quantity)} vendus`,
                                    value: item.revenue,
                                    display: formatCompactHTG(item.revenue),
                                }))}
                            />
                        )}
                    </Panel>
                </div>

                {/* ── Dernières ventes + paiements + créances ── */}
                <div className="grid gap-4 xl:grid-cols-3">
                    <Panel
                        className="xl:col-span-2"
                        title="Dernières ventes"
                        description="Les 6 ventes les plus récentes."
                        action={
                            <Button variant="outline" size="sm" asChild>
                                <Link href={SaleController.index()}>
                                    Tout voir
                                    <ArrowRight />
                                </Link>
                            </Button>
                        }
                        contentClassName="px-2 pb-2"
                    >
                        <RecentSales sales={recentSales} />
                    </Panel>

                    <div className="grid gap-4">
                        <Panel
                            title="Moyens de paiement"
                            description="Répartition du mois en cours."
                        >
                            {paymentMethods.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    Aucune vente ce mois-ci.
                                </p>
                            ) : (
                                <BarList
                                    items={paymentMethods.map((item) => ({
                                        key: item.method,
                                        label: (
                                            <PaymentBadge
                                                method={item.method}
                                            />
                                        ),
                                        value: item.total,
                                        display: formatCompactHTG(item.total),
                                    }))}
                                    barClassName="bg-muted"
                                />
                            )}
                        </Panel>

                        <ReceivableCard
                            amount={sales.receivable}
                            debtors={sales.debtors}
                        />
                    </div>
                </div>

                {/* ── Alertes de stock + infrastructure ── */}
                <div className="grid gap-4 xl:grid-cols-3">
                    <LowStockPanel
                        items={lowStock}
                        total={stock.lowStock}
                        outOfStock={stock.outOfStock}
                        className={
                            infrastructure ? 'xl:col-span-2' : 'xl:col-span-3'
                        }
                    />
                    {infrastructure && (
                        <InfrastructurePanel infrastructure={infrastructure} />
                    )}
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Tableau de bord', href: dashboard() }],
};

/**
 * Le grand bandeau coloré en haut : salutation, résumé du jour, raccourcis.
 */
function WelcomeBanner({
    firstName,
    todayRevenue,
    todayCount,
    lowStock,
}: {
    firstName: string;
    todayRevenue: number;
    todayCount: number;
    lowStock: number;
}) {
    const now = new Date();
    const greeting = now.getHours() < 18 ? 'Bonjour' : 'Bonsoir';
    const date = new Intl.DateTimeFormat('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(now);

    return (
        <section className="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
            {/* Touche cuivre discrète : un filet en haut et un halo à gauche */}
            <div className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full bg-brand-400/15 blur-3xl" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-brand-gradient" />

            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-5">
                    {/* Le logo de la boutique, tel quel */}
                    <img
                        src={LOGO.emblem}
                        alt="DLF-Service"
                        className="hidden size-20 shrink-0 rounded-2xl object-cover shadow-md ring-1 ring-black/10 select-none sm:block"
                        draggable={false}
                    />
                    <div className="space-y-1.5">
                        <p className="text-sm font-medium text-brand-700 first-letter:uppercase dark:text-brand-300">
                            {date}
                        </p>
                        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            {greeting}
                            {firstName ? `, ${firstName}` : ''} !
                        </h1>
                        <p className="max-w-xl text-muted-foreground">
                            {todayCount === 0
                                ? "Aucune vente enregistrée aujourd'hui pour l'instant."
                                : `Aujourd'hui : ${formatNumber(todayCount)} vente${todayCount > 1 ? 's' : ''} pour ${formatHTG(todayRevenue)}.`}{' '}
                            {lowStock > 0 &&
                                `${formatNumber(lowStock)} format${lowStock > 1 ? 's' : ''} à racheter.`}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    <Button size="lg" asChild className="shadow-sm">
                        <Link href={SaleController.create()}>
                            <ShoppingCart />
                            Nouvelle vente
                        </Link>
                    </Button>
                    <BannerButton
                        href={PurchaseController.create().url}
                        icon={<Warehouse />}
                    >
                        Approvisionner
                    </BannerButton>
                    <BannerButton
                        href={ProductController.create().url}
                        icon={<Plus />}
                    >
                        Produit
                    </BannerButton>
                </div>
            </div>
        </section>
    );
}

function BannerButton({
    href,
    icon,
    children,
}: {
    href: string;
    icon: ReactNode;
    children: ReactNode;
}) {
    return (
        <Button size="lg" variant="outline" asChild>
            <Link href={href}>
                {icon}
                {children}
            </Link>
        </Button>
    );
}

function RecentSales({ sales }: { sales: Sale[] }) {
    const getInitials = useInitials();

    if (sales.length === 0) {
        return (
            <EmptyState
                icon={Receipt}
                title="Aucune vente pour l'instant"
                description="Ouvre la caisse pour enregistrer ta première vente."
                className="m-3"
                action={
                    <Button asChild size="sm">
                        <Link href={SaleController.create()}>
                            <ShoppingCart />
                            Ouvrir la caisse
                        </Link>
                    </Button>
                }
            />
        );
    }

    return (
        <ul className="divide-y">
            {sales.map((sale) => {
                const name = sale.customer?.name ?? 'Client de passage';

                return (
                    <li key={sale.id}>
                        <Link
                            href={SaleController.show(sale.id)}
                            className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-muted/60"
                        >
                            <span
                                className={cn(
                                    'inline-flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                                    sale.customer
                                        ? 'bg-zinc-100 text-zinc-700 ring-1 ring-zinc-900/10 ring-inset dark:bg-zinc-500/15 dark:text-zinc-200 dark:ring-white/10'
                                        : 'bg-muted text-muted-foreground',
                                )}
                            >
                                {sale.customer ? (
                                    getInitials(name)
                                ) : (
                                    <ShoppingCart className="size-4" />
                                )}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="flex items-center gap-2">
                                    <span className="truncate font-medium">
                                        {name}
                                    </span>
                                    <span className="hidden text-xs text-muted-foreground sm:inline">
                                        {sale.number}
                                    </span>
                                </span>
                                <span className="block truncate text-xs text-muted-foreground">
                                    {formatRelativeDateTime(sale.sold_at)} ·{' '}
                                    {sale.items_count} article
                                    {(sale.items_count ?? 0) > 1 ? 's' : ''}
                                </span>
                            </span>
                            <span className="hidden sm:block">
                                <PaymentBadge method={sale.payment_method} />
                            </span>
                            <span className="text-right">
                                <span className="block font-semibold tabular-nums">
                                    {formatHTG(sale.total)}
                                </span>
                                {sale.balance > 0 && (
                                    <SaleStatusBadge
                                        sale={sale}
                                        formatAmount={formatCompactHTG}
                                    />
                                )}
                            </span>
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}

function ReceivableCard({
    amount,
    debtors,
}: {
    amount: number;
    debtors: number;
}) {
    return (
        <Link
            href={CustomerController.index()}
            className="group relative overflow-hidden rounded-2xl border bg-card p-5 shadow-xs transition hover:shadow-md"
        >
            <div className="relative flex items-start justify-between gap-3">
                <div className="space-y-1">
                    <p className="text-sm font-medium text-muted-foreground">
                        Crédits clients à encaisser
                    </p>
                    <p className="text-2xl font-semibold tracking-tight tabular-nums">
                        {formatHTG(amount)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {debtors === 0
                            ? 'Aucun client ne te doit d’argent.'
                            : `${formatNumber(debtors)} client${debtors > 1 ? 's' : ''} avec un reste à payer`}
                    </p>
                </div>
                <span className="inline-flex size-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-600/20 ring-inset dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/20">
                    <Wallet className="size-4" />
                </span>
            </div>
            <span className="relative mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-700 group-hover:underline dark:text-brand-300">
                Voir les clients
                <ArrowRight className="size-3.5" />
            </span>
        </Link>
    );
}

function LowStockPanel({
    items,
    total,
    outOfStock,
    className,
}: {
    items: LowStockItem[];
    total: number;
    outOfStock: number;
    className?: string;
}) {
    return (
        <Panel
            className={className}
            title="À racheter"
            description={
                total === 0
                    ? "Aucun format n'est sous son seuil d'alerte."
                    : `${formatNumber(total)} format${total > 1 ? 's' : ''} sous le seuil d'alerte, dont ${formatNumber(outOfStock)} épuisé${outOfStock > 1 ? 's' : ''}.`
            }
            action={
                <Button variant="outline" size="sm" asChild>
                    <Link href={PurchaseController.create()}>
                        <PackagePlus />
                        Approvisionner
                    </Link>
                </Button>
            }
        >
            {items.length === 0 ? (
                <div className="flex items-center gap-3 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                    <CircleCheck className="size-5 text-emerald-600 dark:text-emerald-400" />
                    Tout est bien approvisionné.
                </div>
            ) : (
                <ul className="grid gap-2 sm:grid-cols-2">
                    {items.map((item) => {
                        const fill =
                            item.threshold > 0
                                ? Math.min(
                                      100,
                                      (item.stock / item.threshold) * 100,
                                  )
                                : 0;

                        return (
                            <li
                                key={item.id}
                                className="flex items-center gap-3 rounded-xl border p-3"
                            >
                                <span
                                    className={cn(
                                        'inline-flex size-9 shrink-0 items-center justify-center rounded-lg',
                                        item.stock === 0
                                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                                            : 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
                                    )}
                                >
                                    <AlertTriangle className="size-4" />
                                </span>
                                <span className="min-w-0 flex-1 space-y-1.5">
                                    <span className="flex items-center justify-between gap-2 text-sm">
                                        <span className="truncate font-medium">
                                            {item.product}{' '}
                                            <span className="font-normal text-muted-foreground">
                                                · {item.variant}
                                            </span>
                                        </span>
                                        {item.stock === 0 ? (
                                            <Badge variant="destructive">
                                                Épuisé
                                            </Badge>
                                        ) : (
                                            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                                                {item.stock} / {item.threshold}
                                            </span>
                                        )}
                                    </span>
                                    <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
                                        <span
                                            className={cn(
                                                'block h-full rounded-full',
                                                item.stock === 0
                                                    ? 'bg-rose-500'
                                                    : 'bg-amber-500',
                                            )}
                                            style={{
                                                width: `${Math.max(fill, 3)}%`,
                                            }}
                                        />
                                    </span>
                                </span>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    asChild
                                    className="shrink-0"
                                >
                                    <Link
                                        href={PurchaseController.create({
                                            query: { format: item.id },
                                        })}
                                    >
                                        Racheter
                                    </Link>
                                </Button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </Panel>
    );
}

function InfrastructurePanel({
    infrastructure,
}: {
    infrastructure: Infrastructure;
}) {
    const { database } = infrastructure;

    return (
        <Panel
            title="Infrastructure"
            description="Où l'application s'exécute en ce moment."
            action={
                infrastructure.inDocker ? (
                    <Badge className="border-transparent bg-brand-50 text-brand-800 ring-1 ring-brand-600/20 ring-inset dark:bg-brand-500/15 dark:text-brand-200">
                        <Container />
                        Conteneur Docker
                    </Badge>
                ) : (
                    <Badge variant="outline">
                        <Monitor />
                        Machine locale
                    </Badge>
                )
            }
        >
            <dl className="divide-y text-sm">
                <InfoRow label="Nom d'hôte">{infrastructure.hostname}</InfoRow>
                <InfoRow label="Base de données">
                    {database.driver} → {database.host}
                    {database.version && (
                        <span className="block text-xs text-muted-foreground">
                            version {database.version}
                        </span>
                    )}
                </InfoRow>
                <InfoRow label="Cache">{infrastructure.cache}</InfoRow>
                <InfoRow label="Sessions">{infrastructure.session}</InfoRow>
                <InfoRow label="PHP / Laravel">
                    {infrastructure.php} / {infrastructure.laravel}
                </InfoRow>
                <InfoRow label="Environnement">
                    {infrastructure.environment}
                </InfoRow>
            </dl>
        </Panel>
    );
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="flex items-start justify-between gap-4 py-2">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-mono text-xs break-words">
                {children}
            </dd>
        </div>
    );
}
