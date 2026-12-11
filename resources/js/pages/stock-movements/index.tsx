import { Head } from '@inertiajs/react';
import { History } from 'lucide-react';
import StockMovementController from '@/actions/App/Http/Controllers/StockMovementController';
import { MovementBadge } from '@/components/business-badges';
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
import { formatDateTime, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type {
    Option,
    Paginated,
    StockMovement,
    StockMovementType,
} from '@/types';

type Filters = { periode: string; type: string | null; q: string };

type Props = {
    movements: Paginated<StockMovement>;
    filters: Filters;
    periods: Option[];
    types: Option<StockMovementType>[];
};

export default function StockMovementsIndex({
    movements,
    filters,
    periods,
    types,
}: Props) {
    const filter = (changes: Partial<Filters>) =>
        applyFilters(filters, changes);

    return (
        <>
            <Head title="Mouvements de stock" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Mouvements de stock"
                    description="Le journal de chaque entrée et sortie : qui, quand, combien et pourquoi."
                    icon={History}
                />

                <FilterBar>
                    <SearchInput
                        value={filters.q}
                        placeholder="Produit, format ou référence (V-00012)…"
                        onSearch={(q) => filter({ q })}
                    />
                    <FilterSelect
                        label="Type de mouvement"
                        value={filters.type}
                        options={types}
                        allLabel="Tous les types"
                        onChange={(type) => filter({ type })}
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

                {movements.data.length === 0 ? (
                    <EmptyState
                        icon={History}
                        title="Aucun mouvement"
                        description="Aucune entrée ni sortie de stock ne correspond à ces filtres."
                    />
                ) : (
                    <>
                        <DataTable
                            head={
                                <>
                                    <Th>Date</Th>
                                    <Th>Article</Th>
                                    <Th>Type</Th>
                                    <Th align="right">Quantité</Th>
                                    <Th align="right">Stock après</Th>
                                    <Th className="hidden lg:table-cell">
                                        Détail
                                    </Th>
                                </>
                            }
                        >
                            {movements.data.map((movement) => (
                                <tr
                                    key={movement.id}
                                    className="transition hover:bg-muted/40"
                                >
                                    <Td className="whitespace-nowrap text-muted-foreground">
                                        {formatDateTime(movement.created_at)}
                                    </Td>
                                    <Td>
                                        <span className="font-medium">
                                            {movement.product_name}
                                        </span>
                                        <span className="block text-xs text-muted-foreground">
                                            {movement.variant_name}
                                        </span>
                                    </Td>
                                    <Td>
                                        <MovementBadge type={movement.type} />
                                    </Td>
                                    <Td
                                        align="right"
                                        className={cn(
                                            'font-semibold',
                                            movement.quantity > 0
                                                ? 'text-emerald-700 dark:text-emerald-300'
                                                : 'text-rose-600 dark:text-rose-400',
                                        )}
                                    >
                                        {movement.quantity > 0 ? '+' : '−'}
                                        {formatNumber(
                                            Math.abs(movement.quantity),
                                        )}
                                    </Td>
                                    <Td align="right">
                                        {formatNumber(movement.stock_after)}
                                    </Td>
                                    <Td className="hidden text-xs text-muted-foreground lg:table-cell">
                                        {[
                                            movement.reference,
                                            movement.note,
                                            movement.user?.name &&
                                                `par ${movement.user.name}`,
                                        ]
                                            .filter(Boolean)
                                            .join(' · ') || '—'}
                                    </Td>
                                </tr>
                            ))}
                        </DataTable>
                        <Pagination page={movements} noun="mouvements" />
                    </>
                )}
            </div>
        </>
    );
}

StockMovementsIndex.layout = {
    breadcrumbs: [
        { title: 'Mouvements de stock', href: StockMovementController.index() },
    ],
};
