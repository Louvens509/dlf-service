<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Pages réservées à certains rôles, par exemple ->middleware('access:admin,seller').
 * Un client ne voit jamais les pages de l'équipe, un vendeur jamais celles de l'administrateur.
 */
class EnsureUserHasAccess
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        abort_unless(
            $user instanceof User && in_array($user->access(), $roles, true),
            403,
            $user instanceof User && $user->isCustomer()
                ? "Cette page est réservée à l'équipe de la boutique."
                : "Cette page n'est pas accessible avec ton compte.",
        );

        return $next($request);
    }
}
