import { Head, Link } from '@inertiajs/react';
import { Hourglass, Receipt, ShoppingCart, TrendingUp } from 'lucide-react';
import SaleController from '@/actions/App/Http/Controllers/SaleController';
import { PaymentBadge, SaleStatusBadge } from '@/components/business-badges';
import { DataTable, Td, Th } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import {
    applyFilters,
    FilterBar,
    FilterPills,
    FilterSelect,
    SearchInput,
} from '@/components/filters';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { RecordPaymentDialog } from '@/components/sales/record-payment-dialog';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { useAccess } from '@/hooks/use-access';
import { formatHTG, formatNumber, formatRelativeDateTime } from '@/lib/format';
import type { Option, Paginated, PaymentMethod, Sale } from '@/types';

type Filters = { periode: string; statut: string | null; q: string };

type Props = {
    sales: Paginated<Sale>;
    summary: { count: number; revenue: number; due: number };
    filters: Filters;
    periods: Option[];
    paymentMethods: Option<PaymentMethod>[];
};

export default function SalesIndex({
    sales,
    summary,
    filters,
    periods,
}: Props) {
    const { isAdmin } = useAccess();
    const filter = (changes: Partial<Filters>) =>
        applyFilters(filters, changes);
    const periodLabel =
        periods.find((p) => p.value === filters.periode)?.label.toLowerCase() ??
        '';

    return (
        <>
            <Head title={isAdmin ? 'Ventes' : 'Mes ventes'} />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title={isAdmin ? 'Ventes' : 'Mes ventes'}
                    description={
                        isAdmin
                            ? "L'historique de toutes les ventes, avec les reçus et les crédits en cours."
                            : 'Les ventes que tu as faites, avec les reçus et les crédits en cours.'
                    }
                    icon={Receipt}
                    actions={
                        <Button asChild>
                            <Link href={SaleController.create()}>
                                <ShoppingCart />
                                Nouvelle vente
                            </Link>
                        </Button>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-3">
                    <StatCard
                        label="Ventes"
                        value={formatNumber(summary.count)}
                        hint={periodLabel}
                        icon={Receipt}
                        tone="brand"
                    />
                    <StatCard
                        label="Chiffre d'affaires"
                        value={formatHTG(summary.revenue)}
                        hint={periodLabel}
                        icon={TrendingUp}
                        tone="sky"
                    />
                    <StatCard
                        label="Reste à encaisser"
                        value={formatHTG(summary.due)}
                        hint="sur ces ventes"
                        icon={Hourglass}
                        tone="amber"
                    />
                </div>

                <FilterBar>
                    <SearchInput
                        value={filters.q}
                        placeholder="N° de vente ou nom du client…"
                        onSearch={(q) => filter({ q })}
                    />
                    <FilterPills
                        label="Statut du paiement"
                        value={filters.statut}
                        onChange={(statut) => filter({ statut })}
                        options={[
                            { value: null, label: 'Toutes' },
                            { value: 'payee', label: 'Payées' },
                            { value: 'credit', label: 'À crédit' },
                        ]}
                    />
                    <FilterSelect
                        label="Période"
                        value={filters.periode}
                        options={periods}
                        onChange={(periode) =>
                            filter({ periode: periode ?? 'all' })
                        }
                    />
                </FilterBar>

                {sales.data.length === 0 ? (
                    <EmptyState
                        icon={Receipt}
                        title="Aucune vente sur cette période"
                        description="Change de période ou ouvre la caisse pour enregistrer une vente."
                        action={
                            <Button asChild>
                                <Link href={SaleController.create()}>
                                    <ShoppingCart />
                                    Ouvrir la caisse
                                </Link>
                            </Button>
                        }
                    />
                ) : (
                    <>
                        <DataTable
                            head={
                                <>
                                    <Th>Vente</Th>
                                    <Th>Client</Th>
                                    <Th className="hidden md:table-cell">
                                        Paiement
                                    </Th>
                                    <Th align="right">Total</Th>
                                    <Th align="right">Statut</Th>
                                </>
                            }
                        >
                            {sales.data.map((sale) => (
                                <tr
                                    key={sale.id}
                                    className="transition hover:bg-muted/40"
                                >
                                    <Td>
                                        <Link
                                            href={SaleController.show(sale.id)}
                                            className="font-medium hover:underline"
                                        >
                                            {sale.number}
                                        </Link>
                                        <span className="block text-xs text-muted-foreground">
                                            {formatRelativeDateTime(
                                                sale.sold_at,
                                            )}
                                        </span>
                                    </Td>
                                    <Td>
                                        <span
                                            className={
                                                sale.customer
                                                    ? 'font-medium'
                                                    : 'text-muted-foreground'
                                            }
                                        >
                                            {sale.customer?.name ??
                                                'Client de passage'}
                                        </span>
                                        <span className="block text-xs text-muted-foreground">
                                            {sale.items_count} article
                                            {(sale.items_count ?? 0) > 1
                                                ? 's'
                                                : ''}
                                            {sale.user
                                                ? ` · par ${sale.user.name}`
                                                : ''}
                                        </span>
                                    </Td>
                                    <Td className="hidden md:table-cell">
                                        <PaymentBadge
                                            method={sale.payment_method}
                                        />
                                    </Td>
                                    <Td align="right" className="font-semibold">
                                        {formatHTG(sale.total)}
                                    </Td>
                                    <Td align="right">
                                        <div className="flex items-center justify-end gap-2">
                                            <SaleStatusBadge
                                                sale={sale}
                                                formatAmount={formatHTG}
                                            />
                                            {sale.balance > 0 && (
                                                <RecordPaymentDialog
                                                    sale={sale}
                                                />
                                            )}
                                        </div>
                                    </Td>
                                </tr>
                            ))}
                        </DataTable>
                        <Pagination page={sales} noun="ventes" />
                    </>
                )}
            </div>
        </>
    );
}

SalesIndex.layout = {
    breadcrumbs: [{ title: 'Ventes', href: SaleController.index() }],
};
