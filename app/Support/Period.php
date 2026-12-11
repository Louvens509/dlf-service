<?php

namespace App\Support;

use Carbon\CarbonInterface;

/**
 * Une période de dates choisie dans les filtres : "aujourd'hui", "7 derniers jours"...
 * Utilisée par les listes (ventes, achats, mouvements) et les rapports.
 */
final class Period
{
    public const OPTIONS = [
        'today' => "Aujourd'hui",
        '7d' => '7 derniers jours',
        '30d' => '30 derniers jours',
        'month' => 'Ce mois-ci',
        'last_month' => 'Mois dernier',
        'year' => 'Cette année',
        'all' => 'Tout',
    ];

    private function __construct(
        public readonly string $key,
        public readonly ?CarbonInterface $from,
        public readonly ?CarbonInterface $to,
    ) {}

    /**
     * Construit la période à partir de la valeur reçue dans l'adresse (?periode=7d).
     */
    public static function fromKey(?string $key, string $default = 'all'): self
    {
        $key = array_key_exists((string) $key, self::OPTIONS) ? (string) $key : $default;
        $now = now();

        return match ($key) {
            'today' => new self($key, $now->copy()->startOfDay(), $now->copy()->endOfDay()),
            '7d' => new self($key, $now->copy()->subDays(6)->startOfDay(), $now->copy()->endOfDay()),
            '30d' => new self($key, $now->copy()->subDays(29)->startOfDay(), $now->copy()->endOfDay()),
            'month' => new self($key, $now->copy()->startOfMonth(), $now->copy()->endOfDay()),
            'last_month' => new self($key, $now->copy()->subMonthNoOverflow()->startOfMonth(), $now->copy()->subMonthNoOverflow()->endOfMonth()),
            'year' => new self($key, $now->copy()->startOfYear(), $now->copy()->endOfDay()),
            default => new self('all', null, null),
        };
    }

    public function label(): string
    {
        return self::OPTIONS[$this->key];
    }

    /**
     * Les choix pour les menus déroulants.
     *
     * @param  list<string>|null  $only
     * @return list<array{value: string, label: string}>
     */
    public static function options(?array $only = null): array
    {
        $options = [];

        foreach (self::OPTIONS as $value => $label) {
            if ($only === null || in_array($value, $only, true)) {
                $options[] = ['value' => $value, 'label' => $label];
            }
        }

        return $options;
    }
}
