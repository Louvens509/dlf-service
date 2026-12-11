import { Head, Link } from '@inertiajs/react';
import { PackagePlus, Wallet, Warehouse } from 'lucide-react';
import PurchaseController from '@/actions/App/Http/Controllers/PurchaseController';
import { DataTable, Td, Th } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import {
    applyFilters,
    FilterBar,
    FilterSelect,
    SearchInput,
} from '@/components/filters';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { formatHTG, formatNumber, formatRelativeDateTime } from '@/lib/format';
import type { Option, Paginated, Purchase } from '@/types';

type Filters = { periode: string; q: string };

type Props = {
    purchases: Paginated<Purchase>;
    summary: { count: number; total: number };
    filters: Filters;
    periods: Option[];
};

export default function PurchasesIndex({
    purchases,
    summary,
    filters,
    periods,
}: Props) {
    const filter = (changes: Partial<Filters>) =>
        applyFilters(filters, changes);
    const periodLabel =
        periods.find((p) => p.value === filters.periode)?.label.toLowerCase() ??
        '';

    const newButton = (
        <Button asChild>
            <Link href={PurchaseController.create()}>
                <PackagePlus />
                Nouvel approvisionnement
            </Link>
        </Button>
    );

    return (
        <>
            <Head title="Approvisionnements" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Approvisionnements"
                    description="Chaque livraison de marchandise, avec le fournisseur et ce qu'elle a coûté."
                    icon={Warehouse}
                    actions={newButton}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                    <StatCard
                        label="Approvisionnements"
                        value={formatNumber(summary.count)}
                        hint={periodLabel}
                        icon={Warehouse}
                    />
                    <StatCard
                        label="Montant total"
                        value={formatHTG(summary.total)}
                        hint={periodLabel}
                        icon={Wallet}
                        tone="sky"
                    />
                </div>

                <FilterBar>
                    <SearchInput
                        value={filters.q}
                        placeholder="N° ou fournisseur…"
                        onSearch={(q) => filter({ q })}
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

                {purchases.data.length === 0 ? (
                    <EmptyState
                        icon={Warehouse}
                        title="Aucun approvisionnement"
                        description="Quand tu reçois de la marchandise, enregistre-la ici : le stock se met à jour tout seul."
                        action={newButton}
                    />
                ) : (
                    <>
                        <DataTable
                            head={
                                <>
                                    <Th>Numéro</Th>
                                    <Th>Fournisseur</Th>
                                    <Th align="right">Unités</Th>
                                    <Th align="right">Total</Th>
                                </>
                            }
                        >
                            {purchases.data.map((purchase) => (
                                <tr
                                    key={purchase.id}
                                    className="transition hover:bg-muted/40"
                                >
                                    <Td>
                                        <Link
                                            href={PurchaseController.show(
                                                purchase.id,
                                            )}
                                            className="font-medium hover:underline"
                                        >
                                            {purchase.number}
                                        </Link>
                                        <span className="block text-xs text-muted-foreground">
                                            {formatRelativeDateTime(
                                                purchase.purchased_at,
                                            )}
                                        </span>
                                    </Td>
                                    <Td>
                                        <span
                                            className={
                                                purchase.supplier
                                                    ? 'font-medium'
                                                    : 'text-muted-foreground'
                                            }
                                        >
                                            {purchase.supplier?.name ??
                                                'Sans fournisseur'}
                                        </span>
                                        <span className="block text-xs text-muted-foreground">
                                            {purchase.items_count} ligne
                                            {(purchase.items_count ?? 0) > 1
                                                ? 's'
                                                : ''}
                                            {purchase.user
                                                ? ` · par ${purchase.user.name}`
                                                : ''}
                                        </span>
                                    </Td>
                                    <Td align="right">
                                        {formatNumber(
                                            Number(purchase.units ?? 0),
                                        )}
                                    </Td>
                                    <Td align="right" className="font-semibold">
                                        {formatHTG(purchase.total)}
                                    </Td>
                                </tr>
                            ))}
                        </DataTable>
                        <Pagination
                            page={purchases}
                            noun="approvisionnements"
                        />
                    </>
                )}
            </div>
        </>
    );
}

PurchasesIndex.layout = {
    breadcrumbs: [
        { title: 'Approvisionnements', href: PurchaseController.index() },
    ],
};
