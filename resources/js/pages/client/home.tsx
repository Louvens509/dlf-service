import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    CalendarClock,
    CircleCheck,
    HandCoins,
    Receipt,
    ShoppingBag,
    Smartphone,
    Wallet,
} from 'lucide-react';
import ClientAreaController from '@/actions/App/Http/Controllers/ClientAreaController';
import { LOGO } from '@/components/app-logo-mark';
import { PaymentBadge, SaleStatusBadge } from '@/components/business-badges';
import { DataTable, Td, Th } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { MobileNumbers } from '@/components/mobile-payment';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import {
    formatDate,
    formatDateTime,
    formatHTG,
    formatNumber,
} from '@/lib/format';
import type { Sale } from '@/types';

type Props = {
    sales: (Sale & { items_count: number })[];
    summary: {
        count: number;
        spent: number;
        due: number;
        lastPurchaseAt: string | null;
    };
};

const PAY_STEPS = [
    'Envoie le montant au numéro MonCash ou NatCash de la boutique.',
    'Garde le numéro de transaction que tu reçois par SMS.',
    'Montre-le à la boutique : le paiement est ajouté à ton compte.',
];

/**
 * L'espace d'un client : ses achats, ses reçus, ce qu'il doit et comment payer.
 */
export default function ClientHome({ sales, summary }: Props) {
    const { auth } = usePage().props;
    const firstName = auth.user.name.split(' ')[0];
    const owes = summary.due > 0;

    return (
        <>
            <Head title="Mon espace" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                {/* ── Bienvenue ── */}
                <section className="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-xs sm:p-8">
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-500 to-transparent" />
                    <div className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-brand-500/10 blur-3xl" />

                    <div className="relative flex flex-wrap items-center justify-between gap-6">
                        <div className="flex items-center gap-4">
                            <img
                                src={LOGO.emblem}
                                alt=""
                                className="hidden size-16 rounded-2xl shadow-md ring-1 ring-black/10 sm:block"
                            />
                            <div className="space-y-1">
                                <p className="text-sm font-medium text-brand-700 dark:text-brand-300">
                                    Espace client
                                </p>
                                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                                    Bonjour {firstName}
                                </h1>
                                <p className="text-sm text-muted-foreground">
                                    {summary.lastPurchaseAt
                                        ? `Ton dernier achat date du ${formatDate(summary.lastPurchaseAt)}.`
                                        : 'Retrouve ici tes achats, tes reçus et les prix de la boutique.'}
                                </p>
                            </div>
                        </div>
                        <Button size="lg" asChild>
                            <Link href={ClientAreaController.catalogue()}>
                                <ShoppingBag />
                                Voir le catalogue
                            </Link>
                        </Button>
                    </div>
                </section>

                {/* ── Chiffres ── */}
                <div className="grid gap-4 sm:grid-cols-3">
                    <StatCard
                        label="Mes achats"
                        value={formatNumber(summary.count)}
                        hint={
                            summary.count === 0
                                ? 'Aucun achat pour l’instant'
                                : 'reçus enregistrés'
                        }
                        icon={Receipt}
                        tone="sky"
                    />
                    <StatCard
                        label="Total de mes achats"
                        value={formatHTG(summary.spent)}
                        hint="depuis le début"
                        icon={Wallet}
                        tone="brand"
                    />
                    <StatCard
                        label="Reste à payer"
                        value={formatHTG(summary.due)}
                        hint={
                            owes
                                ? 'à régler par MonCash ou NatCash'
                                : 'Tout est payé, merci !'
                        }
                        icon={owes ? HandCoins : CircleCheck}
                        tone={owes ? 'amber' : 'emerald'}
                    />
                </div>

                {/* ── Payer par mobile ── */}
                <section
                    className={
                        owes
                            ? 'grid gap-6 rounded-3xl border border-amber-200/80 bg-amber-50/40 p-6 lg:grid-cols-[1fr_1.1fr] dark:border-amber-500/25 dark:bg-amber-500/5'
                            : 'grid gap-6 rounded-3xl border bg-card p-6 shadow-xs lg:grid-cols-[1fr_1.1fr]'
                    }
                    aria-labelledby="pay-title"
                >
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-sm">
                                <Smartphone className="size-5" />
                            </span>
                            <div>
                                <h2 id="pay-title" className="font-semibold">
                                    {owes
                                        ? `Régler ${formatHTG(summary.due)}`
                                        : 'Payer par téléphone'}
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    Sans te déplacer, avec MonCash ou NatCash.
                                </p>
                            </div>
                        </div>
                        <ol className="space-y-2.5">
                            {PAY_STEPS.map((step, index) => (
                                <li
                                    key={step}
                                    className="flex items-start gap-3 text-sm"
                                >
                                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700 ring-1 ring-brand-600/15 dark:bg-brand-500/15 dark:text-brand-300">
                                        {index + 1}
                                    </span>
                                    <span className="pt-0.5">{step}</span>
                                </li>
                            ))}
                        </ol>
                    </div>
                    <MobileNumbers className="self-center sm:grid-cols-1 xl:grid-cols-2" />
                </section>

                {/* ── Mes achats ── */}
                <section className="space-y-3" aria-labelledby="sales-title">
                    <h2 id="sales-title" className="font-semibold">
                        Mes achats
                    </h2>

                    {sales.length === 0 ? (
                        <EmptyState
                            icon={ShoppingBag}
                            title="Aucun achat pour l’instant"
                            description="Lors de ton prochain passage, donne ton nom ou ton e-mail à la caisse : tes achats et tes reçus apparaîtront ici."
                            action={
                                <Button variant="outline" asChild>
                                    <Link
                                        href={ClientAreaController.catalogue()}
                                    >
                                        Découvrir le catalogue
                                        <ArrowRight />
                                    </Link>
                                </Button>
                            }
                        />
                    ) : (
                        <DataTable
                            head={
                                <>
                                    <Th>Reçu</Th>
                                    <Th className="hidden sm:table-cell">
                                        Paiement
                                    </Th>
                                    <Th align="right">Total</Th>
                                    <Th>Statut</Th>
                                    <Th align="right">
                                        <span className="sr-only">Reçu</span>
                                    </Th>
                                </>
                            }
                        >
                            {sales.map((sale) => (
                                <tr
                                    key={sale.id}
                                    className="transition hover:bg-muted/40"
                                >
                                    <Td>
                                        <p className="font-medium">
                                            {sale.number}
                                        </p>
                                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                            <CalendarClock className="size-3" />
                                            {formatDateTime(
                                                sale.sold_at,
                                            )} ·{' '}
                                            {formatNumber(sale.items_count)}{' '}
                                            article
                                            {sale.items_count > 1 ? 's' : ''}
                                        </p>
                                    </Td>
                                    <Td className="hidden sm:table-cell">
                                        <PaymentBadge
                                            method={sale.payment_method}
                                        />
                                    </Td>
                                    <Td align="right" className="font-medium">
                                        {formatHTG(sale.total)}
                                    </Td>
                                    <Td>
                                        <SaleStatusBadge
                                            sale={sale}
                                            formatAmount={formatHTG}
                                        />
                                    </Td>
                                    <Td align="right">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            asChild
                                        >
                                            <Link
                                                href={ClientAreaController.receipt(
                                                    sale.id,
                                                )}
                                            >
                                                Voir le reçu
                                                <ArrowRight />
                                            </Link>
                                        </Button>
                                    </Td>
                                </tr>
                            ))}
                        </DataTable>
                    )}
                </section>
            </div>
        </>
    );
}

ClientHome.layout = {
    breadcrumbs: [{ title: 'Mon espace', href: ClientAreaController.home() }],
};
