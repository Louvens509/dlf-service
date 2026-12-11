import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BarChart3,
    BellRing,
    Boxes,
    Check,
    CircleCheck,
    Container,
    History,
    LayoutGrid,
    LogIn,
    MailCheck,
    MapPin,
    Phone,
    Receipt,
    ShieldCheck,
    ShoppingBag,
    Smartphone,
    Store,
    Truck,
    UserPlus,
    Users,
    Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import AppLogoMark, { AppWordmark, LOGO } from '@/components/app-logo-mark';
import { LogoutButton } from '@/components/logout-button';
import { MobileNumbers, useMobileNumbers } from '@/components/mobile-payment';
import { Button } from '@/components/ui/button';
import { formatPhone } from '@/lib/format';
import { cn } from '@/lib/utils';
import { dashboard, login } from '@/routes';
/* @chisel-registration */
import { register } from '@/routes';
/* @end-chisel-registration */

const NAV = [
    { href: '#espaces', label: 'Espaces' },
    { href: '#paiement', label: 'Paiement' },
    { href: '#fonctionnalites', label: 'Fonctionnalités' },
    { href: '#etapes', label: 'Comment ça marche' },
];

const HIGHLIGHTS: { icon: LucideIcon; label: string }[] = [
    { icon: Receipt, label: 'Reçus imprimables' },
    { icon: Boxes, label: 'Stock en temps réel' },
    { icon: Smartphone, label: 'MonCash & NatCash' },
    { icon: ShieldCheck, label: 'Comptes validés' },
];

const SPACES = [
    {
        icon: ShoppingBag,
        eyebrow: 'Pour les clients',
        title: 'Ton espace client',
        text: 'Consulte les prix, retrouve tes achats et paie ce que tu dois sans te déplacer.',
        points: [
            'Le catalogue et les prix, en gourdes',
            'Tous tes reçus, à imprimer quand tu veux',
            'Ce qu’il te reste à payer, toujours à jour',
            'Les numéros MonCash et NatCash de la boutique',
        ],
        cta: 'Créer mon compte client',
        featured: true,
    },
    {
        icon: Store,
        eyebrow: 'Pour l’équipe',
        title: 'L’espace de la boutique',
        text: 'Les vendeurs encaissent à la caisse ; l’administrateur garde la main sur tout le reste.',
        points: [
            'Une caisse rapide, avec ou sans crédit',
            'Le stock qui baisse tout seul à chaque vente',
            'Le carnet des clients et de leurs crédits',
            'Rapports et bénéfices : administrateur seulement',
        ],
        cta: 'Se connecter',
        featured: false,
    },
];

const FEATURES: { icon: LucideIcon; title: string; text: string }[] = [
    {
        icon: Boxes,
        title: 'Stock & alertes',
        text: 'Chaque format a son seuil d’alerte : tu sais quoi racheter avant la rupture.',
    },
    {
        icon: Users,
        title: 'Clients & crédits',
        text: 'L’historique de chaque client et ce qu’il doit encore, en un coup d’œil.',
    },
    {
        icon: Truck,
        title: 'Fournisseurs & achats',
        text: 'Chaque livraison met à jour le stock et le prix d’achat automatiquement.',
    },
    {
        icon: BarChart3,
        title: 'Rapports & bénéfices',
        text: 'Chiffre d’affaires, bénéfice net, meilleures ventes, par période.',
    },
    {
        icon: History,
        title: 'Historique complet',
        text: 'Chaque entrée et sortie de stock est tracée : qui, quand, combien.',
    },
];

const PAYMENT_STEPS = [
    {
        title: 'Envoie le montant',
        text: 'Au numéro MonCash ou NatCash de la boutique, depuis ton téléphone.',
    },
    {
        title: 'Garde le n° de transaction',
        text: 'Tu le reçois par SMS : c’est ta preuve de paiement.',
    },
    {
        title: 'Reçois ton reçu',
        text: 'Le vendeur l’enregistre : la référence apparaît sur ton reçu.',
    },
];

