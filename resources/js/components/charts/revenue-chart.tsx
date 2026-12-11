import { useState } from 'react';
import { formatHTG, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { SeriesPoint } from '@/types';

/**
 * Graphique en barres empilées : la hauteur totale = chiffre d'affaires,
 * la partie foncée = bénéfice, la partie claire = coût d'achat des articles.
 * Dessiné en HTML/CSS (aucune bibliothèque) ; survoler une barre affiche le détail.
 */
export function RevenueChart({
    data,
    className,
}: {
    data: SeriesPoint[];
    className?: string;
}) {
    const [active, setActive] = useState<number | null>(null);

    const max = niceMax(Math.max(0, ...data.map((point) => point.revenue)));
    const ticks = [max, (max * 2) / 3, max / 3, 0];
    // Une étiquette de date toutes les N barres pour ne pas surcharger l'axe.
    const every = Math.max(1, Math.ceil(data.length / 7));
    const total = data.reduce((sum, point) => sum + point.revenue, 0);

    return (
        <div className={cn('space-y-3', className)}>
            <div
                className="relative flex h-60 gap-2"
                role="img"
                aria-label={`Chiffre d'affaires sur ${data.length} périodes : ${formatHTG(total)} au total.`}
            >
                {/* Axe vertical */}
                <div className="flex w-14 shrink-0 flex-col justify-between pb-6 text-right text-[11px] text-muted-foreground tabular-nums">
                    {ticks.map((tick) => (
                        <span
                            key={tick}
                            className="-translate-y-1/2 leading-none first:translate-y-0 last:translate-y-0"
                        >
                            {formatAxis(tick)}
                        </span>
                    ))}
                </div>

                <div className="relative min-w-0 flex-1">
                    {/* Lignes de repère */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
                        {ticks.map((tick, index) => (
                            <div
                                key={tick}
                                className={cn(
                                    'border-t',
                                    index === ticks.length - 1
                                        ? 'border-border'
                                        : 'border-dashed border-border/60',
                                )}
                            />
                        ))}
                    </div>

                    {/* Barres */}
                    <div
                        className="absolute inset-x-0 top-0 bottom-6 flex items-stretch gap-[3px]"
                        onMouseLeave={() => setActive(null)}
                    >
                        {data.map((point, index) => {
                            const height =
                                max > 0 ? (point.revenue / max) * 100 : 0;
                            const profit = Math.max(
                                0,
                                Math.min(point.profit, point.revenue),
                            );
                            const profitShare =
                                point.revenue > 0
                                    ? (profit / point.revenue) * 100
                                    : 0;

                            return (
                                <div
                                    key={point.date}
                                    className="group relative flex h-full flex-1 cursor-default flex-col justify-end rounded-md transition-colors hover:bg-muted/60"
                                    onMouseEnter={() => setActive(index)}
                                    onFocus={() => setActive(index)}
                                    onBlur={() => setActive(null)}
                                    tabIndex={0}
                                    aria-label={`${point.label} : ${formatHTG(point.revenue)}, bénéfice ${formatHTG(point.profit)}`}
                                >
                                    {point.revenue > 0 && (
                                        <div
                                            className="mx-auto flex w-full max-w-7 flex-col justify-end gap-[2px]"
                                            style={{ height: `${height}%` }}
                                        >
                                            {profitShare < 100 && (
                                                <div
                                                    className={cn(
                                                        'w-full rounded-t-[4px] bg-zinc-300 transition-colors dark:bg-zinc-600',
                                                        active === index &&
                                                            'bg-zinc-400 dark:bg-zinc-500',
                                                    )}
                                                    style={{
                                                        flexGrow:
                                                            100 - profitShare,
                                                        flexBasis: 0,
                                                        minHeight: 2,
                                                    }}
                                                />
                                            )}
                                            {profitShare > 0 && (
                                                <div
                                                    className={cn(
                                                        'w-full bg-gradient-to-t from-brand-700 to-brand-500 transition-opacity dark:from-brand-600 dark:to-brand-400',
                                                        profitShare >= 100 &&
                                                            'rounded-t-[4px]',
                                                        active !== null &&
                                                            active !== index &&
                                                            'opacity-70',
                                                    )}
                                                    style={{
                                                        flexGrow: profitShare,
                                                        flexBasis: 0,
                                                        minHeight: 2,
                                                    }}
                                                />
                                            )}
                                        </div>
                                    )}

                                    {active === index && (
                                        <ChartTooltip
                                            point={point}
                                            bottom={height}
                                            align={
                                                index < 3
                                                    ? 'left'
                                                    : index > data.length - 4
                                                      ? 'right'
                                                      : 'center'
                                            }
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Axe horizontal */}
                    <div className="absolute inset-x-0 bottom-0 flex h-5 gap-[3px] text-[11px] text-muted-foreground">
                        {data.map((point, index) => (
                            <span key={point.date} className="relative flex-1">
                                {(index % every === 0 ||
                                    index === data.length - 1) && (
                                    <span className="absolute top-0 left-1/2 -translate-x-1/2 whitespace-nowrap">
                                        {point.label}
                                    </span>
                                )}
                            </span>
                        ))}
                    </div>
                </div>
            </div>

            {/* Légende */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pl-16 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-[3px] bg-gradient-to-t from-brand-700 to-brand-500 dark:from-brand-600 dark:to-brand-400" />
                    Bénéfice
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-[3px] bg-zinc-300 dark:bg-zinc-600" />
                    Coût d'achat des articles
                </span>
                <span>Hauteur totale = chiffre d'affaires</span>
            </div>

            {/* Version texte pour les lecteurs d'écran */}
            <table className="sr-only">
                <caption>Ventes par période</caption>
                <thead>
                    <tr>
                        <th>Période</th>
                        <th>Chiffre d'affaires</th>
                        <th>Bénéfice</th>
                        <th>Ventes</th>
                    </tr>
                </thead>
                <tbody>
                    {data.map((point) => (
                        <tr key={point.date}>
                            <td>{point.label}</td>
                            <td>{formatHTG(point.revenue)}</td>
                            <td>{formatHTG(point.profit)}</td>
                            <td>{point.count}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function ChartTooltip({
    point,
    bottom,
    align,
}: {
    point: SeriesPoint;
    bottom: number;
    align: 'left' | 'center' | 'right';
}) {
    return (
        <div
            className={cn(
                'pointer-events-none absolute z-10 w-44 rounded-xl border bg-popover p-3 text-xs text-popover-foreground shadow-lg',
                align === 'center' && 'left-1/2 -translate-x-1/2',
                align === 'left' && 'left-0',
                align === 'right' && 'right-0',
            )}
            style={{ bottom: `calc(${Math.min(bottom, 70)}% + 10px)` }}
        >
            <p className="mb-1.5 font-semibold">{point.label}</p>
            <dl className="space-y-1">
                <TooltipRow
                    label="Chiffre d'affaires"
                    value={formatHTG(point.revenue)}
                />
                <TooltipRow
                    label="Bénéfice"
                    value={formatHTG(point.profit)}
                    swatch="bg-gradient-to-t from-brand-700 to-brand-500 dark:from-brand-600 dark:to-brand-400"
                />
                <TooltipRow
                    label="Coût d'achat"
                    value={formatHTG(point.revenue - point.profit)}
                    swatch="bg-zinc-300 dark:bg-zinc-600"
                />
                <TooltipRow label="Ventes" value={formatNumber(point.count)} />
            </dl>
        </div>
    );
}

function TooltipRow({
    label,
    value,
    swatch,
}: {
    label: string;
    value: string;
    swatch?: string;
}) {
    return (
        <div className="flex items-center justify-between gap-3">
            <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                {swatch && (
                    <span className={cn('size-2 rounded-[2px]', swatch)} />
                )}
                {label}
            </dt>
            <dd className="font-medium tabular-nums">{value}</dd>
        </div>
    );
}

/** Arrondit le haut de l'axe à une valeur "ronde" (1 500, 30 000...). */
function niceMax(value: number): number {
    if (value <= 0) {
        return 1000;
    }

    const magnitude = 10 ** Math.floor(Math.log10(value));
    const steps = [1, 1.5, 2, 3, 5, 7.5, 10];
    const step = steps.find((s) => s * magnitude >= value) ?? 10;

    return step * magnitude;
}

function formatAxis(value: number): string {
    if (value >= 1_000_000) {
        return `${(value / 1_000_000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} M`;
    }

    if (value >= 1000) {
        return `${(value / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} k`;
    }

    return formatNumber(Math.round(value));
}
