import { Head } from '@inertiajs/react';
import {
    BarChart3,
    Download,
    HandCoins,
    Hourglass,
    Percent,
    Receipt,
    ShoppingBag,
    TrendingUp,
    Wallet,
    Warehouse,
} from 'lucide-react';
import ReportController from '@/actions/App/Http/Controllers/ReportController';
import { PaymentBadge } from '@/components/business-badges';
import { BarList } from '@/components/charts/bar-list';
import { RevenueChart } from '@/components/charts/revenue-chart';
import { DataTable, Td, Th } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { applyFilters, FilterPills } from '@/components/filters';
import { PageHeader } from '@/components/page-header';
import { Panel } from '@/components/panel';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import {
    formatCompactHTG,
    formatDate,
    formatHTG,
    formatNumber,
} from '@/lib/format';
import type {
    CategoryBreakdown,
    Option,
    PaymentBreakdown,
    SalesTotals,
    SeriesPoint,
    TopProduct,
} from '@/types';

type Props = {
    filters: { periode: string };
    periods: Option[];
    range: { from: string; to: string };
    totals: SalesTotals;
    series: SeriesPoint[];
    topProducts: TopProduct[];
    byCategory: CategoryBreakdown[];
    byPaymentMethod: PaymentBreakdown[];
    purchases: number;
    receivable: number;
};

