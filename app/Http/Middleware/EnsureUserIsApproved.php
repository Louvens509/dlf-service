<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Un compte en attente ne voit que la page « En attente de validation »
 * tant que l'administrateur ne lui a pas donné accès.
 */
class EnsureUserIsApproved
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user instanceof User && ! $user->isApproved()) {
            abort_if($request->expectsJson(), 403, "Ton compte attend l'accord de l'administrateur.");

            return redirect()->route('access.pending');
        }

        return $next($request);
    }
}
