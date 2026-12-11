import { Head, Link } from '@inertiajs/react';
import { CheckCircle2, UserX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';

type Props = { status: 'approved' | 'declined' };

/**
 * Confirmation après avoir accordé ou refusé un accès depuis l'e-mail.
 */
export default function AccessDone({ status }: Props) {
    const approved = status === 'approved';

    return (
        <>
            <Head title={approved ? 'Accès accordé' : 'Demande refusée'} />

            <div className="space-y-6 text-center lg:text-left">
                <span
                    className={
                        approved
                            ? 'inline-flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-600/15 dark:bg-emerald-500/10 dark:text-emerald-300'
                            : 'inline-flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground ring-1 ring-border'
                    }
                >
                    {approved ? (
                        <CheckCircle2 className="size-7" />
                    ) : (
                        <UserX className="size-7" />
                    )}
                </span>

                <p className="text-sm text-muted-foreground">
                    {approved
                        ? 'La personne a été prévenue par e-mail et peut maintenant se connecter.'
                        : "Le compte a été supprimé : il n'a accès à rien."}
                </p>

                <Button className="w-full" asChild>
                    <Link href={dashboard()}>Ouvrir DLF-Service</Link>
                </Button>
            </div>
        </>
    );
}

AccessDone.layout = (props: Props) => ({
    title: props.status === 'approved' ? 'Accès accordé' : 'Demande refusée',
    description:
        props.status === 'approved'
            ? "C'est fait, merci !"
            : 'Aucun accès ne sera donné à cette personne.',
});
