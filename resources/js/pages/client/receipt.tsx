import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import ClientAreaController from '@/actions/App/Http/Controllers/ClientAreaController';
import { ReceiptTicket } from '@/components/sales/receipt-ticket';
import type { ReceiptSale } from '@/components/sales/receipt-ticket';
import { Button } from '@/components/ui/button';
import type { Shop } from '@/types';

type Props = {
    sale: ReceiptSale;
    shop: Shop;
};

/**
 * Le reçu d'un achat, vu par le client lui-même (imprimable).
 */
export default function ClientReceipt({ sale, shop }: Props) {
    return (
        <>
            <Head title={`Reçu ${sale.number}`} />

            <div className="mx-auto w-full max-w-3xl space-y-6 p-4 md:p-6 print:max-w-none print:p-0">
                <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                    <Button variant="ghost" asChild>
                        <Link href={ClientAreaController.home()}>
                            <ArrowLeft />
                            Mes achats
                        </Link>
                    </Button>
                    <Button variant="outline" onClick={() => window.print()}>
                        <Printer />
                        Imprimer
                    </Button>
                </div>

                <ReceiptTicket sale={sale} shop={shop} />
            </div>
        </>
    );
}

ClientReceipt.layout = (props: Props) => ({
    breadcrumbs: [
        { title: 'Mon espace', href: ClientAreaController.home() },
        {
            title: `Reçu ${props.sale.number}`,
            href: ClientAreaController.receipt(props.sale.id),
        },
    ],
});
