<?php

namespace App\Enums;

/**
 * Les catégories de produits possibles.
 * La valeur ('parfum', 'liquide'...) est ce qui est enregistré en base.
 */
enum ProductCategory: string
{
    case Parfum = 'parfum';
    case Liquide = 'liquide';
    case Autre = 'autre';

    /**
     * Le nom affiché à l'écran.
     */
    public function label(): string
    {
        return match ($this) {
            self::Parfum => 'Parfum',
            self::Liquide => 'Liquide',
            self::Autre => 'Autre',
        };
    }

    /**
     * La liste pour les menus déroulants : [['value' => 'parfum', 'label' => 'Parfum'], ...]
     *
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $category) => ['value' => $category->value, 'label' => $category->label()],
            self::cases(),
        );
    }
}
