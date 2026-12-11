<?php

namespace App\Http\Requests;

use App\Enums\ProductCategory;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Les règles à respecter quand on crée ou modifie un produit.
 * Si une règle n'est pas respectée, Laravel renvoie l'erreur au formulaire
 * et rien n'est enregistré.
 */
class ProductRequest extends FormRequest
{
    /**
     * Qui a le droit d'envoyer ce formulaire ? (Pour l'instant : tout utilisateur connecté.)
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', Rule::enum(ProductCategory::class)],
            'description' => ['nullable', 'string', 'max:2000'],

            // Au moins un format (Gallon, Demi-gallon...)
            'variants' => ['required', 'array', 'min:1'],
            'variants.*.id' => ['nullable', 'integer'],
            'variants.*.name' => ['required', 'string', 'max:100', 'distinct:ignore_case'],
            'variants.*.price' => ['required', 'integer', 'min:0'],
            'variants.*.cost' => ['nullable', 'integer', 'min:0'],
            'variants.*.stock' => ['required', 'integer', 'min:0'],
            'variants.*.low_stock_threshold' => ['nullable', 'integer', 'min:0'],
        ];
    }

    /**
     * Les noms des champs, tels qu'ils apparaissent dans les messages d'erreur.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'name' => 'nom',
            'category' => 'catégorie',
            'variants' => 'formats',
            'variants.*.name' => 'nom du format',
            'variants.*.price' => 'prix de vente',
            'variants.*.cost' => "prix d'achat",
            'variants.*.stock' => 'stock',
            'variants.*.low_stock_threshold' => "seuil d'alerte",
        ];
    }

    /**
     * Messages personnalisés pour certains cas.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'variants.required' => 'Ajoute au moins un format (ex. : Gallon).',
            'variants.min' => 'Ajoute au moins un format (ex. : Gallon).',
            'variants.*.name.distinct' => 'Deux formats portent le même nom.',
        ];
    }

    /**
     * Les formats validés, nettoyés et prêts à être enregistrés.
     *
     * @return list<array{id: int|null, name: string, price: int, cost: int, stock: int, low_stock_threshold: int}>
     */
    public function variants(): array
    {
        /** @var list<array<string, mixed>> $variants */
        $variants = $this->validated('variants');

        return array_map(fn (array $variant) => [
            'id' => isset($variant['id']) ? (int) $variant['id'] : null,
            'name' => trim((string) $variant['name']),
            'price' => (int) $variant['price'],
            'cost' => (int) ($variant['cost'] ?? 0),
            'stock' => (int) $variant['stock'],
            'low_stock_threshold' => (int) ($variant['low_stock_threshold'] ?? 5),
        ], $variants);
    }
}
