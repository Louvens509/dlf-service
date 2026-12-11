<?php

namespace App\Support;

use App\Models\Setting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;
use Throwable;

/**
 * Les informations de la boutique (nom, adresse, téléphone...) affichées
 * sur les reçus. Elles sont gardées en cache pour ne pas interroger la base
 * à chaque page.
 */
final class ShopSettings
{
    private const CACHE_KEY = 'shop-settings';

    /**
     * Valeurs par défaut, tant que rien n'a été enregistré.
     */
    private const DEFAULTS = [
        'name' => 'DLF-Service',
        'slogan' => 'Parfums & produits ménagers',
        'phone' => null,
        'email' => null,
        'address' => 'Port-au-Prince, Haïti',
        'receipt_footer' => 'Merci pour votre achat ! Les articles vendus ne sont ni repris ni échangés.',
        // Numéros où les clients envoient leur paiement mobile.
        'moncash_number' => '36358878',
        'natcash_number' => '35698088',
    ];

    /**
     * @return array{name: string, slogan: string|null, phone: string|null, email: string|null, address: string|null, receipt_footer: string|null, moncash_number: string|null, natcash_number: string|null}
     */
    public static function all(): array
    {
        try {
            /** @var array<string, string|null> $stored */
            $stored = Cache::rememberForever(self::CACHE_KEY, fn () => Schema::hasTable('settings')
                ? Setting::query()->where('key', 'like', 'shop.%')->pluck('value', 'key')
                    ->mapWithKeys(fn ($value, $key) => [substr((string) $key, 5) => $value])
                    ->all()
                : []);
        } catch (Throwable) {
            // Base pas encore prête (ex. : premier démarrage du conteneur).
            $stored = [];
        }

        $settings = array_merge(self::DEFAULTS, array_intersect_key($stored, self::DEFAULTS));
        $settings['name'] = (string) ($settings['name'] ?: self::DEFAULTS['name']);

        /** @var array{name: string, slogan: string|null, phone: string|null, email: string|null, address: string|null, receipt_footer: string|null, moncash_number: string|null, natcash_number: string|null} $settings */
        return $settings;
    }

    /**
     * @param  array<string, string|null>  $values
     */
    public static function save(array $values): void
    {
        foreach (array_intersect_key($values, self::DEFAULTS) as $key => $value) {
            Setting::query()->updateOrCreate(['key' => "shop.{$key}"], ['value' => $value]);
        }

        Cache::forget(self::CACHE_KEY);
    }
}
