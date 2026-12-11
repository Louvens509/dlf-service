import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    Building2,
    CalendarDays,
    UserRound,
    Warehouse,
    XCircle,
} from 'lucide-react';
import PurchaseController from '@/actions/App/Http/Controllers/PurchaseController';
import SupplierController from '@/actions/App/Http/Controllers/SupplierController';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable, Td, Th } from '@/components/data-table';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { formatDateTime, formatHTG, formatNumber } from '@/lib/format';
import type { Purchase, PurchaseItem, Supplier } from '@/types';

type Props = {
    purchase: Purchase & { items: PurchaseItem[]; supplier: Supplier | null };
};

export default function PurchaseShow({ purchase }: Props) {
    const units = purchase.items.reduce((sum, item) => sum + item.quantity, 0);

    return (
        <>
            <Head title={`Approvisionnement ${purchase.number}`} />

            <div className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title={`Approvisionnement ${purchase.number}`}
                    description={`${formatNumber(units)} unités reçues le ${formatDateTime(purchase.purchased_at)}`}
                    icon={Warehouse}
                    actions={
                        <>
                            <Button variant="ghost" asChild>
                                <Link href={PurchaseController.index()}>
                                    <ArrowLeft />
                                    Retour
                                </Link>
                            </Button>
                            <ConfirmDialog
                                title={`Annuler l'approvisionnement ${purchase.number} ?`}
                                description="La marchandise ressort du stock. Impossible si une partie a déjà été vendue."
                                confirmLabel="Annuler l'approvisionnement"
                                form={PurchaseController.destroy.form(
                                    purchase.id,
                                )}
                                trigger={
                                    <Button
                                        variant="outline"
                                        className="text-destructive hover:text-destructive"
                                    >
                                        <XCircle />
                                        Annuler
                                    </Button>
                                }
                            />
                        </>
                    }
                />

                <div className="grid gap-3 sm:grid-cols-3">
                    <Info icon={<Building2 />} label="Fournisseur">
                        {purchase.supplier ? (
                            <Link
                                href={SupplierController.show(
                                    purchase.supplier.id,
                                )}
                                className="hover:underline"
                            >
                                {purchase.supplier.name}
                            </Link>
                        ) : (
                            'Sans fournisseur'
                        )}
                    </Info>
                    <Info icon={<CalendarDays />} label="Date">
                        {formatDateTime(purchase.purchased_at)}
                    </Info>
                    <Info icon={<UserRound />} label="Enregistré par">
                        {purchase.user?.name ?? '—'}
                    </Info>
                </div>

                <DataTable
                    head={
                        <>
                            <Th>Article</Th>
                            <Th align="right">Quantité</Th>
                            <Th align="right">Prix d'achat</Th>
                            <Th align="right">Total</Th>
                        </>
                    }
                >
                    {purchase.items.map((item) => (
                        <tr key={item.id}>
                            <Td>
                                <span className="font-medium">
                                    {item.product_name}
                                </span>
                                <span className="block text-xs text-muted-foreground">
                                    {item.variant_name}
                                </span>
                            </Td>
                            <Td align="right">{formatNumber(item.quantity)}</Td>
                            <Td align="right">{formatHTG(item.unit_cost)}</Td>
                            <Td align="right" className="font-medium">
                                {formatHTG(item.total)}
                            </Td>
                        </tr>
                    ))}
                    <tr className="bg-muted/40">
                        <Td className="font-semibold">Total</Td>
                        <Td align="right" className="font-semibold">
                            {formatNumber(units)}
                        </Td>
                        <Td />
                        <Td align="right" className="text-base font-bold">
                            {formatHTG(purchase.total)}
                        </Td>
                    </tr>
                </DataTable>

                {purchase.notes && (
                    <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">
                            Notes :{' '}
                        </span>
                        {purchase.notes}
                    </p>
                )}
            </div>
        </>
    );
}

PurchaseShow.layout = (props: Props) => ({
    breadcrumbs: [
        { title: 'Approvisionnements', href: PurchaseController.index() },
        {
            title: props.purchase.number,
            href: PurchaseController.show(props.purchase.id),
        },
    ],
});

function Info({
    icon,
    label,
    children,
}: {
    icon: React.ReactNode;
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex items-start gap-3 rounded-2xl border bg-card p-4 shadow-xs">
            <span className="mt-0.5 text-muted-foreground [&_svg]:size-4">
                {icon}
            </span>
            <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="truncate font-medium">{children}</p>
            </div>
        </div>
    );
}
