import type { LucideIcon } from 'lucide-react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { ReactNode } from 'react';
import { TONES } from '@/components/page-header';
import type { Tone } from '@/components/page-header';
import { cn } from '@/lib/utils';

/**
 * Une carte "chiffre clé" : libellé, grande valeur, évolution et précision.
 */
export function StatCard({
    label,
    value,
    hint,
    icon: Icon,
    tone = 'brand',
    change,
    changeLabel,
    invertChange = false,
    className,
}: {
    label: string;
    value: ReactNode;
    hint?: ReactNode;
    icon: LucideIcon;
    tone?: Tone;
    /** Évolution en % (null = pas de comparaison possible). */
    change?: number | null;
    changeLabel?: string;
    /** Pour une dépense, une hausse est une mauvaise nouvelle. */
    invertChange?: boolean;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'group relative overflow-hidden rounded-2xl border bg-card p-5 shadow-xs transition hover:border-foreground/15 hover:shadow-sm',
                className,
            )}
        >
            <div className="relative flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-muted-foreground">
                    {label}
                </p>
                <span
                    className={cn(
                        'inline-flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset',
                        TONES[tone],
                    )}
                >
                    <Icon className="size-4" />
                </span>
            </div>

            <p className="relative mt-2 text-2xl font-semibold tracking-tight tabular-nums">
                {value}
            </p>

            <div className="relative mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                {change !== undefined && (
                    <ChangeBadge value={change} invert={invertChange} />
                )}
                {changeLabel && change !== undefined && (
                    <span>{changeLabel}</span>
                )}
                {hint && <span>{hint}</span>}
            </div>
        </div>
    );
}

export function ChangeBadge({
    value,
    invert = false,
}: {
    value: number | null;
    invert?: boolean;
}) {
    if (value === null) {
        return (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 font-medium">
                <Minus className="size-3" />
                nouveau
            </span>
        );
    }

    const good = invert ? value <= 0 : value >= 0;
    const Icon = value >= 0 ? ArrowUpRight : ArrowDownRight;

    return (
        <span
            className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold tabular-nums',
                good
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
            )}
        >
            <Icon className="size-3" />
            {value > 0 ? '+' : ''}
            {value} %
        </span>
    );
}
