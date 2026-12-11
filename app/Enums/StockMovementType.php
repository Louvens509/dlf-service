<?php

namespace App\Enums;

/**
 * Pourquoi le stock d'un format a changé.
 */
enum StockMovementType: string
{
    case Initial = 'initial';         // stock saisi à la création du produit
    case In = 'entree';               // livraison rapide (bouton « Stock »)
    case Out = 'sortie';              // casse, perte, usage interne
    case Sale = 'vente';
    case Purchase = 'achat';          // approvisionnement chez un fournisseur
    case Cancellation = 'annulation'; // vente ou achat annulé
    case Adjustment = 'ajustement';   // correction lors de la modification du produit

    public function label(): string
    {
        return match ($this) {
            self::Initial => 'Stock initial',
            self::In => 'Entrée',
            self::Out => 'Sortie',
            self::Sale => 'Vente',
            self::Purchase => 'Approvisionnement',
            self::Cancellation => 'Annulation',
            self::Adjustment => 'Ajustement',
        };
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $type) => ['value' => $type->value, 'label' => $type->label()],
            self::cases(),
        );
    }
}
