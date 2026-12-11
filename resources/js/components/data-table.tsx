import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Un tableau aux styles communs à toutes les listes de l'application.
 */
export function DataTable({
    head,
    children,
    className,
}: {
    head: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'overflow-x-auto rounded-2xl border bg-card shadow-xs',
                className,
            )}
        >
            <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-xs tracking-wide text-muted-foreground uppercase">
                    <tr className="border-b">{head}</tr>
                </thead>
                <tbody className="divide-y">{children}</tbody>
            </table>
        </div>
    );
}

export function Th({
    children,
    className,
    align = 'left',
}: {
    children?: ReactNode;
    className?: string;
    align?: 'left' | 'right' | 'center';
}) {
    return (
        <th
            className={cn(
                'px-4 py-3 font-medium whitespace-nowrap',
                align === 'right' && 'text-right',
                align === 'center' && 'text-center',
                className,
            )}
        >
            {children}
        </th>
    );
}

export function Td({
    children,
    className,
    align = 'left',
}: {
    children?: ReactNode;
    className?: string;
    align?: 'left' | 'right' | 'center';
}) {
    return (
        <td
            className={cn(
                'px-4 py-3',
                align === 'right' && 'text-right tabular-nums',
                align === 'center' && 'text-center',
                className,
            )}
        >
            {children}
        </td>
    );
}
