import { Head, Link } from '@inertiajs/react';
import { Hourglass, Phone, Plus, UserRound, Users } from 'lucide-react';
import CustomerController from '@/actions/App/Http/Controllers/CustomerController';
import { ContactFormDialog } from '@/components/contact-form-dialog';
import { DataTable, Td, Th } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { applyFilters, FilterBar, SearchInput } from '@/components/filters';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { useInitials } from '@/hooks/use-initials';
import { formatDate, formatHTG, formatNumber } from '@/lib/format';
import type { CustomerRow, Paginated } from '@/types';

type Props = {
    customers: Paginated<CustomerRow>;
    search: string;
    summary: { count: number; receivable: number };
};

export default function CustomersIndex({ customers, search, summary }: Props) {
    const getInitials = useInitials();

    const addButton = (
        <ContactFormDialog
            kind="customer"
            form={CustomerController.store.form()}
            trigger={
                <Button>
                    <Plus />
                    Nouveau client
                </Button>
            }
        />
    );

    return (
        <>
            <Head title="Clients" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Clients"
                    description="Ton carnet de clients : ce qu'ils achètent et ce qu'ils te doivent."
                    icon={Users}
                    actions={addButton}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                    <StatCard
                        label="Clients enregistrés"
                        value={formatNumber(summary.count)}
                        icon={UserRound}
                        tone="sky"
                    />
                    <StatCard
                        label="Reste à encaisser (ventes à crédit)"
                        value={formatHTG(summary.receivable)}
                        icon={Hourglass}
                        tone="amber"
                    />
                </div>

                <FilterBar>
                    <SearchInput
                        value={search}
                        placeholder="Rechercher un nom, un téléphone, un e-mail…"
                        onSearch={(q) => applyFilters({}, { q })}
                    />
                </FilterBar>

                {customers.data.length === 0 ? (
                    <EmptyState
                        icon={Users}
                        title={
                            search
                                ? 'Aucun client trouvé'
                                : 'Aucun client pour l’instant'
                        }
                        description={
                            search
                                ? 'Essaie un autre nom ou numéro.'
                                : 'Ajoute tes clients fidèles pour suivre leurs achats et leurs crédits.'
                        }
                        action={!search && addButton}
                    />
                ) : (
                    <>
                        <DataTable
                            head={
                                <>
                                    <Th>Client</Th>
                                    <Th className="hidden md:table-cell">
                                        Téléphone
                                    </Th>
                                    <Th align="right">Achats</Th>
                                    <Th align="right">Total dépensé</Th>
                                    <Th align="right">Reste à payer</Th>
                                    <Th className="hidden lg:table-cell">
                                        Dernier achat
                                    </Th>
                                </>
                            }
                        >
                            {customers.data.map((customer) => (
                                <tr
                                    key={customer.id}
                                    className="transition hover:bg-muted/40"
                                >
                                    <Td>
                                        <Link
                                            href={CustomerController.show(
                                                customer.id,
                                            )}
                                            className="flex items-center gap-3"
                                        >
                                            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold text-zinc-700 ring-1 ring-zinc-900/10 ring-inset dark:bg-zinc-500/15 dark:text-zinc-200 dark:ring-white/10">
                                                {getInitials(customer.name)}
                                            </span>
                                            <span className="min-w-0">
                                                <span className="block truncate font-medium hover:underline">
                                                    {customer.name}
                                                </span>
                                                {customer.address && (
                                                    <span className="block truncate text-xs text-muted-foreground">
                                                        {customer.address}
                                                    </span>
                                                )}
                                            </span>
                                        </Link>
                                    </Td>
                                    <Td className="hidden text-muted-foreground md:table-cell">
                                        {customer.phone ? (
                                            <a
                                                href={`tel:${customer.phone}`}
                                                className="inline-flex items-center gap-1.5 hover:text-foreground"
                                            >
                                                <Phone className="size-3.5" />
                                                {customer.phone}
                                            </a>
                                        ) : (
                                            '—'
                                        )}
                                    </Td>
                                    <Td align="right">
                                        {formatNumber(customer.sales_count)}
                                    </Td>
                                    <Td align="right" className="font-medium">
                                        {formatHTG(customer.total_spent)}
                                    </Td>
                                    <Td align="right">
                                        {customer.balance > 0 ? (
                                            <span className="font-semibold text-amber-700 dark:text-amber-300">
                                                {formatHTG(customer.balance)}
                                            </span>
                                        ) : (
                                            <span className="text-muted-foreground">
                                                —
                                            </span>
                                        )}
                                    </Td>
                                    <Td className="hidden text-muted-foreground lg:table-cell">
                                        {formatDate(customer.last_sale_at)}
                                    </Td>
                                </tr>
                            ))}
                        </DataTable>
                        <Pagination page={customers} noun="clients" />
                    </>
                )}
            </div>
        </>
    );
}

CustomersIndex.layout = {
    breadcrumbs: [{ title: 'Clients', href: CustomerController.index() }],
};