const STEPS: { icon: LucideIcon; title: string; text: string }[] = [
    {
        icon: UserPlus,
        title: 'Crée ton compte',
        text: 'Ton nom, ton e-mail et un mot de passe : une minute suffit.',
    },
    {
        icon: MailCheck,
        title: 'L’administrateur valide',
        text: 'Il reçoit ta demande par e-mail et choisit ton accès : client ou vendeur.',
    },
    {
        icon: CircleCheck,
        title: 'Accède à ton espace',
        text: 'Tu reçois un e-mail de confirmation et tu te connectes. C’est prêt.',
    },
];

/**
 * La page d'accueil publique : la présentation de la boutique, les deux espaces
 * (client et équipe), le paiement mobile et les fonctionnalités.
 */
export default function Welcome() {
    const { auth, shop } = usePage().props;
    const signedIn = Boolean(auth.user);
    const isCustomer = auth.access === 'customer';
    const primaryHref = signedIn ? dashboard() : register();
    const primaryLabel = signedIn
        ? isCustomer
            ? 'Ouvrir mon espace'
            : 'Ouvrir le tableau de bord'
        : 'Créer mon compte';

    return (
        <>
            <Head title="Bienvenue" />

            <div className="relative min-h-screen overflow-x-hidden bg-background text-foreground">
                {/* ── Fond : grille fine et halo cuivré ── */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[56rem] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_72%)] opacity-60 dark:opacity-20"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, rgb(161 161 170 / 0.22) 1px, transparent 1px), linear-gradient(to bottom, rgb(161 161 170 / 0.22) 1px, transparent 1px)',
                        backgroundSize: '56px 56px',
                    }}
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[-14rem] left-1/2 h-[34rem] w-[64rem] -translate-x-1/2 rounded-full bg-brand-500/15 blur-[120px] dark:bg-brand-500/10"
                />

                {/* ── Barre du haut (reste visible en défilant) ── */}
                <header className="sticky top-0 z-40 border-b border-zinc-900/5 bg-background/75 backdrop-blur-xl dark:border-white/5">
                    <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
                        <Link href="/" className="flex items-center gap-3">
                            <AppLogoMark className="size-9" />
                            <span className="leading-tight">
                                <AppWordmark className="block text-lg" />
                                <span className="block text-[10px] font-semibold tracking-[0.28em] text-muted-foreground uppercase">
                                    Boutique
                                </span>
                            </span>
                        </Link>

                        <nav
                            aria-label="Sections"
                            className="hidden items-center gap-1 rounded-full border bg-card/70 p-1 shadow-xs xl:flex"
                        >
                            {NAV.map((item) => (
                                <a
                                    key={item.href}
                                    href={item.href}
                                    className="rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                                >
                                    {item.label}
                                </a>
                            ))}
                        </nav>

                        <div className="flex items-center gap-2">
                            {signedIn ? (
                                <>
                                    <Button asChild>
                                        <Link href={dashboard()}>
                                            {isCustomer ? (
                                                <ShoppingBag />
                                            ) : (
                                                <LayoutGrid />
                                            )}
                                            <span className="hidden sm:inline">
                                                {isCustomer
                                                    ? 'Mon espace'
                                                    : 'Tableau de bord'}
                                            </span>
                                        </Link>
                                    </Button>
                                    <LogoutButton compact />
                                </>
                            ) : (
                                <>
                                    <Button variant="ghost" asChild>
                                        <Link href={login()}>
                                            <LogIn />
                                            Se connecter
                                        </Link>
                                    </Button>
                                    {/* @chisel-registration */}
                                    <Button
                                        asChild
                                        className="hidden sm:inline-flex"
                                    >
                                        <Link href={register()}>
                                            Créer un compte
                                        </Link>
                                    </Button>
                                    {/* @end-chisel-registration */}
                                </>
                            )}
                        </div>
                    </div>
                </header>

                <main className="relative z-10">
                    {/* ── Accroche ── */}
                    <section className="mx-auto grid max-w-6xl items-center gap-14 px-6 pt-14 pb-20 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
                        <div className="space-y-8">
                            <a
                                href="#espaces"
                                className="group inline-flex items-center gap-2 rounded-full border bg-card/80 py-1 pr-3 pl-1 text-xs font-medium shadow-xs backdrop-blur transition hover:border-brand-500/40"
                            >
                                <span className="rounded-full bg-brand-gradient px-2 py-0.5 text-[11px] font-semibold text-white">
                                    Nouveau
                                </span>
                                <span className="text-muted-foreground">
                                    L’espace client est ouvert
                                </span>
                                <ArrowRight className="size-3.5 text-muted-foreground transition group-hover:translate-x-0.5" />
                            </a>

                            <h1 className="text-[2.6rem] leading-[1.05] font-bold tracking-[-0.035em] text-balance sm:text-6xl">
                                Parfums, liquides et service,{' '}
                                <span className="text-brand-gradient">
                                    en toute simplicité.
                                </span>
                            </h1>

                            <p className="max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground">
                                Les clients consultent les prix, retrouvent
                                leurs reçus et paient par MonCash ou NatCash.
                                L’équipe encaisse et suit le stock en temps
                                réel. Tout en gourdes.
                            </p>

                            <div className="flex flex-wrap items-center gap-3">
                                <Button
                                    size="lg"
                                    asChild
                                    className="h-12 px-6 text-base shadow-lg shadow-brand-600/25"
                                >
                                    <Link href={primaryHref}>
                                        {primaryLabel}
                                        <ArrowRight />
                                    </Link>
                                </Button>
                                <Button
                                    size="lg"
                                    variant="outline"
                                    asChild
                                    className="h-12 bg-card/80 px-6 text-base"
                                >
                                    {signedIn ? (
                                        <a href="#paiement">
                                            <Smartphone />
                                            Payer par mobile
                                        </a>
                                    ) : (
                                        <Link href={login()}>
                                            <LogIn />
                                            J’ai déjà un compte
                                        </Link>
                                    )}
                                </Button>
                            </div>

                            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                                <span className="inline-flex items-center gap-2">
                                    <ShieldCheck className="size-4 text-emerald-600" />
                                    Chaque compte est validé par
                                    l’administrateur
                                </span>
                                <span className="inline-flex items-center gap-2">
                                    <Container className="size-4 text-brand-600" />
                                    Déployé avec Docker
                                </span>
                            </div>
                        </div>

                        <HeroVisual />
                    </section>

                    {/* ── Points forts ── */}
                    <section className="mx-auto max-w-6xl px-6 pb-20">
                        <ul className="grid grid-cols-2 divide-zinc-900/5 rounded-2xl border bg-card/80 shadow-xs backdrop-blur sm:grid-cols-4 sm:divide-x dark:divide-white/5">
                            {HIGHLIGHTS.map(({ icon: Icon, label }) => (
                                <li
                                    key={label}
                                    className="flex items-center justify-center gap-2.5 px-4 py-5 text-sm font-medium"
                                >
                                    <Icon className="size-4 text-brand-600 dark:text-brand-400" />
                                    {label}
                                </li>
                            ))}
                        </ul>
                    </section>

                    {/* ── Les deux espaces ── */}
                    <Section
                        id="espaces"
                        eyebrow="Une application, deux espaces"
                        title="Chacun voit ce qui le concerne"
                        text="Un client ne voit que son espace. Un vendeur ne voit que la caisse et ses ventes. Les chiffres de la boutique restent réservés à l’administrateur."
                    >
                        <div className="grid gap-5 lg:grid-cols-2">
                            {SPACES.map((space) => (
                                <article
                                    key={space.title}
                                    className={cn(
                                        'relative flex flex-col overflow-hidden rounded-3xl border bg-card p-7 shadow-xs sm:p-8',
                                        space.featured &&
                                            'border-brand-500/30 shadow-lg shadow-brand-600/10',
                                    )}
                                >
                                    {space.featured && (
                                        <div
                                            aria-hidden="true"
                                            className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-brand-500/15 blur-3xl"
                                        />
                                    )}
                                    <div className="relative flex items-center gap-3">
                                        <span
                                            className={cn(
                                                'inline-flex size-11 items-center justify-center rounded-xl shadow-sm',
                                                space.featured
                                                    ? 'bg-brand-gradient text-white'
                                                    : 'bg-zinc-100 text-zinc-700 ring-1 ring-zinc-900/10 ring-inset dark:bg-zinc-800 dark:text-zinc-200',
                                            )}
                                        >
                                            <space.icon className="size-5" />
                                        </span>
                                        <div>
                                            <p className="text-xs font-semibold tracking-wide text-brand-700 uppercase dark:text-brand-300">
                                                {space.eyebrow}
                                            </p>
                                            <h3 className="text-xl font-semibold tracking-tight">
                                                {space.title}
                                            </h3>
                                        </div>
                                    </div>
                                    <p className="relative mt-4 text-muted-foreground">
                                        {space.text}
                                    </p>
                                    <ul className="relative mt-6 space-y-3">
                                        {space.points.map((point) => (
                                            <li
                                                key={point}
                                                className="flex items-start gap-3 text-sm"
                                            >
                                                <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15 dark:bg-emerald-500/15 dark:text-emerald-300">
                                                    <Check className="size-3" />
                                                </span>
                                                {point}
                                            </li>
                                        ))}
                                    </ul>
                                    {!signedIn && (
                                        <Button
                                            asChild
                                            size="lg"
                                            variant={
                                                space.featured
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                            className="relative mt-8 self-start"
                                        >
                                            <Link
                                                href={
                                                    space.featured
                                                        ? register()
                                                        : login()
                                                }
                                            >
                                                {space.cta}
                                                <ArrowRight />
                                            </Link>
                                        </Button>
                                    )}
                                </article>
                            ))}
                        </div>
                    </Section>

                    {/* ── Paiement mobile ── */}
                    <section
                        id="paiement"
                        className="mx-auto max-w-6xl scroll-mt-24 px-6 pb-24"
                    >
                        <div className="relative grid gap-10 overflow-hidden rounded-[2rem] border bg-card p-7 shadow-sm sm:p-10 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:p-12">
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -bottom-32 -left-24 size-80 rounded-full bg-brand-500/10 blur-3xl"
                            />
                            <div className="relative space-y-6">
                                <SectionHeading
                                    eyebrow="Paiement mobile"
                                    title="Paie directement par MonCash ou NatCash"
                                    align="left"
                                />
                                <ol className="relative space-y-5 border-l border-dashed border-zinc-300 pl-7 dark:border-zinc-700">
                                    {PAYMENT_STEPS.map((step, index) => (
                                        <li
                                            key={step.title}
                                            className="relative"
                                        >
                                            <span className="absolute top-0 -left-[2.4rem] inline-flex size-7 items-center justify-center rounded-full bg-brand-gradient text-xs font-semibold text-white shadow-sm ring-4 ring-card">
                                                {index + 1}
                                            </span>
                                            <p className="font-semibold">
                                                {step.title}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                {step.text}
                                            </p>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                            <div className="relative space-y-3">
                                <MobileNumbers className="sm:grid-cols-1" />
                                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <ShieldCheck className="size-3.5 text-emerald-600" />
                                    Les numéros officiels de la boutique
                                    DLF-Service. Vérifie-les avant d’envoyer.
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* ── Fonctionnalités (grille « bento ») ── */}
                    <Section
                        id="fonctionnalites"
                        eyebrow="Fonctionnalités"
                        title="Tout ce qu’il faut pour faire tourner la boutique"
                        text="Une vente met à jour le stock, un achat aussi, et le tableau de bord suit en temps réel."
                    >
                        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                            <article className="relative overflow-hidden rounded-3xl border bg-card p-7 shadow-xs md:col-span-2 lg:row-span-2">
                                <FeatureTitle
                                    icon={Receipt}
                                    title="Caisse, ventes & reçus"
                                    text="Choisis les articles, encaisse en espèces, MonCash, NatCash ou à crédit, et imprime le reçu. Le stock baisse tout seul."
                                />
                                <div className="mt-7">
                                    <AppPreview />
                                </div>
                            </article>
                            {FEATURES.map((feature) => (
                                <article
                                    key={feature.title}
                                    className="group rounded-3xl border bg-card p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-brand-500/30 hover:shadow-md"
                                >
                                    <FeatureTitle {...feature} />
                                </article>
                            ))}
                        </div>
                    </Section>

                    {/* ── Comment ça marche ── */}
                    <Section
                        id="etapes"
                        eyebrow="Comment ça marche"
                        title="Trois étapes, et c’est prêt"
                    >
                        <ol className="grid gap-5 md:grid-cols-3">
                            {STEPS.map(({ icon: Icon, title, text }, index) => (
                                <li
                                    key={title}
                                    className="relative rounded-3xl border bg-card p-6 shadow-xs"
                                >
                                    <span className="absolute top-6 right-6 text-5xl font-bold tracking-tighter text-zinc-900/[0.06] tabular-nums dark:text-white/[0.06]">
                                        0{index + 1}
                                    </span>
                                    <span className="inline-flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-600/15 ring-inset dark:bg-brand-500/15 dark:text-brand-300">
                                        <Icon className="size-5" />
                                    </span>
                                    <h3 className="mt-5 font-semibold">
                                        {title}
                                    </h3>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {text}
                                    </p>
                                </li>
                            ))}
                        </ol>
                    </Section>

                    {/* ── Appel à l'action ── */}
                    <section className="mx-auto max-w-6xl px-6 pb-20">
                        <div className="relative overflow-hidden rounded-[2rem] bg-brand-gradient px-8 py-14 text-white shadow-xl shadow-brand-600/25 sm:px-14">
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_left,black,transparent_70%)] opacity-25"
                                style={{
                                    backgroundImage:
                                        'linear-gradient(to right, rgb(255 255 255 / 0.35) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.35) 1px, transparent 1px)',
                                    backgroundSize: '40px 40px',
                                }}
                            />
                            <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
                                <div className="max-w-xl space-y-2">
                                    <h2 className="text-3xl font-bold tracking-tight text-balance">
                                        {signedIn
                                            ? 'Content de te revoir !'
                                            : 'Rejoins la boutique DLF-Service'}
                                    </h2>
                                    <p className="text-white/85">
                                        {signedIn
                                            ? 'Ton espace t’attend, avec toutes tes informations à jour.'
                                            : 'Crée ton compte en une minute. L’administrateur le valide et tu reçois un e-mail de confirmation.'}
                                    </p>
                                </div>
                                <Button
                                    size="lg"
                                    variant="secondary"
                                    className="h-12 bg-white px-6 text-base text-brand-700 shadow-lg hover:bg-brand-50"
                                    asChild
                                >
                                    <Link href={primaryHref}>
                                        {primaryLabel}
                                        <ArrowRight />
                                    </Link>
                                </Button>
                            </div>
                        </div>
                    </section>
                </main>

                {/* ── Pied de page ── */}
                <footer className="relative z-10 border-t bg-card/60">
                    <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
                        <div className="space-y-4">
                            <Link href="/" className="flex items-center gap-3">
                                <AppLogoMark className="size-10" />
                                <AppWordmark className="text-lg" />
                            </Link>
                            <p className="max-w-xs text-sm text-muted-foreground">
                                {shop.slogan ||
                                    'Boutique · Référence · Ventes & Service'}
                            </p>
                        </div>

                        <FooterColumn title="La boutique">
                            {shop.address && (
                                <FooterLine icon={MapPin}>
                                    {shop.address}
                                </FooterLine>
                            )}
                            {shop.phone && (
                                <FooterLine icon={Phone}>
                                    <a
                                        href={`tel:${shop.phone}`}
                                        className="hover:text-foreground"
                                    >
                                        {formatPhone(shop.phone)}
                                    </a>
                                </FooterLine>
                            )}
                            <FooterMobileNumbers />
                        </FooterColumn>

                        <FooterColumn title="Accès">
                            {NAV.map((item) => (
                                <a
                                    key={item.href}
                                    href={item.href}
                                    className="block hover:text-foreground"
                                >
                                    {item.label}
                                </a>
                            ))}
                            <Link
                                href={signedIn ? dashboard() : login()}
                                className="block hover:text-foreground"
                            >
                                {signedIn ? 'Mon espace' : 'Se connecter'}
                            </Link>
                        </FooterColumn>
                    </div>
                    <div className="border-t">
                        <p className="mx-auto max-w-6xl px-6 py-5 text-xs text-muted-foreground">
                            © {new Date().getFullYear()} DLF-Service · Boutique.
                            Tous droits réservés.
                        </p>
                    </div>
                </footer>
            </div>
        </>
    );
}

