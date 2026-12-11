import { Head, Link, router } from '@inertiajs/react';
import {
    CalendarDays,
    CheckCircle2,
    Mail,
    ShieldCheck,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { RolePicker, roleLabel } from '@/components/users/role-picker';
import { useInitials } from '@/hooks/use-initials';
import { formatDateTime } from '@/lib/format';
import { dashboard } from '@/routes';
import type { UserRole } from '@/types';

type Props = {
    applicant: {
        name: string;
        email: string;
        registered_at: string | null;
        approved_at: string | null;
    };
    approveUrl: string;
    declineUrl: string;
};

/**
 * Page ouverte depuis l'e-mail envoyé à l'administrateur :
 * il accorde ou refuse l'accès en un clic.
 */
export default function AccessReview({
    applicant,
    approveUrl,
    declineUrl,
}: Props) {
    const getInitials = useInitials();
    const [processing, setProcessing] = useState<'approve' | 'decline' | null>(
        null,
    );
    const [role, setRole] = useState<UserRole>('customer');

    function send(action: 'approve' | 'decline') {
        router.post(
            action === 'approve' ? approveUrl : declineUrl,
            action === 'approve' ? { role } : {},
            {
                onStart: () => setProcessing(action),
                onFinish: () => setProcessing(null),
            },
        );
    }

    return (
        <>
            <Head title="Demande d'accès" />

            <div className="space-y-6">
                <div className="flex items-center gap-4 rounded-2xl border bg-card p-4 shadow-xs">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-base font-semibold text-brand-700 ring-1 ring-brand-600/15 dark:bg-brand-500/15 dark:text-brand-300">
                        {getInitials(applicant.name)}
                    </span>
                    <div className="min-w-0 space-y-1">
                        <p className="truncate font-semibold">
                            {applicant.name}
                        </p>
                        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Mail className="size-3.5 shrink-0" />
                            <span className="truncate">{applicant.email}</span>
                        </p>
                        {applicant.registered_at && (
                            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <CalendarDays className="size-3.5 shrink-0" />
                                Inscrit le{' '}
                                {formatDateTime(applicant.registered_at)}
                            </p>
                        )}
                    </div>
                </div>

                {applicant.approved_at ? (
                    <div className="space-y-4">
                        <p className="flex items-start gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
                            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                            Cette personne a déjà accès depuis le{' '}
                            {formatDateTime(applicant.approved_at)}.
                        </p>
                        <Button className="w-full" asChild>
                            <Link href={dashboard()}>Ouvrir DLF-Service</Link>
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <div className="space-y-1.5">
                            <p className="text-sm font-medium">
                                Cette personne est :
                            </p>
                            <RolePicker value={role} onChange={setRole} />
                        </div>
                        <Button
                            className="h-11 w-full"
                            disabled={processing !== null}
                            onClick={() => send('approve')}
                        >
                            {processing === 'approve' ? (
                                <Spinner />
                            ) : (
                                <ShieldCheck />
                            )}
                            Accepter comme {roleLabel(role).toLowerCase()}
                        </Button>
                        <Button
                            variant="outline"
                            className="h-11 w-full text-destructive hover:text-destructive"
                            disabled={processing !== null}
                            onClick={() => send('decline')}
                        >
                            {processing === 'decline' ? (
                                <Spinner />
                            ) : (
                                <XCircle />
                            )}
                            Refuser la demande
                        </Button>
                        <p className="text-center text-xs text-muted-foreground">
                            Refuser supprime ce compte. La personne pourra
                            refaire une demande plus tard.
                        </p>
                    </div>
                )}
            </div>
        </>
    );
}

AccessReview.layout = {
    title: "Demande d'accès",
    description:
        'Cette personne a créé un compte et attend ton accord. Choisis ce qu’elle pourra voir : un client ne voit que son espace, un vendeur que la caisse.',
};
