import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Ce qu'on affiche quand une liste est vide : une icône, une phrase, une action.
 */
export function EmptyState({
    icon: Icon,
    title,
    description,
    action,
    className,
}: {
    icon: LucideIcon;
    title: string;
    description?: ReactNode;
    action?: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center',
                className,
            )}
        >
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-600 ring-1 ring-zinc-900/5 ring-inset dark:bg-zinc-500/15 dark:text-zinc-300 dark:ring-white/10">
                <Icon className="size-6" />
            </span>
            <div className="space-y-1">
                <p className="font-medium">{title}</p>
                {description && (
                    <p className="mx-auto max-w-sm text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {action}
        </div>
    );
}