/**
 * Le vrai logo, tel quel, dans un cadre, avec deux petites cartes « vivantes ».
 */
function HeroVisual() {
    return (
        <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
            <div
                aria-hidden="true"
                className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-brand-500/20 via-zinc-300/30 to-transparent blur-2xl dark:from-brand-500/15 dark:via-zinc-700/20"
            />
            <figure className="relative rounded-[1.75rem] border bg-card/70 p-2 shadow-2xl ring-1 shadow-black/15 ring-black/5 backdrop-blur dark:ring-white/10">
                <img
                    src={LOGO.full}
                    alt="Logo DLF-Service — Boutique · Référence, ventes & service"
                    width={1408}
                    height={768}
                    className="w-full rounded-[1.35rem] select-none"
                    draggable={false}
                />
            </figure>

            {/* Paiement reçu */}
            <div
                aria-hidden="true"
                className="absolute -bottom-6 -left-3 flex items-center gap-3 rounded-2xl border bg-card/95 px-4 py-3 shadow-xl backdrop-blur motion-safe:animate-float sm:-left-8"
            >
                <span className="inline-flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-600/15 dark:bg-emerald-500/15">
                    <Wallet className="size-4" />
                </span>
                <span>
                    <span className="block text-[11px] text-muted-foreground">
                        Paiement MonCash reçu
                    </span>
                    <span className="block text-sm font-semibold tabular-nums">
                        + 1 500 HTG
                    </span>
                </span>
            </div>

            {/* Alerte de stock */}
            <div
                aria-hidden="true"
                className="absolute -top-5 -right-2 hidden items-center gap-3 rounded-2xl border bg-card/95 px-4 py-3 shadow-xl backdrop-blur motion-safe:animate-float-slow sm:flex lg:-right-6"
            >
                <span className="inline-flex size-9 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-sm">
                    <BellRing className="size-4" />
                </span>
                <span>
                    <span className="block text-[11px] text-muted-foreground">
                        Reçu n° V-0042
                    </span>
                    <span className="flex items-center gap-1 text-sm font-semibold">
                        <CircleCheck className="size-3.5 text-emerald-600" />
                        Payée
                    </span>
                </span>
            </div>
        </div>
    );
}

