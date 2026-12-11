import { Link } from '@inertiajs/react';
import { BarChart3, Boxes, Receipt } from 'lucide-react';
import AppLogoMark, { AppWordmark, LOGO } from '@/components/app-logo-mark';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

const FEATURES = [
    {
        icon: Receipt,
        title: 'Ventes et reçus en un clic',
        text: 'Encaisse, imprime le reçu, le stock se met à jour tout seul.',
    },
    {
        icon: Boxes,
        title: 'Stock sous contrôle',
        text: 'Alertes de stock bas, approvisionnements et historique complet.',
    },
    {
        icon: BarChart3,
        title: 'Des chiffres clairs',
        text: "Chiffre d'affaires, bénéfices et meilleurs produits en un coup d'œil.",
    },
];

/**
 * La mise en page des pages de connexion / inscription :
 * à gauche le logo DLF-Service (l'original, en acier sur béton), à droite le formulaire.
 */
export default function AuthSplitLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
            {/* ── Panneau de marque (grand écran) ── */}
            <aside className="relative hidden flex-col gap-10 overflow-hidden border-r bg-zinc-100 p-10 lg:flex dark:bg-zinc-900">
                {/* Touche cuivre discrète */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-brand-gradient" />
                <div className="pointer-events-none absolute -right-32 -bottom-32 size-96 rounded-full bg-brand-400/15 blur-3xl" />

                {/* Le logo complet, tel quel, encadré comme une photo */}
                <img
                    src={LOGO.full}
                    alt="DLF-Service — Boutique · Référence, ventes & service"
                    width={1408}
                    height={768}
                    className="relative w-full rounded-2xl shadow-xl ring-1 shadow-black/15 ring-black/10 select-none"
                    draggable={false}
                />

                <div className="relative flex flex-1 flex-col justify-between gap-8">
                    <ul className="space-y-5">
                        {FEATURES.map(({ icon: Icon, title: label, text }) => (
                            <li key={label} className="flex gap-4">
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-600/20 ring-inset dark:bg-brand-500/15 dark:text-brand-300">
                                    <Icon className="size-5" />
                                </span>
                                <span>
                                    <span className="block font-semibold text-foreground">
                                        {label}
                                    </span>
                                    <span className="text-sm text-muted-foreground">
                                        {text}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>

                    <p className="text-sm text-muted-foreground">
                        © {new Date().getFullYear()} DLF-Service · Boutique ·
                        Ventes & Service
                    </p>
                </div>
            </aside>

            {/* ── Formulaire ── */}
            <main className="flex items-center justify-center bg-background p-6 sm:p-10">
                <div className="w-full max-w-sm space-y-8">
                    <Link
                        href={home()}
                        className="flex items-center justify-center gap-3 lg:hidden"
                    >
                        <AppLogoMark className="size-12" />
                        <AppWordmark className="text-2xl" />
                    </Link>

                    <div className="space-y-2 text-center lg:text-left">
                        <h1 className="text-2xl font-bold tracking-tight">
                            {title}
                        </h1>
                        <p className="text-sm text-balance text-muted-foreground">
                            {description}
                        </p>
                    </div>

                    {children}
                </div>
            </main>
        </div>
    );
}
