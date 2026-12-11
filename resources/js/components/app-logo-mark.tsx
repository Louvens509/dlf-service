import { cn } from '@/lib/utils';

/**
 * Les fichiers du logo DLF-Service (dans public/images), sans retouche :
 *  - dlf-logo.jpg         : l'emblème en acier sur béton (original) ;
 *  - dlf-logo-complet.jpg : l'emblème + « DLF-Service · Boutique » (original) ;
 *  - dlf-emblem.jpg       : le même emblème, simplement recadré en carré pour les petites tailles.
 */
export const LOGO = {
    emblem: '/images/dlf-emblem.jpg',
    original: '/images/dlf-logo.jpg',
    full: '/images/dlf-logo-complet.jpg',
};

/**
 * Le logo en petit format (barre latérale, reçus, formulaires) : l'emblème
 * en acier, dans un carré aux coins arrondis, comme une plaque métallique.
 */
export default function AppLogoMark({ className }: { className?: string }) {
    return (
        <img
            src={LOGO.emblem}
            alt="DLF-Service"
            width={512}
            height={512}
            draggable={false}
            className={cn(
                'size-9 shrink-0 rounded-[22%] object-cover shadow-sm ring-1 ring-black/10 select-none dark:ring-white/10',
                className,
            )}
        />
    );
}

/**
 * Le nom écrit "DLF-Service", en graphite avec un reflet d'acier.
 */
export function AppWordmark({
    className,
    inverted = false,
}: {
    className?: string;
    /** Sur un fond sombre (barre latérale, bandeaux) : reflet argenté. */
    inverted?: boolean;
}) {
    return (
        <span
            className={cn(
                'font-extrabold tracking-tight',
                inverted
                    ? 'text-silver-gradient'
                    : 'text-steel-gradient dark:text-silver-gradient',
                className,
            )}
        >
            DLF-Service
        </span>
    );
}
