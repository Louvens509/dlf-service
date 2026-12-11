<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * E-mail de test envoyé depuis la page « Utilisateurs » pour vérifier
 * que les demandes d'accès arriveront bien.
 */
class MailSetupTest extends Notification
{
    use Queueable;

    /**
     * @param  string|null  $mailer  Le mailer à essayer (ex. "smtp"), sans passer par le secours.
     */
    public function __construct(public readonly ?string $mailer = null) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $name = (string) config('app.name');

        $message = (new MailMessage)
            ->subject("Test d'envoi — {$name}")
            ->greeting('Les e-mails fonctionnent !')
            ->line("Si tu lis ce message, {$name} sait t'écrire : tu recevras ici chaque nouvelle demande d'accès, avec un bouton pour l'accepter ou la refuser.")
            ->action('Ouvrir la page Utilisateurs', route('users.index'))
            ->line('Tu n’as rien d’autre à faire.');

        return $this->mailer ? $message->mailer($this->mailer) : $message;
    }
}
