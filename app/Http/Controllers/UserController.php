<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\User;
use App\Notifications\AccessGranted;
use App\Support\MailStatus;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Page « Utilisateurs » (administrateur seulement) : accorder, retirer
 * l'accès, nommer un administrateur, refuser une demande.
 */
class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $users = User::query()
            // Les demandes en attente d'abord, puis les plus récents.
            ->orderByRaw('approved_at is not null')
            ->latest()
            ->get(['id', 'name', 'email', 'is_admin', 'role', 'approved_at', 'created_at'])
            ->map(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'is_admin' => $user->is_admin,
                'role' => $user->role->value,
                'access' => $user->access(),
                'approved_at' => $user->approved_at?->toIso8601String(),
                'created_at' => $user->created_at?->toIso8601String(),
                'is_me' => $user->id === $request->user()?->id,
            ]);

        return Inertia::render('users/index', [
            'users' => $users,
            'summary' => [
                'total' => $users->count(),
                'pending' => $users->whereNull('approved_at')->count(),
                'admins' => $users->where('is_admin', true)->count(),
                'sellers' => $users->whereNotNull('approved_at')->where('access', 'seller')->count(),
                'customers' => $users->whereNotNull('approved_at')->where('access', 'customer')->count(),
            ],
            'adminEmailConfigured' => filled(config('access.admin_email')),
            // Où partent les demandes d'accès, et est-ce que l'envoi réel est prêt ?
            'mail' => [
                ...MailStatus::describe(),
                'recipient' => config('access.admin_email') ?: $request->user()?->email,
            ],
        ]);
    }

    /**
     * Accorder l'accès, en choisissant ce que la personne verra : Client (par défaut) ou Vendeur.
     */
    public function approve(Request $request, User $user): RedirectResponse
    {
        $role = self::validatedRole($request);

        if (! $user->isApproved()) {
            $user->approve();
            $user->assignRole($role);
            rescue(fn () => $user->notify(new AccessGranted));
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => "Accès accordé à {$user->name} ({$user->role->label()})."]);

        return back();
    }

    /**
     * Passer un compte de Client à Vendeur, ou l'inverse.
     */
    public function updateRole(Request $request, User $user): RedirectResponse
    {
        $this->ensureNotSelf($request, $user, 'Tu ne peux pas changer ton propre rôle.');

        $role = self::validatedRole($request);
        $user->assignRole($role);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$user->name} est maintenant : {$role->label()}."]);

        return back();
    }

    /**
     * Le rôle choisi par l'administrateur ; « Client » s'il n'a rien choisi.
     */
    public static function validatedRole(Request $request): UserRole
    {
        $validated = $request->validate([
            'role' => ['nullable', Rule::enum(UserRole::class)],
        ]);

        return UserRole::tryFrom((string) ($validated['role'] ?? '')) ?? UserRole::Customer;
    }

    public function revoke(Request $request, User $user): RedirectResponse
    {
        $this->ensureNotSelf($request, $user, 'Tu ne peux pas retirer ton propre accès.');

        $user->forceFill(['approved_at' => null, 'is_admin' => false])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => "Accès retiré à {$user->name}."]);

        return back();
    }

    public function toggleAdmin(Request $request, User $user): RedirectResponse
    {
        $this->ensureNotSelf($request, $user, 'Tu ne peux pas changer ton propre rôle.');

        if (! $user->isApproved()) {
            $user->approve();
        }

        $user->forceFill(['is_admin' => ! $user->is_admin])->save();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $user->is_admin
                ? "{$user->name} est maintenant administrateur."
                : "{$user->name} n'est plus administrateur.",
        ]);

        return back();
    }

    /**
     * Refuser une demande : seul un compte en attente peut être supprimé ici
     * (un compte actif a peut-être déjà fait des ventes : on lui retire l'accès à la place).
     */
    public function destroy(Request $request, User $user): RedirectResponse
    {
        $this->ensureNotSelf($request, $user, 'Tu ne peux pas supprimer ton propre compte ici.');

        abort_if($user->isApproved(), 422, "Retire d'abord l'accès de ce compte.");

        $user->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Demande refusée.']);

        return back();
    }

    private function ensureNotSelf(Request $request, User $user, string $message): void
    {
        abort_if($request->user()?->id === $user->id, 403, $message);
    }
}
