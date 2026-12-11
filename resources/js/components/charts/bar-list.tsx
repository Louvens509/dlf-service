import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type BarListItem = {
    key: string;
    label: ReactNode;
    sublabel?: ReactNode;
    value: number;
    display: ReactNode;
};

/**
 * Une liste classée avec une barre de fond proportionnelle à la valeur
 * (meilleures ventes, moyens de paiement, catégories...).
 */
export function BarList({
    items,
    className,
    barClassName = 'bg-gradient-to-r from-brand-100 to-brand-50 dark:from-brand-500/25 dark:to-brand-500/5',
    rank = false,
}: {
    items: BarListItem[];
    className?: string;
    barClassName?: string;
    rank?: boolean;
}) {
    const max = Math.max(1, ...items.map((item) => item.value));

    return (
        <ul className={cn('space-y-1.5', className)}>
            {items.map((item, index) => (
                <li
                    key={item.key}
                    className="relative flex items-center justify-between gap-3 overflow-hidden rounded-lg px-3 py-2 text-sm"
                >
                    <span
                        className={cn(
                            'absolute inset-y-0 left-0 rounded-lg',
                            barClassName,
                        )}
                        style={{
                            width: `${Math.max(2, (item.value / max) * 100)}%`,
                        }}
                        aria-hidden="true"
                    />
                    <span className="relative flex min-w-0 items-center gap-2.5">
                        {rank && (
                            <span
                                className={cn(
                                    'inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold',
                                    index === 0
                                        ? 'bg-brand-gradient text-white'
                                        : 'bg-muted text-muted-foreground',
                                )}
                            >
                                {index + 1}
                            </span>
                        )}
                        <span className="min-w-0">
                            <span className="block truncate font-medium">
                                {item.label}
                            </span>
                            {item.sublabel && (
                                <span className="block truncate text-xs text-muted-foreground">
                                    {item.sublabel}
                                </span>
                            )}
                        </span>
                    </span>
                    <span className="relative shrink-0 font-medium tabular-nums">
                        {item.display}
                    </span>
                </li>
            ))}
        </ul>
    );
}
