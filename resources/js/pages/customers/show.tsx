import { Head, Link } from '@inertiajs/react';
import {
    CalendarDays,
    Hourglass,
    Mail,
    MapPin,
    Pencil,
    Phone,
    Receipt,
    ShoppingBag,
    StickyNote,
    Trash2,
    Wallet,
} from 'lucide-react';
import type { ReactNode } from 'react';
import CustomerController from '@/actions/App/Http/Controllers/CustomerController';
import SaleController from '@/actions/App/Http/Controllers/SaleController';
import { PaymentBadge, SaleStatusBadge } from '@/components/business-badges';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ContactFormDialog } from '@/components/contact-form-dialog';
import { DataTable, Td, Th } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { Pagination } from '@/components/pagination';
import { RecordPaymentDialog } from '@/components/sales/record-payment-dialog';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { useAccess } from '@/hooks/use-access';
import { useInitials } from '@/hooks/use-initials';
import {
    formatDate,
    formatDateTime,
    formatHTG,
    formatNumber,
} from '@/lib/format';
import type { Customer, Paginated, Sale } from '@/types';

type Props = {
    customer: Customer;
    sales: Paginated<Sale>;
    stats: {
        count: number;
        total: number;
        balance: number;
        first: string | null;
    };
};

export default function CustomerShow({ customer, sales, stats }: Props) {
    const getInitials = useInitials();
    const { isAdmin } = useAccess();

    return (
        <>
            <Head title={customer.name} />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                {/* ── Carte d'identité ── */}
                <section className="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-xs">
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-brand-100/80 to-transparent dark:from-brand-500/15" />
                    <div className="relative flex flex-wrap items-end justify-between gap-4 pt-6">
                        <div className="flex items-center gap-4">
                            <span className="inline-flex size-16 items-center justify-center rounded-2xl bg-brand-gradient text-xl font-semibold text-white shadow-lg shadow-brand-600/20">
                                {getInitials(customer.name)}
                            </span>
                            <div>
                                <h1 className="text-2xl font-semibold tracking-tight">
                                    {customer.name}
                                </h1>
                                <p className="text-sm text-muted-foreground">
                                    Client{' '}
                                    {stats.first
                                        ? `depuis le ${formatDate(stats.first)}`
                                        : 'sans achat pour l’instant'}
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button asChild>
                                <Link
                                    href={SaleController.create({
                                        query: { client: customer.id },
                                    })}
                                >
                                    <ShoppingBag />
                                    Nouvelle vente
                                </Link>
                            </Button>
                            <ContactFormDialog
                                kind="customer"
                                form={CustomerController.update.form(
                                    customer.id,
                                )}
                                values={customer}
                                trigger={
                                    <Button variant="outline">
                                        <Pencil />
                                        Modifier
                                    </Button>
                                }
                            />
                            {isAdmin && (
                                <ConfirmDialog
                                    title={`Supprimer ${customer.name} ?`}
                                    description="Ses ventes sont conservées dans l'historique, mais sans nom de client."
                                    form={CustomerController.destroy.form(
                                        customer.id,
                                    )}
                                    trigger={
                                        <Button
                                            variant="ghost"
                                            className="text-destructive hover:text-destructive"
                                        >
                                            <Trash2 />
                                            Supprimer
                                        </Button>
                                    }
                                />
                            )}
                        </div>
                    </div>

                    <dl className="relative mt-6 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                        <ContactItem icon={<Phone />} label="Téléphone">
                            {customer.phone ? (
                                <a
                                    href={`tel:${customer.phone}`}
                                    className="hover:underline"
                                >
                                    {customer.phone}
                                </a>
                            ) : null}
                        </ContactItem>
                        <ContactItem icon={<Mail />} label="E-mail">
                            {customer.email ? (
                                <a
                                    href={`mailto:${customer.email}`}
                                    className="hover:underline"
                                >
                                    {customer.email}
                                </a>
                            ) : null}
                        </ContactItem>
                        <ContactItem icon={<MapPin />} label="Adresse">
                            {customer.address}
                        </ContactItem>
                        <ContactItem icon={<StickyNote />} label="Notes">
                            {customer.notes}
                        </ContactItem>
                    </dl>
                </section>

                {/* ── Chiffres ── */}
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        label="Achats"
                        value={formatNumber(stats.count)}
                        icon={Receipt}
                        tone="sky"
                    />
                    <StatCard
                        label="Total dépensé"
                        value={formatHTG(stats.total)}
                        icon={Wallet}
                        tone="brand"
                    />
                    <StatCard
                        label="Reste à payer"
                        value={formatHTG(stats.balance)}
                        icon={Hourglass}
                        tone={stats.balance > 0 ? 'amber' : 'emerald'}
                        hint={
                            stats.balance > 0
                                ? 'Ventes à crédit non soldées'
                                : 'Rien à encaisser'
                        }
                    />
                    <StatCard
                        label="Panier moyen"
                        value={formatHTG(
                            stats.count > 0
                                ? Math.round(stats.total / stats.count)
                                : 0,
                        )}
                        icon={CalendarDays}
                        tone="slate"
                    />
                </div>

                {/* ── Historique ── */}
                <section className="space-y-3">
                    <h2 className="font-semibold tracking-tight">
                        Historique des achats
                    </h2>
                    {sales.data.length === 0 ? (
                        <EmptyState
                            icon={Receipt}
                            title="Aucun achat pour l’instant"
                            description="Les ventes enregistrées au nom de ce client apparaîtront ici."
                        />
                    ) : (
                        <>
                            <DataTable
                                head={
                                    <>
                                        <Th>Vente</Th>
                                        <Th>Date</Th>
                                        <Th className="hidden sm:table-cell">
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
                                                href={SaleController.show(
                                                    sale.id,
                                                )}
                                                className="font-medium hover:underline"
                                            >
                                                {sale.number}
                                            </Link>
                                            <span className="block text-xs text-muted-foreground">
                                                {sale.items_count} article
                                                {(sale.items_count ?? 0) > 1
                                                    ? 's'
                                                    : ''}
                                            </span>
                                        </Td>
                                        <Td className="text-muted-foreground">
                                            {formatDateTime(sale.sold_at)}
                                        </Td>
                                        <Td className="hidden sm:table-cell">
                                            <PaymentBadge
                                                method={sale.payment_method}
                                            />
                                        </Td>
                                        <Td
                                            align="right"
                                            className="font-medium"
                                        >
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
                </section>
            </div>
        </>
    );
}

CustomerShow.layout = (props: Props) => ({
    breadcrumbs: [
        { title: 'Clients', href: CustomerController.index() },
        {
            title: props.customer.name,
            href: CustomerController.show(props.customer.id),
        },
    ],
});

function ContactItem({
    icon,
    label,
    children,
}: {
    icon: ReactNode;
    label: string;
    children: ReactNode;
}) {
    return (
        <div className="flex items-start gap-3 rounded-xl bg-muted/50 p-3">
            <span className="mt-0.5 text-muted-foreground [&_svg]:size-4">
                {icon}
            </span>
            <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="truncate font-medium">
                    {children || (
                        <span className="font-normal text-muted-foreground">
                            —
                        </span>
                    )}
                </dd>
            </div>
        </div>
    );
}
