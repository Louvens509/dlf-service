<?php

namespace App\Models;

use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property bool $is_admin
 * @property UserRole $role
 * @property Carbon|null $approved_at
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * Un nouveau compte est un client tant que l'administrateur n'a pas choisi autre chose.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'role' => 'customer',
    ];

    /**
     * La fiche client reliée à ce compte (seulement pour un client).
     *
     * @return HasOne<Customer, $this>
     */
    public function customer(): HasOne
    {
        return $this->hasOne(Customer::class);
    }

    public function isAdmin(): bool
    {
        return $this->is_admin;
    }

    public function isSeller(): bool
    {
        return ! $this->is_admin && $this->role === UserRole::Seller;
    }

    public function isCustomer(): bool
    {
        return ! $this->is_admin && $this->role === UserRole::Customer;
    }

    /**
     * Ce que la personne peut voir : « admin » (tout), « seller » (la caisse) ou « customer » (son espace).
     *
     * @return 'admin'|'seller'|'customer'
     */
    public function access(): string
    {
        return $this->is_admin ? 'admin' : ($this->role ?? UserRole::Customer)->value;
    }

    /**
     * Change le rôle. Un client est relié à sa fiche client pour retrouver ses achats.
     */
    public function assignRole(UserRole $role): void
    {
        $this->forceFill(['role' => $role])->save();

        if ($role === UserRole::Customer) {
            $this->linkCustomer();
        }
    }

    /**
     * Relie le compte à sa fiche client : celle qui a la même adresse e-mail si elle
     * existe déjà (ses anciens achats apparaissent alors), sinon une nouvelle fiche.
     */
    public function linkCustomer(): Customer
    {
        $customer = $this->customer()->first();

        if ($customer === null) {
            $customer = Customer::query()
                ->whereNull('user_id')
                ->whereRaw('LOWER(email) = ?', [Str::lower($this->email)])
                ->oldest('id')
                ->first() ?? new Customer(['name' => $this->name, 'email' => $this->email]);

            $customer->forceFill(['user_id' => $this->id])->save();
        }

        $this->setRelation('customer', $customer);

        return $customer;
    }

    /**
     * L'administrateur a-t-il donné accès à ce compte ?
     */
    public function isApproved(): bool
    {
        return $this->approved_at !== null;
    }

    /**
     * Donne accès au compte. L'administrateur se porte garant de la personne :
     * son adresse e-mail est aussi considérée comme vérifiée.
     */
    public function approve(): void
    {
        $this->forceFill([
            'approved_at' => $this->approved_at ?? now(),
            'email_verified_at' => $this->email_verified_at ?? now(),
        ])->save();
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'approved_at' => 'datetime',
            'is_admin' => 'boolean',
            'role' => UserRole::class,
            'password' => 'hashed',
            /* @chisel-2fa */
            'two_factor_confirmed_at' => 'datetime',
            /* @end-chisel-2fa */
        ];
    }
}