export default function ReportsIndex({
    filters,
    periods,
    range,
    totals,
    series,
    topProducts,
    byCategory,
    byPaymentMethod,
    purchases,
    receivable,
}: Props) {
    const margin =
        totals.revenue > 0
            ? Math.round((totals.profit / totals.revenue) * 100)
            : 0;
    const exportUrl = ReportController.export({
        query: { periode: filters.periode },
    }).url;

    return (
        <>
            <Head title="Rapports" />

            <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Rapports"
                    description={`Du ${formatDate(range.from)} au ${formatDate(range.to)}`}
                    icon={BarChart3}
                    actions={
                        <Button variant="outline" asChild>
                            {/* Lien classique (pas Inertia) : c'est un téléchargement de fichier. */}
                            <a href={exportUrl}>
                                <Download />
                                Exporter les ventes (CSV)
                            </a>
                        </Button>
                    }
                />

                <div className="overflow-x-auto">
                    <FilterPills
                        label="Période"
                        value={filters.periode}
                        options={periods}
                        onChange={(periode) => applyFilters({}, { periode })}
                    />
                </div>

                {/* ── Compte de résultat simplifié ── */}
                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        label="Chiffre d'affaires"
                        value={formatCompactHTG(totals.revenue)}
                        hint={`${formatNumber(totals.count)} ventes`}
                        icon={TrendingUp}
                        tone="brand"
                    />
                    <StatCard
                        label="Bénéfice brut"
                        value={formatCompactHTG(totals.profit)}
                        hint={`marge de ${margin} %`}
                        icon={Percent}
                        tone="sky"
                    />
                    <StatCard
                        label="Dépenses"
                        value={formatCompactHTG(totals.expenses)}
                        hint="loyer, transport…"
                        icon={Wallet}
                        tone="rose"
                    />
                    <StatCard
                        label="Bénéfice net"
                        value={formatCompactHTG(totals.net)}
                        hint="bénéfice brut − dépenses"
                        icon={HandCoins}
                        tone={totals.net >= 0 ? 'emerald' : 'rose'}
                    />
                </section>

                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MiniStat
                        icon={<ShoppingBag />}
                        label="Panier moyen"
                        value={formatHTG(totals.average)}
                    />
                    <MiniStat
                        icon={<Receipt />}
                        label="Articles vendus"
                        value={formatNumber(totals.units)}
                    />
                    <MiniStat
                        icon={<Warehouse />}
                        label="Achats de marchandise"
                        value={formatHTG(purchases)}
                    />
                    <MiniStat
                        icon={<Hourglass />}
                        label="Crédits clients en cours"
                        value={formatHTG(receivable)}
                    />
                </section>

                <Panel
                    title="Évolution des ventes"
                    description={series.length > 62 ? 'Par mois' : 'Par jour'}
                >
                    {totals.count === 0 ? (
                        <EmptyState
                            icon={BarChart3}
                            title="Aucune vente sur cette période"
                            className="py-10"
                        />
                    ) : (
                        <RevenueChart data={series} />
                    )}
                </Panel>

                <div className="grid gap-4 lg:grid-cols-2">
                    <Panel title="Par catégorie">
                        {byCategory.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Rien à afficher.
                            </p>
                        ) : (
                            <BarList
                                items={byCategory.map((row) => ({
                                    key: row.category,
                                    label: row.label,
                                    sublabel: `${formatNumber(row.quantity)} articles`,
                                    value: row.revenue,
                                    display: formatHTG(row.revenue),
                                }))}
                            />
                        )}
                    </Panel>
                    <Panel title="Par moyen de paiement">
                        {byPaymentMethod.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Rien à afficher.
                            </p>
                        ) : (
                            <BarList
                                barClassName="bg-muted"
                                items={byPaymentMethod.map((row) => ({
                                    key: row.method,
                                    label: <PaymentBadge method={row.method} />,
                                    sublabel: `${formatNumber(row.count)} vente${row.count > 1 ? 's' : ''}`,
                                    value: row.total,
                                    display: formatHTG(row.total),
                                }))}
                            />
                        )}
                    </Panel>
                </div>

                <section className="space-y-3">
                    <h2 className="font-semibold tracking-tight">
                        Classement des articles
                    </h2>
                    {topProducts.length === 0 ? (
                        <EmptyState
                            icon={ShoppingBag}
                            title="Aucun article vendu sur cette période"
                        />
                    ) : (
                        <DataTable
                            head={
                                <>
                                    <Th className="w-10">#</Th>
                                    <Th>Article</Th>
                                    <Th align="right">Quantité</Th>
                                    <Th align="right">Chiffre d'affaires</Th>
                                    <Th align="right">Bénéfice</Th>
                                    <Th
                                        align="right"
                                        className="hidden sm:table-cell"
                                    >
                                        Marge
                                    </Th>
                                </>
                            }
                        >
                            {topProducts.map((row, index) => (
                                <tr
                                    key={`${row.product}-${row.variant}`}
                                    className="transition hover:bg-muted/40"
                                >
                                    <Td className="text-muted-foreground tabular-nums">
                                        {index + 1}
                                    </Td>
                                    <Td>
                                        <span className="font-medium">
                                            {row.product}
                                        </span>
                                        <span className="block text-xs text-muted-foreground">
                                            {row.variant}
                                        </span>
                                    </Td>
                                    <Td align="right">
                                        {formatNumber(row.quantity)}
                                    </Td>
                                    <Td align="right" className="font-medium">
                                        {formatHTG(row.revenue)}
                                    </Td>
                                    <Td
                                        align="right"
                                        className="text-emerald-700 dark:text-emerald-300"
                                    >
                                        {formatHTG(row.profit)}
                                    </Td>
                                    <Td
                                        align="right"
                                        className="hidden text-muted-foreground sm:table-cell"
                                    >
                                        {row.revenue > 0
                                            ? Math.round(
                                                  (row.profit / row.revenue) *
                                                      100,
                                              )
                                            : 0}{' '}
                                        %
                                    </Td>
                                </tr>
                            ))}
                        </DataTable>
                    )}
                </section>
            </div>
        </>
    );
}

ReportsIndex.layout = {
    breadcrumbs: [{ title: 'Rapports', href: ReportController.index() }],
};

function MiniStat({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
}) {
    return (
        <div className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-xs">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground [&_svg]:size-4">
                {icon}
            </span>
            <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="truncate font-semibold tabular-nums">{value}</p>
            </div>
        </div>
    );
}
