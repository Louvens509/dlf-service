import { Link } from '@inertiajs/react';
import CustomerController from '@/actions/App/Http/Controllers/CustomerController';
import AppLogoMark from '@/components/app-logo-mark';
import { PaymentBadge, SaleStatusBadge } from '@/components/business-badges';
import { MobileNumbers } from '@/components/mobile-payment';
import { formatDateTime, formatHTG, formatNumber } from '@/lib/format';
import type { Customer, Sale, SaleItem, Shop } from '@/types';

export type ReceiptSale = Sale & {
    items: SaleItem[];
    customer: Pick<Customer, 'id' | 'name'> | Customer | null;
};

/**
 * Le ticket d'une vente, tel qu'il s'imprime. Partagé par la boutique (page Vente)
 * et par l'espace client (page « Mon reçu »).
 */
export function ReceiptTicket({
    sale,
    shop,
    linkCustomer = false,
}: {
    sale: ReceiptSale;
    shop: Shop;
    /** Le nom du client ouvre sa fiche (seulement pour l'équipe). */
    linkCustomer?: boolean;
}) {
    const units = sale.items.reduce((sum, item) => sum + item.quantity, 0);

    return (
        <article className="relative mx-auto max-w-xl overflow-hidden rounded-3xl border bg-card shadow-lg print:max-w-none print:rounded-none print:border-0 print:shadow-none">
            <div className="h-1.5 bg-brand-gradient print:hidden" />

            <div className="space-y-6 p-6 sm:p-8">
                <header className="flex flex-col items-center gap-2 text-center">
                    <AppLogoMark className="size-12" />
                    <div>
                        <h1 className="text-xl font-bold tracking-tight">
                            {shop.name}
                        </h1>
                        {shop.slogan && (
                            <p className="text-sm text-muted-foreground">
                                {shop.slogan}
                            </p>
                        )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                        {[shop.address, shop.phone, shop.email]
                            .filter(Boolean)
                            .join(' · ')}
                    </p>
                </header>

                <div className="grid grid-cols-2 gap-3 rounded-2xl bg-muted/50 p-4 text-sm print:bg-transparent print:p-0">
                    <Info label="Reçu n°" value={sale.number} strong />
                    <Info
                        label="Date"
                        value={formatDateTime(sale.sold_at)}
                        alignRight
                    />
                    <div>
                        <p className="text-xs text-muted-foreground">Client</p>
                        {sale.customer && linkCustomer ? (
                            <Link
                                href={CustomerController.show(sale.customer.id)}
                                className="font-medium hover:underline print:no-underline"
                            >
                                {sale.customer.name}
                            </Link>
                        ) : (
                            <p className="font-medium">
                                {sale.customer?.name ?? 'Client de passage'}
                            </p>
                        )}
                    </div>
                    <Info
                        label="Vendeur"
                        value={sale.user?.name ?? '—'}
                        alignRight
                    />
                </div>

                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b text-left text-xs text-muted-foreground uppercase">
                            <th className="pb-2 font-medium">Article</th>
                            <th className="pb-2 text-right font-medium">Qté</th>
                            <th className="pb-2 text-right font-medium">
                                Prix
                            </th>
                            <th className="pb-2 text-right font-medium">
                                Total
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-dashed">
                        {sale.items.map((item) => (
                            <tr key={item.id}>
                                <td className="py-2.5 pr-2">
                                    <span className="font-medium">
                                        {item.product_name}
                                    </span>
                                    <span className="block text-xs text-muted-foreground">
                                        {item.variant_name}
                                    </span>
                                </td>
                                <td className="py-2.5 text-right tabular-nums">
                                    {item.quantity}
                                </td>
                                <td className="py-2.5 text-right tabular-nums">
                                    {formatHTG(item.unit_price)}
                                </td>
                                <td className="py-2.5 text-right font-medium tabular-nums">
                                    {formatHTG(item.total)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <dl className="space-y-1.5 border-t border-dashed pt-4 text-sm">
                    <Row
                        label={`Sous-total (${formatNumber(units)} articles)`}
                        value={formatHTG(sale.subtotal)}
                    />
                    {sale.discount > 0 && (
                        <Row
                            label="Remise"
                            value={`− ${formatHTG(sale.discount)}`}
                        />
                    )}
                    <div className="flex items-baseline justify-between pt-1">
                        <dt className="font-semibold">Total</dt>
                        <dd className="text-2xl font-bold tracking-tight tabular-nums">
                            {formatHTG(sale.total)}
                        </dd>
                    </div>
                    <Row label="Payé" value={formatHTG(sale.amount_paid)} />
                    {sale.balance > 0 && (
                        <Row
                            label="Reste à payer"
                            value={formatHTG(sale.balance)}
                            strong
                        />
                    )}
                </dl>

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex flex-wrap items-center gap-2">
                        <PaymentBadge method={sale.payment_method} />
                        {sale.payment_reference && (
                            <span className="text-xs text-muted-foreground">
                                Transaction n°{' '}
                                <span className="font-mono font-medium text-foreground">
                                    {sale.payment_reference}
                                </span>
                            </span>
                        )}
                    </span>
                    <SaleStatusBadge sale={sale} formatAmount={formatHTG} />
                </div>

                {sale.notes && (
                    <p className="rounded-xl bg-muted/50 p-3 text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">
                            Note :{' '}
                        </span>
                        {sale.notes}
                    </p>
                )}

                <footer className="space-y-1.5 border-t border-dashed pt-4 text-center text-xs text-muted-foreground">
                    {sale.balance > 0 && (
                        <p className="font-medium text-foreground">
                            Pour régler le reste, paie par mobile :
                        </p>
                    )}
                    <MobileNumbers
                        compact
                        className="font-medium text-foreground"
                    />
                    {shop.receipt_footer && <p>{shop.receipt_footer}</p>}
                </footer>
            </div>
        </article>
    );
}

function Info({
    label,
    value,
    strong = false,
    alignRight = false,
}: {
    label: string;
    value: string;
    strong?: boolean;
    alignRight?: boolean;
}) {
    return (
        <div className={alignRight ? 'text-right' : undefined}>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={strong ? 'font-semibold' : 'font-medium'}>{value}</p>
        </div>
    );
}

function Row({
    label,
    value,
    strong = false,
}: {
    label: string;
    value: string;
    strong?: boolean;
}) {
    return (
        <div
            className={
                strong
                    ? 'flex justify-between font-semibold text-amber-700 dark:text-amber-300'
                    : 'flex justify-between'
            }
        >
            <dt className={strong ? '' : 'text-muted-foreground'}>{label}</dt>
            <dd className="tabular-nums">{value}</dd>
        </div>
    );
}
