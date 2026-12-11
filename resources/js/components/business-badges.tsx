import {
    ArrowDownLeft,
    ArrowUpRight,
    Banknote,
    CreditCard,
    Hourglass,
    Landmark,
    PackageCheck,
    PackagePlus,
    RotateCcw,
    ShoppingBag,
    SlidersHorizontal,
    Smartphone,
    Sparkles,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PaymentMethod, Sale, StockMovementType } from '@/types';

const PAYMENT: Record<
    PaymentMethod,
    { label: string; icon: LucideIcon; className: string }
> = {
    especes: {
        label: 'Espèces',
        icon: Banknote,
        className:
            'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 ring-inset dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/20',
    },
    moncash: {
        label: 'MonCash',
        icon: Smartphone,
        className:
            'bg-zinc-100 text-zinc-700 ring-1 ring-zinc-900/10 ring-inset dark:bg-zinc-500/15 dark:text-zinc-200 dark:ring-white/10',
    },
    natcash: {
        label: 'NatCash',
        icon: Smartphone,
        className:
            'bg-zinc-100 text-zinc-700 ring-1 ring-zinc-900/10 ring-inset dark:bg-zinc-500/15 dark:text-zinc-200 dark:ring-white/10',
    },
    carte: {
        label: 'Carte',
        icon: CreditCard,
        className:
            'bg-zinc-100 text-zinc-700 ring-1 ring-zinc-900/10 ring-inset dark:bg-zinc-500/15 dark:text-zinc-200 dark:ring-white/10',
    },
    virement: {
        label: 'Virement',
        icon: Landmark,
        className:
            'bg-zinc-100 text-zinc-700 ring-1 ring-zinc-900/10 ring-inset dark:bg-zinc-500/15 dark:text-zinc-200 dark:ring-white/10',
    },
    credit: {
        label: 'À crédit',
        icon: Hourglass,
        className:
            'bg-amber-50 text-amber-800 ring-1 ring-amber-600/20 ring-inset dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/20',
    },
};

const pill =
    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap [&_svg]:size-3';

export function PaymentBadge({ method }: { method: PaymentMethod }) {
    const { label, icon: Icon, className } = PAYMENT[method];

    return (
        <span className={cn(pill, className)}>
            <Icon />
            {label}
        </span>
    );
}

/** "Payée" ou "Reste 1 500 HTG". */
export function SaleStatusBadge({
    sale,
    formatAmount,
}: {
    sale: Pick<Sale, 'balance' | 'amount_paid'>;
    formatAmount: (amount: number) => string;
}) {
    if (sale.balance <= 0) {
        return (
            <span
                className={cn(
                    pill,
                    'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 ring-inset dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/20',
                )}
            >
                <PackageCheck />
                Payée
            </span>
        );
    }

    return (
        <span
            className={cn(
                pill,
                'bg-amber-50 text-amber-800 ring-1 ring-amber-600/20 ring-inset dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/20',
            )}
        >
            <Hourglass />
            Reste {formatAmount(sale.balance)}
        </span>
    );
}

const MOVEMENT: Record<
    StockMovementType,
    { label: string; icon: LucideIcon; className: string }
> = {
    initial: {
        label: 'Stock initial',
        icon: Sparkles,
        className:
            'bg-zinc-100 text-zinc-700 ring-1 ring-zinc-900/10 ring-inset dark:bg-zinc-500/15 dark:text-zinc-200 dark:ring-white/10',
    },
    entree: {
        label: 'Entrée',
        icon: ArrowDownLeft,
        className:
            'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 ring-inset dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/20',
    },
    sortie: {
        label: 'Sortie',
        icon: ArrowUpRight,
        className:
            'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20 ring-inset dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/20',
    },
    vente: {
        label: 'Vente',
        icon: ShoppingBag,
        className:
            'bg-zinc-100 text-zinc-700 ring-1 ring-zinc-900/10 ring-inset dark:bg-zinc-500/15 dark:text-zinc-200 dark:ring-white/10',
    },
    achat: {
        label: 'Approvisionnement',
        icon: PackagePlus,
        className:
            'bg-zinc-100 text-zinc-700 ring-1 ring-zinc-900/10 ring-inset dark:bg-zinc-500/15 dark:text-zinc-200 dark:ring-white/10',
    },
    annulation: {
        label: 'Annulation',
        icon: RotateCcw,
        className:
            'bg-zinc-100 text-zinc-700 ring-1 ring-zinc-900/10 ring-inset dark:bg-zinc-500/15 dark:text-zinc-200 dark:ring-white/10',
    },
    ajustement: {
        label: 'Ajustement',
        icon: SlidersHorizontal,
        className:
            'bg-amber-50 text-amber-800 ring-1 ring-amber-600/20 ring-inset dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/20',
    },
};

export function MovementBadge({ type }: { type: StockMovementType }) {
    const { label, icon: Icon, className } = MOVEMENT[type];

    return (
        <span className={cn(pill, className)}>
            <Icon />
            {label}
        </span>
    );
}
