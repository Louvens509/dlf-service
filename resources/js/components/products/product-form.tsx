import { Link, useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';
import ProductController from '@/actions/App/Http/Controllers/ProductController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { formatHTG } from '@/lib/format';
import type { CategoryOption, Product, ProductVariant } from '@/types';

// Dans le formulaire, les nombres sont gardés en texte (ce que la personne tape).
// Laravel vérifie ensuite que ce sont bien des nombres entiers.
type VariantInput = {
    id: number | null;
    name: string;
    price: string;
    cost: string;
    stock: string;
    low_stock_threshold: string;
};

type ProductFormData = {
    name: string;
    category: string;
    description: string;
    variants: VariantInput[];
};

type VariantField = Exclude<keyof VariantInput, 'id'>;

// Boutons rapides pour ajouter les formats les plus courants.
const PRESET_FORMATS = ['Gallon', 'Demi-gallon', 'Flacon'];

function emptyVariant(name = ''): VariantInput {
    return {
        id: null,
        name,
        price: '',
        cost: '',
        stock: '0',
        low_stock_threshold: '5',
    };
}

function toInput(variant: ProductVariant): VariantInput {
    return {
        id: variant.id,
        name: variant.name,
        price: String(variant.price),
        cost: String(variant.cost),
        stock: String(variant.stock),
        low_stock_threshold: String(variant.low_stock_threshold),
    };
}

/**
 * Le formulaire produit, utilisé à la fois pour "Nouveau produit" et "Modifier".
 * Si on lui donne un `product`, il est pré-rempli et enregistre les modifications.
 */
export default function ProductForm({
    categories,
    product,
}: {
    categories: CategoryOption[];
    product?: Product;
}) {
    const form = useForm<ProductFormData>({
        name: product?.name ?? '',
        category: product?.category ?? categories[0]?.value ?? '',
        description: product?.description ?? '',
        variants: product ? product.variants.map(toInput) : [emptyVariant()],
    });

    // Les erreurs des formats arrivent avec des clés comme "variants.0.price".
    const errors = form.errors as Record<string, string | undefined>;
    const variants = form.data.variants;

    // Pour changer la liste des formats, on part toujours de la version la plus
    // récente des données (`data`), sinon une saisie rapide peut en écraser une autre.
    function setVariants(change: (current: VariantInput[]) => VariantInput[]) {
        form.setData((data) => ({ ...data, variants: change(data.variants) }));
    }

    function updateVariant(index: number, field: VariantField, value: string) {
        setVariants((current) =>
            current.map((variant, i) =>
                i === index ? { ...variant, [field]: value } : variant,
            ),
        );
    }

    function addVariant(name = '') {
        setVariants((current) => {
            // Si une ligne est encore vide, on la remplit au lieu d'en ajouter une.
            const blankIndex = current.findIndex(
                (variant) => variant.name === '' && variant.price === '',
            );

            if (name && blankIndex !== -1) {
                return current.map((variant, i) =>
                    i === blankIndex ? { ...variant, name } : variant,
                );
            }

            return [...current, emptyVariant(name)];
        });
    }

    function removeVariant(index: number) {
        setVariants((current) => current.filter((_, i) => i !== index));
    }

    function submit(event: FormEvent) {
        event.preventDefault();

        form.submit(
            product
                ? ProductController.update(product.id)
                : ProductController.store(),
            { preserveScroll: true },
        );
    }

    const usedNames = variants.map((variant) =>
        variant.name.trim().toLowerCase(),
    );
    const presets = PRESET_FORMATS.filter(
        (preset) => !usedNames.includes(preset.toLowerCase()),
    );

    return (
        <form onSubmit={submit} className="space-y-6">
            {/* ── Informations générales ── */}
            <Card>
                <CardHeader>
                    <CardTitle>Informations</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
                        <div className="grid gap-2">
                            <Label htmlFor="name">Nom du produit</Label>
                            <Input
                                id="name"
                                value={form.data.name}
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                                placeholder="Ex. : Parfum Vanille, Javel, Savon liquide…"
                                required
                                autoFocus={!product}
                            />
                            <InputError message={form.errors.name} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="category">Catégorie</Label>
                            <Select
                                value={form.data.category}
                                onValueChange={(value) =>
                                    form.setData('category', value)
                                }
                            >
                                <SelectTrigger id="category" className="w-full">
                                    <SelectValue placeholder="Choisir…" />
                                </SelectTrigger>
                                <SelectContent>
                                    {categories.map((category) => (
                                        <SelectItem
                                            key={category.value}
                                            value={category.value}
                                        >
                                            {category.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.category} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="description">
                            Description{' '}
                            <span className="font-normal text-muted-foreground">
                                (facultatif)
                            </span>
                        </Label>
                        <textarea
                            id="description"
                            value={form.data.description}
                            onChange={(e) =>
                                form.setData('description', e.target.value)
                            }
                            rows={2}
                            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm"
                            placeholder="Notes, fournisseur, odeur…"
                        />
                        <InputError message={form.errors.description} />
                    </div>
                </CardContent>
            </Card>

            {/* ── Formats, prix et stock ── */}
            <Card>
                <CardHeader>
                    <CardTitle>Formats, prix et stock</CardTitle>
                    <CardDescription>
                        Chaque format (gallon, demi-gallon, flacon…) a son
                        propre prix et son propre stock.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {variants.map((variant, index) => {
                        const price = Number(variant.price);
                        const cost = Number(variant.cost);
                        const showProfit =
                            variant.price !== '' &&
                            variant.cost !== '' &&
                            !Number.isNaN(price - cost);
                        const field = (name: VariantField) =>
                            `variant-${index}-${name}`;

                        return (
                            <div
                                key={variant.id ?? `new-${index}`}
                                className="space-y-3 rounded-lg border p-3"
                            >
                                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_0.7fr_0.7fr_auto] lg:items-start">
                                    <div className="grid gap-1.5">
                                        <Label htmlFor={field('name')}>
                                            Format
                                        </Label>
                                        <Input
                                            id={field('name')}
                                            value={variant.name}
                                            onChange={(e) =>
                                                updateVariant(
                                                    index,
                                                    'name',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Ex. : Gallon"
                                        />
                                        <InputError
                                            message={
                                                errors[`variants.${index}.name`]
                                            }
                                        />
                                    </div>

                                    <NumberField
                                        id={field('price')}
                                        label="Prix de vente (HTG)"
                                        value={variant.price}
                                        onChange={(value) =>
                                            updateVariant(index, 'price', value)
                                        }
                                        error={
                                            errors[`variants.${index}.price`]
                                        }
                                    />

                                    <NumberField
                                        id={field('cost')}
                                        label="Prix d'achat (HTG)"
                                        value={variant.cost}
                                        onChange={(value) =>
                                            updateVariant(index, 'cost', value)
                                        }
                                        error={errors[`variants.${index}.cost`]}
                                    />

                                    <NumberField
                                        id={field('stock')}
                                        label="Stock"
                                        value={variant.stock}
                                        onChange={(value) =>
                                            updateVariant(index, 'stock', value)
                                        }
                                        error={
                                            errors[`variants.${index}.stock`]
                                        }
                                    />

                                    <NumberField
                                        id={field('low_stock_threshold')}
                                        label="Alerte si ≤"
                                        value={variant.low_stock_threshold}
                                        onChange={(value) =>
                                            updateVariant(
                                                index,
                                                'low_stock_threshold',
                                                value,
                                            )
                                        }
                                        error={
                                            errors[
                                                `variants.${index}.low_stock_threshold`
                                            ]
                                        }
                                    />

                                    <div className="flex items-end sm:col-span-2 lg:col-span-1 lg:h-full lg:pt-[1.375rem]">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => removeVariant(index)}
                                            disabled={variants.length === 1}
                                            aria-label={`Retirer le format ${variant.name || index + 1}`}
                                            className="text-muted-foreground hover:text-destructive"
                                        >
                                            <Trash2 />
                                        </Button>
                                    </div>
                                </div>

                                {showProfit && (
                                    <p
                                        className={
                                            price - cost < 0
                                                ? 'text-xs text-destructive'
                                                : 'text-xs text-muted-foreground'
                                        }
                                    >
                                        Bénéfice : {formatHTG(price - cost)} par
                                        unité vendue
                                    </p>
                                )}
                            </div>
                        );
                    })}

                    <InputError message={form.errors.variants} />

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => addVariant()}
                        >
                            <Plus />
                            Ajouter un format
                        </Button>
                        {presets.map((preset) => (
                            <Button
                                key={preset}
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => addVariant(preset)}
                            >
                                + {preset}
                            </Button>
                        ))}
                    </div>
                </CardContent>
            </Card>

            <div className="flex items-center gap-3">
                <Button disabled={form.processing}>
                    {product
                        ? 'Enregistrer les modifications'
                        : 'Enregistrer le produit'}
                </Button>
                <Button variant="ghost" asChild>
                    <Link href={ProductController.index()}>Annuler</Link>
                </Button>
            </div>
        </form>
    );
}

function NumberField({
    id,
    label,
    value,
    onChange,
    error,
}: {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
}) {
    return (
        <div className="grid gap-1.5">
            <Label htmlFor={id}>{label}</Label>
            <Input
                id={id}
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="tabular-nums"
            />
            <InputError message={error} />
        </div>
    );
}