function Section({
    id,
    eyebrow,
    title,
    text,
    children,
}: {
    id: string;
    eyebrow: string;
    title: string;
    text?: string;
    children: ReactNode;
}) {
    return (
        <section id={id} className="mx-auto max-w-6xl scroll-mt-24 px-6 pb-24">
            <SectionHeading eyebrow={eyebrow} title={title} text={text} />
            <div className="mt-12">{children}</div>
        </section>
    );
}

function SectionHeading({
    eyebrow,
    title,
    text,
    align = 'center',
}: {
    eyebrow: string;
    title: string;
    text?: string;
    align?: 'center' | 'left';
}) {
    return (
        <div
            className={cn(
                'max-w-2xl space-y-3',
                align === 'center' && 'mx-auto text-center',
            )}
        >
            <p className="text-sm font-semibold text-brand-700 dark:text-brand-300">
                {eyebrow}
            </p>
            <h2 className="text-3xl font-bold tracking-[-0.025em] text-balance sm:text-4xl">
                {title}
            </h2>
            {text && (
                <p className="text-pretty text-muted-foreground">{text}</p>
            )}
        </div>
    );
}

function FeatureTitle({
    icon: Icon,
    title,
    text,
}: {
    icon: LucideIcon;
    title: string;
    text: string;
}) {
    return (
        <>
            <span className="inline-flex size-11 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-sm ring-1 ring-white/10 ring-inset">
                <Icon className="size-5" />
            </span>
            <h3 className="mt-5 font-semibold">{title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
        </>
    );
}

function FooterColumn({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <div className="space-y-3 text-sm text-muted-foreground">
            <p className="font-semibold text-foreground">{title}</p>
            {children}
        </div>
    );
}

function FooterLine({
    icon: Icon,
    children,
}: {
    icon: LucideIcon;
    children: ReactNode;
}) {
    return (
        <p className="flex items-start gap-2">
            <Icon className="mt-0.5 size-4 shrink-0" />
            <span>{children}</span>
        </p>
    );
}

function FooterMobileNumbers() {
    const numbers = useMobileNumbers();

    return (
        <>
            {numbers.moncash && (
                <FooterLine icon={Smartphone}>
                    MonCash : {formatPhone(numbers.moncash)}
                </FooterLine>
            )}
            {numbers.natcash && (
                <FooterLine icon={Smartphone}>
                    NatCash : {formatPhone(numbers.natcash)}
                </FooterLine>
            )}
        </>
    );
}

/**
 * Un aperçu stylisé de la caisse et du tableau de bord (dessiné en HTML, pas une image).
 */
function AppPreview() {
    const bars = [38, 52, 44, 70, 58, 82, 64, 90, 74, 96, 80, 88];

    return (
        <div className="relative" aria-hidden="true">
            <div className="rounded-2xl border bg-background/60 p-4 shadow-inner">
                <div className="mb-4 grid grid-cols-3 gap-3">
                    {[
                        ['Ventes du jour', '18 450 HTG'],
                        ['Encaissé', '15 900 HTG'],
                        ['Stock bas', '4 formats'],
                    ].map(([label, value]) => (
                        <div
                            key={label}
                            className="rounded-xl border bg-card p-3 shadow-xs"
                        >
                            <p className="text-[11px] text-muted-foreground">
                                {label}
                            </p>
                            <p className="text-sm font-semibold tabular-nums">
                                {value}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-[1.3fr_1fr]">
                    <div className="rounded-xl border bg-card p-4 shadow-xs">
                        <p className="mb-3 text-xs font-medium text-muted-foreground">
                            Ventes des 12 derniers jours
                        </p>
                        <div className="flex h-28 items-end gap-1.5">
                            {bars.map((height, index) => (
                                <span
                                    key={index}
                                    className="flex-1 rounded-t-[4px] bg-gradient-to-t from-brand-700 to-brand-400"
                                    style={{ height: `${height}%` }}
                                />
                            ))}
                        </div>
                    </div>
                    <div className="space-y-2 rounded-xl border bg-card p-3 shadow-xs">
                        <p className="text-xs font-medium text-muted-foreground">
                            Dernières ventes
                        </p>
                        {[
                            ['Vanille ambrée', '1 500 HTG'],
                            ['Javel · Gallon', '500 HTG'],
                            ['Savon liquide', '750 HTG'],
                        ].map(([name, price]) => (
                            <div
                                key={name}
                                className="flex items-center justify-between rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs"
                            >
                                <span className="truncate font-medium">
                                    {name}
                                </span>
                                <span className="shrink-0 font-semibold tabular-nums">
                                    {price}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
