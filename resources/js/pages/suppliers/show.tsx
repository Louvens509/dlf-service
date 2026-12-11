import { Head, Link } from '@inertiajs/react';
import {
    Building2,
    CalendarDays,
    Mail,
    MapPin,
    PackagePlus,
    Pencil,
    Phone,
    Trash2,
    UserRound,
    Wallet,
    Warehouse,
} from 'lucide-react';
import type { ReactNode } from 'react';
import PurchaseController from '@/actions/App/Http/Controllers/PurchaseController';
import SupplierController from '@/actions/App/Http/Controllers/SupplierController';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ContactFormDialog } from '@/components/contact-form-dialog';
import { DataTable, Td, Th } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { Pagination } from '@/components/pagination';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import {
    formatDate,
    formatDateTime,
    formatHTG,
    formatNumber,
} from '@/lib/format';
import type { Paginated, Purchase, Supplier } from '@/types';

type Props = {
    supplier: Supplier;
    purchases: Paginated<Purchase>;
    stats: { count: number; total: number; last: string | null };
};

export default function SupplierShow({ supplier, purchases, stats }: Props) {
    return (
        <>
            <Head title={supplier.name} />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <section className="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-xs">
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-brand-100/80 to-transparent dark:from-brand-500/15" />
                    <div className="relative flex flex-wrap items-end justify-between gap-4 pt-6">
                        <div className="flex items-center gap-4">
                            <span className="inline-flex size-16 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-lg shadow-brand-600/20">
                                <Building2 className="size-7" />
                            </span>
                            <div>
                                <h1 className="text-2xl font-semibold tracking-tight">
                                    {supplier.name}
                                </h1>
                                <p className="text-sm text-muted-foreground">
                                    {stats.last
                                        ? `Dernier approvisionnement le ${formatDate(stats.last)}`
                                        : 'Aucun approvisionnement pour l’instant'}
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button asChild>
                                <Link
                                    href={PurchaseController.create({
                                        query: { fournisseur: supplier.id },
                                    })}
                                >
                                    <PackagePlus />
                                    Nouvel approvisionnement
                                </Link>
                            </Button>
                            <ContactFormDialog
                                kind="supplier"
                                form={SupplierController.update.form(
                                    supplier.id,
                                )}
                                values={supplier}
                                trigger={
                                    <Button variant="outline">
                                        <Pencil />
                                        Modifier
                                    </Button>
                                }
                            />
                            <ConfirmDialog
                                title={`Supprimer ${supplier.name} ?`}
                                description="Ses approvisionnements restent dans l'historique, sans nom de fournisseur."
                                form={SupplierController.destroy.form(
                                    supplier.id,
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
                        </div>
                    </div>

                    <dl className="relative mt-6 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                        <ContactItem icon={<UserRound />} label="Contact">
                            {supplier.contact_name}
                        </ContactItem>
                        <ContactItem icon={<Phone />} label="Téléphone">
                            {supplier.phone ? (
                                <a
                                    href={`tel:${supplier.phone}`}
                                    className="hover:underline"
                                >
                                    {supplier.phone}
                                </a>
                            ) : null}
                        </ContactItem>
                        <ContactItem icon={<Mail />} label="E-mail">
                            {supplier.email ? (
                                <a
                                    href={`mailto:${supplier.email}`}
                                    className="hover:underline"
                                >
                                    {supplier.email}
                                </a>
                            ) : null}
                        </ContactItem>
                        <ContactItem icon={<MapPin />} label="Adresse">
                            {supplier.address}
                        </ContactItem>
                    </dl>
                </section>

                <div className="grid gap-4 sm:grid-cols-3">
                    <StatCard
                        label="Approvisionnements"
                        value={formatNumber(stats.count)}
                        icon={Warehouse}
                    />
                    <StatCard
                        label="Total acheté"
                        value={formatHTG(stats.total)}
                        icon={Wallet}
                        tone="sky"
                    />
                    <StatCard
                        label="Achat moyen"
                        value={formatHTG(
                            stats.count > 0
                                ? Math.round(stats.total / stats.count)
                                : 0,
                        )}
                        icon={CalendarDays}
                        tone="sky"
                    />
                </div>

                <section className="space-y-3">
                    <h2 className="font-semibold tracking-tight">
                        Approvisionnements
                    </h2>
                    {purchases.data.length === 0 ? (
                        <EmptyState
                            icon={Warehouse}
                            title="Aucun approvisionnement"
                            description="Enregistre une livraison de ce fournisseur : ton stock sera mis à jour automatiquement."
                        />
                    ) : (
                        <>
                            <DataTable
                                head={
                                    <>
                                        <Th>Numéro</Th>
                                        <Th>Date</Th>
                                        <Th align="right">Articles</Th>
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
                                        </Td>
                                        <Td className="text-muted-foreground">
                                            {formatDateTime(
                                                purchase.purchased_at,
                                            )}
                                        </Td>
                                        <Td align="right">
                                            {formatNumber(
                                                purchase.items_count ?? 0,
                                            )}
                                        </Td>
                                        <Td
                                            align="right"
                                            className="font-medium"
                                        >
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
                </section>
            </div>
        </>
    );
}

SupplierShow.layout = (props: Props) => ({
    breadcrumbs: [
        { title: 'Fournisseurs', href: SupplierController.index() },
        {
            title: props.supplier.name,
            href: SupplierController.show(props.supplier.id),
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
