<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Notifications\AccessGranted;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Le parcours d'un nouveau compte :
 *  1. la personne s'inscrit → elle voit « En attente de validation » ;
 *  2. l'administrateur reçoit un e-mail avec un lien signé ;
 *  3. ce lien ouvre une page où il accorde ou refuse l'accès.
 */
class AccessController extends Controller
{
    /**
     * La page qu'un compte en attente voit à la place de l'application.
     */
    public function pending(Request $request): Response|RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        if ($user->isApproved()) {
            return redirect()->route('dashboard');
        }

        return Inertia::render('auth/pending-approval', [
            'email' => $user->email,
            'registeredAt' => $user->created_at?->toIso8601String(),
        ]);
    }

    /**
     * La page ouverte depuis l'e-mail de l'administrateur (lien signé).
     */
    public function review(User $user): Response
    {
        $expires = now()->addDay();

        return Inertia::render('auth/access-review', [
            'applicant' => [
                'name' => $user->name,
                'email' => $user->email,
                'registered_at' => $user->created_at?->toIso8601String(),
                'approved_at' => $user->approved_at?->toIso8601String(),
            ],
            // Les boutons envoient vers des adresses signées elles aussi.
            'approveUrl' => URL::temporarySignedRoute('access.approve', $expires, ['user' => $user->id]),
            'declineUrl' => URL::temporarySignedRoute('access.decline', $expires, ['user' => $user->id]),
        ]);
    }

    public function approve(Request $request, User $user): RedirectResponse
    {
        $role = UserController::validatedRole($request);

        if (! $user->isApproved()) {
            $user->approve();
            $user->assignRole($role);
            // Si l'e-mail ne part pas, l'accès est quand même accordé.
            rescue(fn () => $user->notify(new AccessGranted));
        }

        return redirect()->route('access.done', ['statut' => 'accorde']);
    }

    public function decline(User $user): RedirectResponse
    {
        // On ne supprime jamais un compte qui a déjà accès depuis ce lien.
        if (! $user->isApproved()) {
            $user->delete();
        }

        return redirect()->route('access.done', ['statut' => 'refuse']);
    }

    public function done(Request $request): Response
    {
        return Inertia::render('auth/access-done', [
            'status' => $request->query('statut') === 'refuse' ? 'declined' : 'approved',
        ]);
    }
}
