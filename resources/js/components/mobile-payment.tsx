import { usePage } from '@inertiajs/react';
import { Check, Copy, Smartphone } from 'lucide-react';
import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useClipboard } from '@/hooks/use-clipboard';
import { formatHTG, formatPhone } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { PaymentMethod } from '@/types';

type MobileMethod = Extract<PaymentMethod, 'moncash' | 'natcash'>;

const LABELS: Record<MobileMethod, string> = {
    moncash: 'MonCash',
    natcash: 'NatCash',
};

export function isMobileMethod(method: PaymentMethod): method is MobileMethod {
    return method === 'moncash' || method === 'natcash';
}

/** Les numéros MonCash / NatCash de la boutique (réglages → Boutique). */
export function useMobileNumbers(): Record<MobileMethod, string | null> {
    const { shop } = usePage().props;

    return {
        moncash: shop.moncash_number?.trim() || null,
        natcash: shop.natcash_number?.trim() || null,
    };
}

/** Le bouton "copier" à côté d'un numéro. */
function CopyNumber({ value }: { value: string }) {
    const [copied, copy] = useClipboard();
    const done = copied === value;

    return (
        <button
            type="button"
            onClick={() => copy(value.replace(/\s+/g, ''))}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition hover:bg-background hover:text-foreground"
            aria-label={done ? 'Numéro copié' : 'Copier le numéro'}
        >
            {done ? (
                <Check className="size-3.5 text-emerald-600" />
            ) : (
                <Copy className="size-3.5" />
            )}
            {done ? 'Copié' : 'Copier'}
        </button>
    );
}

/**
 * À la caisse, pour un paiement MonCash / NatCash : le numéro où le client
 * envoie l'argent, le montant exact, et le n° de transaction à noter.
 */
export function MobilePaymentPanel({
    method,
    amount,
    reference,
    onReferenceChange,
    error,
}: {
    method: MobileMethod;
    amount: number;
    reference: string;
    onReferenceChange: (value: string) => void;
    error?: string;
}) {
    const number = useMobileNumbers()[method];
    const label = LABELS[method];

    return (
        <div className="space-y-3 rounded-xl border bg-muted/40 p-4">
            {number ? (
                <div className="flex items-start gap-3">
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-gradient text-white shadow-sm">
                        <Smartphone className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-xs text-muted-foreground">
                            Le client envoie{' '}
                            <strong className="font-semibold text-foreground">
                                {formatHTG(amount)}
                            </strong>{' '}
                            par {label} au :
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2">
                            <span className="font-mono text-xl font-bold tracking-wider tabular-nums">
                                {formatPhone(number)}
                            </span>
                            <CopyNumber value={number} />
                        </div>
                    </div>
                </div>
            ) : (
                <p className="text-sm text-amber-800 dark:text-amber-300">
                    Aucun numéro {label} n'est enregistré : ajoute-le dans
                    Paramètres → Boutique.
                </p>
            )}

            <div className="grid gap-1.5">
                <Label htmlFor="payment_reference" className="text-xs">
                    N° de transaction {label}{' '}
                    <span className="font-normal text-muted-foreground">
                        (facultatif, conseillé)
                    </span>
                </Label>
                <Input
                    id="payment_reference"
                    value={reference}
                    onChange={(event) => onReferenceChange(event.target.value)}
                    maxLength={100}
                    autoComplete="off"
                    placeholder="Ex. 1234567890"
                    className="bg-background"
                />
                <InputError message={error} />
            </div>
        </div>
    );
}

/**
 * Les numéros de paiement mobile de la boutique, en liste
 * (pied du reçu, page d'accueil, encaissement d'un crédit).
 */
export function MobileNumbers({
    className,
    compact = false,
}: {
    className?: string;
    compact?: boolean;
}) {
    const numbers = useMobileNumbers();
    const entries = (Object.keys(LABELS) as MobileMethod[]).filter(
        (method) => numbers[method],
    );

    if (entries.length === 0) {
        return null;
    }

    if (compact) {
        return (
            <p className={cn('tabular-nums', className)}>
                {entries
                    .map(
                        (method) =>
                            `${LABELS[method]} : ${formatPhone(numbers[method])}`,
                    )
                    .join('  ·  ')}
            </p>
        );
    }

    return (
        <ul className={cn('grid gap-2 sm:grid-cols-2', className)}>
            {entries.map((method) => (
                <li
                    key={method}
                    className="flex items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3"
                >
                    <span className="flex items-center gap-3">
                        <span className="inline-flex size-9 items-center justify-center rounded-lg bg-brand-gradient text-white shadow-sm">
                            <Smartphone className="size-4" />
                        </span>
                        <span>
                            <span className="block text-xs text-muted-foreground">
                                {LABELS[method]}
                            </span>
                            <span className="font-mono text-lg font-bold tracking-wider tabular-nums">
                                {formatPhone(numbers[method])}
                            </span>
                        </span>
                    </span>
                    <CopyNumber value={numbers[method] ?? ''} />
                </li>
            ))}
        </ul>
    );
}
