import { router } from '@inertiajs/react';
import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { Option } from '@/types';

type FilterValues = Record<string, string | null | undefined>;

/**
 * Change un ou plusieurs filtres dans l'adresse (?periode=7d&q=vanille)
 * et recharge la liste, sans perdre la position dans la page.
 */
export function applyFilters(current: FilterValues, changes: FilterValues) {
    const query = Object.fromEntries(
        Object.entries({ ...current, ...changes }).filter(
            ([, value]) =>
                value !== null && value !== undefined && value !== '',
        ),
    );

    router.get(window.location.pathname, query, {
        preserveState: true,
        preserveScroll: true,
        replace: true,
    });
}

/** Une barre qui regroupe les filtres au-dessus d'une liste. */
export function FilterBar({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'flex flex-col gap-2 rounded-2xl border bg-card p-2 shadow-xs sm:flex-row sm:flex-wrap sm:items-center',
                className,
            )}
        >
            {children}
        </div>
    );
}

/**
 * Champ de recherche : la liste se met à jour 350 ms après la dernière frappe.
 */
export function SearchInput({
    value,
    onSearch,
    placeholder = 'Rechercher…',
    className,
}: {
    value: string;
    onSearch: (value: string) => void;
    placeholder?: string;
    className?: string;
}) {
    const [text, setText] = useState(value);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(
        () => () => {
            if (timer.current) {
                clearTimeout(timer.current);
            }
        },
        [],
    );

    const change = (next: string) => {
        setText(next);

        if (timer.current) {
            clearTimeout(timer.current);
        }

        timer.current = setTimeout(() => onSearch(next.trim()), 350);
    };

    return (
        <div className={cn('relative min-w-0 flex-1', className)}>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
                type="search"
                value={text}
                onChange={(event) => change(event.target.value)}
                placeholder={placeholder}
                aria-label={placeholder}
                className="h-9 border-0 bg-muted/60 pl-9 shadow-none focus-visible:bg-background"
            />
            {text && (
                <button
                    type="button"
                    onClick={() => change('')}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                    aria-label="Effacer la recherche"
                >
                    <X className="size-3.5" />
                </button>
            )}
        </div>
    );
}

/**
 * Menu déroulant de filtre. "all" représente "pas de filtre".
 */
export function FilterSelect({
    value,
    options,
    onChange,
    allLabel,
    label,
    className,
}: {
    value: string | null;
    options: Option[];
    onChange: (value: string | null) => void;
    allLabel?: string;
    label: string;
    className?: string;
}) {
    return (
        <Select
            value={value ?? 'all'}
            onValueChange={(next) => onChange(next === 'all' ? null : next)}
        >
            <SelectTrigger
                aria-label={label}
                className={cn('h-9 w-full sm:w-auto sm:min-w-44', className)}
            >
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {allLabel && <SelectItem value="all">{allLabel}</SelectItem>}
                {options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}

/** Pastilles cliquables (ex. : Toutes / Payées / À crédit). */
export function FilterPills({
    value,
    options,
    onChange,
    label,
}: {
    value: string | null;
    options: { value: string | null; label: string }[];
    onChange: (value: string | null) => void;
    label: string;
}) {
    return (
        <div
            role="group"
            aria-label={label}
            className="flex gap-1 rounded-lg bg-muted/60 p-1"
        >
            {options.map((option) => (
                <button
                    key={option.value ?? 'all'}
                    type="button"
                    onClick={() => onChange(option.value)}
                    aria-pressed={value === option.value}
                    className={cn(
                        'rounded-md px-3 py-1 text-sm font-medium transition',
                        value === option.value
                            ? 'bg-background text-foreground shadow-sm'
                            : 'text-muted-foreground hover:text-foreground',
                    )}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}
