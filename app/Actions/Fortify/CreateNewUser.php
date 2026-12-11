<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Models\User;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered user.
     *
     * Le nouveau compte reste "en attente" : l'administrateur reçoit un e-mail
     * et décide de lui donner accès ou non (voir NotifyAdminOfRegistration).
     * Exceptions : le tout premier compte, et celui créé avec l'adresse de
     * l'administrateur (ADMIN_EMAIL), deviennent directement administrateurs.
     *
     * @param  array<string, string>  $input
     */
    public function create(array $input): User
    {
        Validator::make($input, [
            ...$this->profileRules(),
            'password' => $this->passwordRules(),
        ])->validate();

        $isFirstUser = ! User::query()->exists();

        $user = User::create([
            'name' => $input['name'],
            'email' => $input['email'],
            'password' => $input['password'],
        ]);

        $adminEmail = config('access.admin_email');
        $isAdminEmail = is_string($adminEmail) && $adminEmail !== ''
            && Str::lower($user->email) === Str::lower($adminEmail);

        if ($isFirstUser || $isAdminEmail) {
            $user->forceFill(['is_admin' => true, 'approved_at' => now()])->save();
        }

        return $user;
    }
}
