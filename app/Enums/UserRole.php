<?php

namespace App\Enums;

/**
 * Ce qu'un compte validé peut faire (l'administrateur, lui, voit tout).
 *  - Vendeur : la caisse, ses propres ventes, les clients et la liste des produits (sans les prix d'achat).
 *  - Client  : uniquement son espace (catalogue, ses achats, ce qu'il doit, paiement mobile).
 */
enum UserRole: string
{
    case Seller = 'seller';
    case Customer = 'customer';

    public function label(): string
    {
        return match ($this) {
            self::Seller => 'Vendeur',
            self::Customer => 'Client',
        };
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $role) => ['value' => $role->value, 'label' => $role->label()],
            self::cases(),
        );
    }
}
