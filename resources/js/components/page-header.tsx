import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * L'en-tête de chaque page : une pastille d'icône, le titre, une phrase
 * d'explication et, à droite, les boutons d'action.
 */
export function PageHeader({
    title,
    description,
    icon: Icon,
    actions,
    tone = 'brand',
    className,
}: {
    title: string;
    description?: ReactNode;
    icon?: LucideIcon;
    actions?: ReactNode;
    tone?: Tone;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'flex flex-wrap items-start justify-between gap-4',
                className,
            )}
        >
            <div className="flex min-w-0 items-start gap-3.5">
                {Icon && (
                    <span
                        className={cn(
                            'mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset',
                            TONES[tone],
                        )}
                    >
                        <Icon className="size-5" />
                    </span>
                )}
                <div className="min-w-0 space-y-0.5">
                    <h1 className="text-xl font-semibold tracking-tight">
                        {title}
                    </h1>
                    {description && (
                        <p className="text-sm text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
            </div>
            {actions && (
                <div className="flex flex-wrap items-center gap-2">
                    {actions}
                </div>
            )}
        </div>
    );
}

export type Tone = 'brand' | 'sky' | 'emerald' | 'amber' | 'rose' | 'slate';

/** Pastilles teintées, sobres : fond très clair + icône de la même couleur. */
export const TONES: Record<Tone, string> = {
    // Cuivre (la couleur d'accent) : la pastille par défaut.
    brand: 'bg-brand-50 text-brand-700 ring-brand-600/20 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-400/20',
    // Gris acier.
    sky: 'bg-zinc-100 text-zinc-700 ring-zinc-900/10 dark:bg-zinc-500/15 dark:text-zinc-200 dark:ring-white/10',
    emerald:
        'bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/20',
    amber: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/20',
    rose: 'bg-rose-50 text-rose-700 ring-rose-600/15 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/20',
    slate: 'bg-slate-100 text-slate-700 ring-slate-600/15 dark:bg-slate-500/15 dark:text-slate-300 dark:ring-slate-400/20',
};
