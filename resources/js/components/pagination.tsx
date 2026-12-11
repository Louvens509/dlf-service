import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Paginated } from '@/types';

/**
 * Les boutons "Précédent / 1 2 3 / Suivant" sous une liste paginée.
 */
export function Pagination({
    page,
    noun = 'résultats',
    className,
}: {
    page: Paginated<unknown>;
    noun?: string;
    className?: string;
}) {
    if (page.total === 0) {
        return null;
    }

    // Laravel renvoie aussi "« Précédent" et "Suivant »" : on garde seulement les numéros.
    const numbers = page.links.slice(1, -1);

    return (
        <nav
            aria-label="Pagination"
            className={cn(
                'flex flex-wrap items-center justify-between gap-3 text-sm',
                className,
            )}
        >
            <p className="text-muted-foreground">
                {formatNumber(page.from ?? 0)}–{formatNumber(page.to ?? 0)} sur{' '}
                {formatNumber(page.total)} {noun}
            </p>

            {page.last_page > 1 && (
                <div className="flex items-center gap-1">
                    <PageButton
                        url={page.prev_page_url}
                        label="Page précédente"
                    >
                        <ChevronLeft />
                    </PageButton>
                    {numbers.map((link, index) =>
                        link.url === null ? (
                            <span
                                key={`gap-${index}`}
                                className="px-2 text-muted-foreground"
                            >
                                …
                            </span>
                        ) : (
                            <Button
                                key={link.label}
                                variant={link.active ? 'default' : 'ghost'}
                                size="sm"
                                className="hidden min-w-8 tabular-nums sm:inline-flex"
                                asChild
                            >
                                <Link
                                    href={link.url}
                                    preserveScroll
                                    preserveState
                                    aria-current={
                                        link.active ? 'page' : undefined
                                    }
                                >
                                    {link.label}
                                </Link>
                            </Button>
                        ),
                    )}
                    <span className="px-2 text-muted-foreground tabular-nums sm:hidden">
                        {page.current_page} / {page.last_page}
                    </span>
                    <PageButton url={page.next_page_url} label="Page suivante">
                        <ChevronRight />
                    </PageButton>
                </div>
            )}
        </nav>
    );
}

function PageButton({
    url,
    label,
    children,
}: {
    url: string | null;
    label: string;
    children: React.ReactNode;
}) {
    if (!url) {
        return (
            <Button variant="outline" size="icon" className="size-8" disabled>
                {children}
                <span className="sr-only">{label}</span>
            </Button>
        );
    }

    return (
        <Button variant="outline" size="icon" className="size-8" asChild>
            <Link href={url} preserveScroll preserveState>
                {children}
                <span className="sr-only">{label}</span>
            </Link>
        </Button>
    );
}
