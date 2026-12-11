import { Head, Link } from '@inertiajs/react';
import { Building2, Phone, Plus, Truck, Warehouse } from 'lucide-react';
import SupplierController from '@/actions/App/Http/Controllers/SupplierController';
import { ContactFormDialog } from '@/components/contact-form-dialog';
import { DataTable, Td, Th } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { applyFilters, FilterBar, SearchInput } from '@/components/filters';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { formatDate, formatHTG, formatNumber } from '@/lib/format';
import type { Paginated, SupplierRow } from '@/types';

type Props = {
    suppliers: Paginated<SupplierRow>;
    search: string;
    summary: { count: number; month: number };
};

export default function SuppliersIndex({ suppliers, search, summary }: Props) {
    const addButton = (
        <ContactFormDialog
            kind="supplier"
            form={SupplierController.store.form()}
            trigger={
                <Button>
                    <Plus />
                    Nouveau fournisseur
                </Button>
            }
        />
    );

    return (
        <>
            <Head title="Fournisseurs" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Fournisseurs"
                    description="Les grossistes et fabricants chez qui tu achètes ta marchandise."
                    icon={Truck}
                    actions={addButton}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                    <StatCard
                        label="Fournisseurs"
                        value={formatNumber(summary.count)}
                        icon={Building2}
                    />
                    <StatCard
                        label="Achats ce mois-ci"
                        value={formatHTG(summary.month)}
                        icon={Warehouse}
                        tone="sky"
                    />
                </div>

                <FilterBar>
                    <SearchInput
                        value={search}
                        placeholder="Rechercher un fournisseur, un contact, un téléphone…"
                        onSearch={(q) => applyFilters({}, { q })}
                    />
                </FilterBar>

                {suppliers.data.length === 0 ? (
                    <EmptyState
                        icon={Truck}
                        title={
                            search
                                ? 'Aucun fournisseur trouvé'
                                : 'Aucun fournisseur pour l’instant'
                        }
                        description={
                            search
                                ? 'Essaie un autre nom.'
                                : 'Ajoute tes fournisseurs pour savoir chez qui tu achètes et combien.'
                        }
                        action={!search && addButton}
                    />
                ) : (
                    <>
                        <DataTable
                            head={
                                <>
                                    <Th>Fournisseur</Th>
                                    <Th className="hidden md:table-cell">
                                        Contact
                                    </Th>
                                    <Th align="right">Approvisionnements</Th>
                                    <Th align="right">Total acheté</Th>
                                    <Th className="hidden lg:table-cell">
                                        Dernier achat
                                    </Th>
                                </>
                            }
                        >
                            {suppliers.data.map((supplier) => (
                                <tr
                                    key={supplier.id}
                                    className="transition hover:bg-muted/40"
                                >
                                    <Td>
                                        <Link
                                            href={SupplierController.show(
                                                supplier.id,
                                            )}
                                            className="flex items-center gap-3"
                                        >
                                            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 ring-1 ring-zinc-900/10 ring-inset dark:bg-zinc-500/15 dark:text-zinc-200 dark:ring-white/10">
                                                <Building2 className="size-4" />
                                            </span>
                                            <span className="min-w-0">
                                                <span className="block truncate font-medium hover:underline">
                                                    {supplier.name}
                                                </span>
                                                {supplier.email && (
                                                    <span className="block truncate text-xs text-muted-foreground">
                                                        {supplier.email}
                                                    </span>
                                                )}
                                            </span>
                                        </Link>
                                    </Td>
                                    <Td className="hidden text-muted-foreground md:table-cell">
                                        <span className="block text-foreground">
                                            {supplier.contact_name ?? '—'}
                                        </span>
                                        {supplier.phone && (
                                            <a
                                                href={`tel:${supplier.phone}`}
                                                className="inline-flex items-center gap-1.5 text-xs hover:text-foreground"
                                            >
                                                <Phone className="size-3" />
                                                {supplier.phone}
                                            </a>
                                        )}
                                    </Td>
                                    <Td align="right">
                                        {formatNumber(supplier.purchases_count)}
                                    </Td>
                                    <Td align="right" className="font-medium">
                                        {formatHTG(supplier.total_purchased)}
                                    </Td>
                                    <Td className="hidden text-muted-foreground lg:table-cell">
                                        {formatDate(supplier.last_purchase_at)}
                                    </Td>
                                </tr>
                            ))}
                        </DataTable>
                        <Pagination page={suppliers} noun="fournisseurs" />
                    </>
                )}
            </div>
        </>
    );
}

SuppliersIndex.layout = {
    breadcrumbs: [{ title: 'Fournisseurs', href: SupplierController.index() }],
};
