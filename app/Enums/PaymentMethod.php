<?php

namespace App\Enums;

/**
 * Les moyens de paiement acceptés à la caisse.
 */
enum PaymentMethod: string
{
    case Cash = 'especes';
    case MonCash = 'moncash';
    case NatCash = 'natcash';
    case Card = 'carte';
    case Transfer = 'virement';
    case Credit = 'credit';

    public function label(): string
    {
        return match ($this) {
            self::Cash => 'Espèces',
            self::MonCash => 'MonCash',
            self::NatCash => 'NatCash',
            self::Card => 'Carte bancaire',
            self::Transfer => 'Virement',
            self::Credit => 'À crédit',
        };
    }

    /**
     * Un paiement électronique laisse un n° de transaction qu'on peut noter
     * (MonCash, NatCash, carte, virement) ; pas les espèces ni le crédit.
     */
    public function hasReference(): bool
    {
        return in_array($this, [self::MonCash, self::NatCash, self::Card, self::Transfer], true);
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $method) => ['value' => $method->value, 'label' => $method->label()],
            self::cases(),
        );
    }
}
