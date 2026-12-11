<?php

namespace App\Listeners;

use App\Models\User;
use App\Notifications\NewUserAwaitingApproval;
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;

/**
 * Quand quelqu'un crée un compte, l'administrateur reçoit un e-mail pour
 * lui accorder (ou non) l'accès.
 */
class NotifyAdminOfRegistration
{
    public function handle(Registered $event): void
    {
        $user = $event->user;

        if (! $user instanceof User || $user->isApproved()) {
            return;
        }

        foreach ($this->recipients($user) as $email) {
            // Si l'envoi échoue (serveur e-mail mal configuré), l'inscription
            // continue : la demande reste visible sur la page « Utilisateurs ».
            rescue(fn () => Notification::route('mail', $email)->notify(new NewUserAwaitingApproval($user)));
        }
    }

    /**
     * L'adresse ADMIN_EMAIL du fichier .env. Si elle n'est pas renseignée,
     * l'e-mail part à chaque administrateur de l'application.
     *
     * @return list<string>
     */
    private function recipients(User $applicant): array
    {
        $adminEmail = config('access.admin_email');

        if (is_string($adminEmail) && $adminEmail !== '') {
            return [Str::lower($adminEmail)];
        }

        $emails = User::query()
            ->where('is_admin', true)
            ->whereKeyNot($applicant->id)
            ->pluck('email')
            ->map(fn ($email) => Str::lower((string) $email))
            ->unique()
            ->all();

        return array_values($emails);
    }
}
