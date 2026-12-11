<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Notifications\MailSetupTest;
use App\Support\MailStatus;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;
use Throwable;

/**
 * « Envoyer un e-mail de test » (page Utilisateurs) : vérifie que les
 * demandes d'accès arriveront bien dans la boîte de l'administrateur.
 */
class MailTestController extends Controller
{
    public function __invoke(Request $request): RedirectResponse
    {
        /** @var User $admin */
        $admin = $request->user();
        $adminEmail = config('access.admin_email');
        $to = is_string($adminEmail) && $adminEmail !== '' ? $adminEmail : $admin->email;
        $status = MailStatus::describe();

        try {
            // On essaie le vrai serveur (Gmail) directement, sans le secours "journal" :
            // sinon un échec passerait inaperçu.
            Notification::route('mail', $to)->notifyNow(new MailSetupTest(MailStatus::sendingMailer()));
        } catch (Throwable $error) {
            Inertia::flash('toast', ['type' => 'error', 'message' => MailStatus::explain($error)]);

            return back();
        }

        Inertia::flash('toast', [
            'type' => $status['mode'] === 'log' ? 'warning' : 'success',
            'message' => $status['mode'] === 'log'
                ? "Mode journal : l'e-mail de test a été écrit dans storage/logs/laravel.log, rien n'est parti. Configure Gmail dans le fichier .env."
                : "E-mail de test envoyé à {$to}. Regarde ta boîte de réception (et le dossier Spam).",
        ]);

        return back();
    }
}
