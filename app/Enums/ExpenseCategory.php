<?php

namespace App\Enums;

/**
 * Les grandes familles de dépenses de la boutique.
 */
enum ExpenseCategory: string
{
    case Rent = 'loyer';
    case Utilities = 'electricite';
    case Transport = 'transport';
    case Salaries = 'salaires';
    case Packaging = 'emballage';
    case Marketing = 'publicite';
    case Maintenance = 'entretien';
    case Other = 'autre';

    public function label(): string
    {
        return match ($this) {
            self::Rent => 'Loyer',
            self::Utilities => 'Électricité & eau',
            self::Transport => 'Transport',
            self::Salaries => 'Salaires',
            self::Packaging => 'Emballages',
            self::Marketing => 'Publicité',
            self::Maintenance => 'Entretien & réparations',
            self::Other => 'Autre',
        };
    }

    /**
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
