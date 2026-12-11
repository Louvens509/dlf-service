import { Form } from '@inertiajs/react';
import {
    CheckCircle2,
    ExternalLink,
    MailCheck,
    MailWarning,
    Send,
} from 'lucide-react';
import MailTestController from '@/actions/App/Http/Controllers/MailTestController';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type MailStatus = {
    mode: 'log' | 'smtp' | 'other';
    ready: boolean;
    host: string | null;
    username: string | null;
    from: string;
    missing: string[];
    fallbackToLog: boolean;
    recipient: string | null;
};

const GMAIL_STEPS = [
    {
        text: 'Active la « Validation en deux étapes » sur ton compte Google.',
        link: 'https://myaccount.google.com/signinoptions/two-step-verification',
    },
    {
        text: 'Crée un « mot de passe d’application » (nom : DLF-Service). Google affiche 16 lettres.',
        link: 'https://myaccount.google.com/apppasswords',
    },
    {
        text: 'Ouvre le fichier .env de l’application et colle ces 16 lettres, sans espaces, après MAIL_PASSWORD=',
    },
    {
        text: 'Reviens ici et clique sur « Envoyer un e-mail de test ».',
    },
];

/**
 * Sur la page « Utilisateurs » : est-ce que les demandes d'accès arrivent
 * vraiment par e-mail ? Sinon, comment brancher Gmail.
 */
export function MailStatusPanel({ mail }: { mail: MailStatus }) {
    const ready = mail.ready;

    return (
        <section
            aria-labelledby="mail-status-title"
            className={cn(
                'overflow-hidden rounded-2xl border bg-card shadow-xs',
                ready
                    ? 'border-emerald-200 dark:border-emerald-500/25'
                    : 'border-amber-200 dark:border-amber-500/30',
            )}
        >
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex gap-3">
                    <span
                        className={cn(
                            'inline-flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset',
                            ready
                                ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300'
                                : 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300',
                        )}
                    >
                        {ready ? (
                            <MailCheck className="size-5" />
                        ) : (
                            <MailWarning className="size-5" />
                        )}
                    </span>
                    <div className="space-y-1">
                        <h2 id="mail-status-title" className="font-semibold">
                            {ready
                                ? 'Les demandes d’accès arrivent par e-mail'
                                : 'Les e-mails ne partent pas encore'}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            {ready ? (
                                <>
                                    Chaque inscription t’envoie un e-mail à{' '}
                                    <strong className="font-medium text-foreground">
                                        {mail.recipient}
                                    </strong>
                                    {mail.host ? ` (via ${mail.host})` : ''}{' '}
                                    avec un bouton pour accepter ou refuser.
                                </>
                            ) : mail.mode === 'log' ? (
                                <>
                                    Ils sont seulement écrits dans{' '}
                                    <code className="rounded bg-muted px-1 py-0.5 text-xs">
                                        storage/logs/laravel.log
                                    </code>
                                    . Les demandes restent visibles ci-dessous.
                                </>
                            ) : (
                                <>
                                    Gmail est presque prêt : il manque{' '}
                                    <strong className="font-medium text-foreground">
                                        {mail.missing.join(', ')}
                                    </strong>{' '}
                                    dans le fichier .env.
                                    {mail.fallbackToLog &&
                                        ' En attendant, les e-mails sont écrits dans storage/logs/laravel.log.'}
                                </>
                            )}
                        </p>
                    </div>
                </div>

                <Form
                    {...MailTestController.form()}
                    options={{ preserveScroll: true }}
                    className="shrink-0"
                >
                    {({ processing }) => (
                        <Button
                            variant={ready ? 'outline' : 'default'}
                            disabled={processing}
                        >
                            <Send />
                            {processing
                                ? 'Envoi en cours…'
                                : 'Envoyer un e-mail de test'}
                        </Button>
                    )}
                </Form>
            </div>

            {!ready && (
                <ol className="grid gap-3 border-t bg-muted/30 p-5 text-sm sm:grid-cols-2">
                    {GMAIL_STEPS.map((step, index) => (
                        <li key={step.text} className="flex gap-3">
                            <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-xs font-semibold text-white">
                                {index + 1}
                            </span>
                            <span className="pt-0.5 text-muted-foreground">
                                {step.text}
                                {step.link && (
                                    <>
                                        {' '}
                                        <a
                                            href={step.link}
                                            target="_blank"
                                            rel="noreferrer noopener"
                                            className="inline-flex items-center gap-0.5 font-medium text-brand-700 hover:underline dark:text-brand-300"
                                        >
                                            Ouvrir
                                            <ExternalLink className="size-3" />
                                        </a>
                                    </>
                                )}
                            </span>
                        </li>
                    ))}
                </ol>
            )}

            {ready && (
                <p className="flex items-center gap-2 border-t bg-muted/30 px-5 py-3 text-xs text-muted-foreground">
                    <CheckCircle2 className="size-3.5 text-emerald-600" />
                    Le lien de l’e-mail s’ouvre sur cet ordinateur (adresse de
                    l’application). Tu peux aussi tout gérer depuis cette page.
                </p>
            )}
        </section>
    );
}
