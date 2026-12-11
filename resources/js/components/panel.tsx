import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Un bloc du tableau de bord ou d'une fiche : titre, description, action, contenu.
 */
export function Panel({
    title,
    description,
    action,
    children,
    className,
    contentClassName,
}: {
    title?: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
    contentClassName?: string;
}) {
    return (
        <section
            className={cn(
                'flex flex-col rounded-2xl border bg-card shadow-xs',
                className,
            )}
        >
            {(title || action) && (
                <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
                    <div className="min-w-0 space-y-0.5">
                        {title && (
                            <h2 className="font-semibold tracking-tight">
                                {title}
                            </h2>
                        )}
                        {description && (
                            <p className="text-sm text-muted-foreground">
                                {description}
                            </p>
                        )}
                    </div>
                    {action}
                </header>
            )}
            <div className={cn('flex-1 p-5', contentClassName)}>{children}</div>
        </section>
    );
}
