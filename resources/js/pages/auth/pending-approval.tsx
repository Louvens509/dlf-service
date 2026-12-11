import { Head, Link, router } from '@inertiajs/react';
import { Check, Clock3, LogOut, RefreshCw, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { dashboard, logout } from '@/routes';

type Props = {
    email: string;
    registeredAt: string | null;
};

const STEPS = [
    { title: 'Compte créé', text: 'Ton inscription est enregistrée.' },
    {
        title: "Validation par l'administrateur",
        text: 'Il a reçu ta demande par e-mail.',
    },
    {
        title: 'Accès à DLF-Service',
        text: 'Tu recevras un e-mail dès que ce sera fait.',
    },
];

/**
 * Ce que voit une personne qui vient de s'inscrire : l'administrateur doit
 * d'abord lui donner accès.
 */
export default function PendingApproval({ email, registeredAt }: Props) {
    return (
        <>
            <Head title="Compte en attente" />

            <div className="space-y-6">
                <ol className="space-y-0">
                    {STEPS.map((step, index) => {
                        const done = index === 0;
                        const current = index === 1;

                        return (
                            <li
                                key={step.title}
                                className="relative flex gap-4 pb-6 last:pb-0"
                            >
                                {index < STEPS.length - 1 && (
                                    <span
                                        aria-hidden
                                        className={cn(
                                            'absolute top-9 left-[17px] h-[calc(100%-2.25rem)] w-px',
                                            done ? 'bg-brand-500' : 'bg-border',
                                        )}
                                    />
                                )}
                                <span
                                    className={cn(
                                        'relative flex size-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold',
                                        done &&
                                            'border-brand-600 bg-brand-600 text-white',
                                        current &&
                                            'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300',
                                        !done &&
                                            !current &&
                                            'bg-muted text-muted-foreground',
                                    )}
                                >
                                    {done ? (
                                        <Check className="size-4" />
                                    ) : current ? (
                                        <Clock3 className="size-4" />
                                    ) : (
                                        <ShieldCheck className="size-4" />
                                    )}
                                </span>
                                <div className="pt-1">
                                    <p
                                        className={cn(
                                            'text-sm font-medium',
                                            !done &&
                                                !current &&
                                                'text-muted-foreground',
                                        )}
                                    >
                                        {step.title}
                                        {current && (
                                            <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                                                En cours
                                            </span>
                                        )}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        {step.text}
                                    </p>
                                </div>
                            </li>
                        );
                    })}
                </ol>

                <div className="rounded-xl border bg-muted/40 p-4 text-sm">
                    <p className="text-muted-foreground">Compte</p>
                    <p className="font-medium break-all">{email}</p>
                    {registeredAt && (
                        <p className="mt-1 text-xs text-muted-foreground">
                            Inscrit le {formatDateTime(registeredAt)}
                        </p>
                    )}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                        className="flex-1"
                        onClick={() => router.visit(dashboard())}
                    >
                        <RefreshCw />
                        Vérifier à nouveau
                    </Button>
                    <Button variant="outline" className="flex-1" asChild>
                        <Link href={logout()} as="button">
                            <LogOut />
                            Se déconnecter
                        </Link>
                    </Button>
                </div>
            </div>
        </>
    );
}

PendingApproval.layout = {
    title: 'Compte en attente de validation',
    description:
        "Merci pour ton inscription ! Pour protéger la boutique, l'administrateur doit d'abord te donner accès.",
};
