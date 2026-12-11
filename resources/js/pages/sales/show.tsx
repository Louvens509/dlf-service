import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer, ShoppingCart, XCircle } from 'lucide-react';
import SaleController from '@/actions/App/Http/Controllers/SaleController';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ReceiptTicket } from '@/components/sales/receipt-ticket';
import type { ReceiptSale } from '@/components/sales/receipt-ticket';
import { RecordPaymentDialog } from '@/components/sales/record-payment-dialog';
import { Button } from '@/components/ui/button';
import { useAccess } from '@/hooks/use-access';
import { formatNumber } from '@/lib/format';
import type { Shop } from '@/types';

type Props = {
    sale: ReceiptSale;
    shop: Shop;
};

/**
 * Le reçu d'une vente. Le bouton "Imprimer" n'imprime que le ticket
 * (le menu et les boutons sont masqués à l'impression).
 * Seul l'administrateur peut annuler une vente.
 */
export default function SaleShow({ sale, shop }: Props) {
    const { isAdmin } = useAccess();
    const units = sale.items.reduce((sum, item) => sum + item.quantity, 0);

    return (
        <>
            <Head title={`Vente ${sale.number}`} />

            <div className="mx-auto w-full max-w-3xl space-y-6 p-4 md:p-6 print:max-w-none print:p-0">
                {/* ── Actions (cachées à l'impression) ── */}
                <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                    <Button variant="ghost" asChild>
                        <Link href={SaleController.index()}>
                            <ArrowLeft />
                            {isAdmin ? 'Toutes les ventes' : 'Mes ventes'}
                        </Link>
                    </Button>
                    <div className="flex flex-wrap gap-2">
                        {sale.balance > 0 && (
                            <RecordPaymentDialog sale={sale} size="default" />
                        )}
                        <Button
                            variant="outline"
                            onClick={() => window.print()}
                        >
                            <Printer />
                            Imprimer
                        </Button>
                        {isAdmin && (
                            <ConfirmDialog
                                title={`Annuler la vente ${sale.number} ?`}
                                description={`Les ${formatNumber(units)} articles reviennent en stock et la vente disparaît des chiffres. Cette action est définitive.`}
                                confirmLabel="Annuler la vente"
                                form={SaleController.destroy.form(sale.id)}
                                trigger={
                                    <Button
                                        variant="ghost"
                                        className="text-destructive hover:text-destructive"
                                    >
                                        <XCircle />
                                        Annuler
                                    </Button>
                                }
                            />
                        )}
                        <Button asChild>
                            <Link href={SaleController.create()}>
                                <ShoppingCart />
                                Nouvelle vente
                            </Link>
                        </Button>
                    </div>
                </div>

                <ReceiptTicket sale={sale} shop={shop} linkCustomer />
            </div>
        </>
    );
}

SaleShow.layout = (props: Props) => ({
    breadcrumbs: [
        { title: 'Ventes', href: SaleController.index() },
        { title: props.sale.number, href: SaleController.show(props.sale.id) },
    ],
});
