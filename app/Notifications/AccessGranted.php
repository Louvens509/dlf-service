<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * E-mail envoyé à la personne quand l'administrateur lui a donné accès.
 */
class AccessGranted extends Notification
{
    use Queueable;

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
        $isCustomer = $notifiable instanceof User && $notifiable->isCustomer();

        return (new MailMessage)
            ->subject("Ton accès à {$name} est activé")
            ->greeting('Bienvenue !')
            ->line("L'administrateur vient de valider ton compte. Tu peux maintenant te connecter à {$name}.")
            ->line($isCustomer
                ? 'Dans ton espace client, tu retrouves le catalogue et les prix, tes achats et tes reçus, ce que tu dois encore, et les numéros MonCash / NatCash pour payer.'
                : 'Ton compte vendeur te donne accès à la caisse, à tes ventes et à la liste des clients.')
            ->action('Se connecter', route('login'))
            ->line('À très bientôt !');
    }
}
