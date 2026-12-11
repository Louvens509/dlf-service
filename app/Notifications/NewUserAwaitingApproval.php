<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\URL;

/**
 * E-mail envoyé à l'administrateur quand quelqu'un crée un compte :
 * le bouton ouvre une page où il accorde ou refuse l'accès.
 */
class NewUserAwaitingApproval extends Notification
{
    use Queueable;

    public function __construct(public readonly User $applicant) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $days = (int) config('access.review_link_days', 7);

        // Lien signé : il ne fonctionne que tel quel et expire après quelques jours.
        $reviewUrl = URL::temporarySignedRoute(
            'access.review',
            now()->addDays($days),
            ['user' => $this->applicant->id],
        );

        $name = (string) config('app.name');

        return (new MailMessage)
            ->subject("Nouvelle demande d'accès à {$name}")
            // « Répondre » écrit directement à la personne qui s'est inscrite.
            ->replyTo($this->applicant->email, $this->applicant->name)
            ->greeting('Nouvelle demande d\'accès')
            ->line("Une personne vient de créer un compte sur {$name} et attend ton accord pour l'utiliser.")
            ->line("**Nom :** {$this->applicant->name}")
            ->line("**E-mail :** {$this->applicant->email}")
            ->line('**Date :** '.now()->translatedFormat('l j F Y à H:i'))
            ->action('Examiner la demande', $reviewUrl)
            ->line("Ce lien est valable {$days} jours. Tu peux aussi gérer tous les accès depuis la page « Utilisateurs » de l'application.")
            ->line("Si tu ne connais pas cette personne, refuse simplement la demande : elle n'aura accès à rien.");
    }
}
