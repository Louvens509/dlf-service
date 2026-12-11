import { Head, Link, useForm } from '@inertiajs/react';
import { Building2, PackagePlus, Plus, Trash2, Warehouse } from 'lucide-react';
import type { FormEvent } from 'react';
import { useMemo } from 'react';
import PurchaseController from '@/actions/App/Http/Controllers/PurchaseController';
import SupplierController from '@/actions/App/Http/Controllers/SupplierController';
import InputError from '@/components/input-error';
import { PageHeader } from '@/components/page-header';
import { Panel } from '@/components/panel';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { formatHTG, formatNumber } from '@/lib/format';
import type { CatalogueVariant, Supplier } from '@/types';

type Props = {
    variants: CatalogueVariant[];
    suppliers: Pick<Supplier, 'id' | 'name'>[];
    preselected: number | null;
    preselectedSupplier: number | null;
};

type Line = { variant_id: number | null; quantity: string; unit_cost: string };

type PurchaseForm = {
    supplier_id: number | null;
    update_costs: boolean;
    notes: string;
    items: Line[];
};

export default function PurchasesCreate({
    variants,
    suppliers,
    preselected,
    preselectedSupplier,
}: Props) {
    const byId = useMemo(
        () => new Map(variants.map((v) => [v.id, v])),
        [variants],
    );
    const start = preselected ? byId.get(preselected) : undefined;

    const form = useForm<PurchaseForm>({
        supplier_id: preselectedSupplier,
        update_costs: true,
        notes: '',
        items: [
            start
                ? {
                      variant_id: start.id,
                      // Proposition : remonter au double du seuil d'alerte.
                      quantity: String(
                          Math.max(
                              1,
                              start.low_stock_threshold * 2 - start.stock,
                          ),
                      ),
                      unit_cost: String(start.cost),
                  }
                : { variant_id: null, quantity: '1', unit_cost: '' },
        ],
    });

    const errors = form.errors as Record<string, string | undefined>;
    const lines = form.data.items;
    const total = lines.reduce(
        (sum, line) =>
            sum + (Number(line.quantity) || 0) * (Number(line.unit_cost) || 0),
        0,
    );
    const units = lines.reduce(
        (sum, line) => sum + (Number(line.quantity) || 0),
        0,
    );
    const used = new Set(lines.map((line) => line.variant_id));

    function setLines(change: (items: Line[]) => Line[]) {
        form.setData((data) => ({ ...data, items: change(data.items) }));
    }

    function update(index: number, patch: Partial<Line>) {
        setLines((items) =>
            items.map((line, i) =>
                i === index ? { ...line, ...patch } : line,
            ),
        );
    }

    function chooseVariant(index: number, id: number) {
        const variant = byId.get(id);
        update(index, {
            variant_id: id,
            unit_cost: variant ? String(variant.cost) : '',
        });
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            items: data.items.filter((line) => line.variant_id !== null),
        }));
        form.submit(PurchaseController.store(), { preserveScroll: true });
    }

    return (
        <>
            <Head title="Nouvel approvisionnement" />

            <form
                onSubmit={submit}
                className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-6"
            >
                <PageHeader
                    title="Nouvel approvisionnement"
                    description="Enregistre une livraison : le stock augmente et le prix d'achat est mis à jour."
                    icon={Warehouse}
                />

                <Panel
                    title="Articles reçus"
                    description="Une ligne par format livré."
                    action={
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                                setLines((items) => [
                                    ...items,
                                    {
                                        variant_id: null,
                                        quantity: '1',
                                        unit_cost: '',
                                    },
                                ])
                            }
                        >
                            <Plus />
                            Ajouter une ligne
                        </Button>
                    }
                >
                    <div className="space-y-3">
                        <div className="hidden grid-cols-[1fr_7rem_9rem_8rem_2.5rem] gap-3 px-1 text-xs font-medium tracking-wide text-muted-foreground uppercase md:grid">
                            <span>Article</span>
                            <span>Quantité</span>
                            <span>Prix d'achat</span>
                            <span className="text-right">Total</span>
                            <span />
                        </div>

                        {lines.map((line, index) => {
                            const variant = line.variant_id
                                ? byId.get(line.variant_id)
                                : undefined;

                            return (
                                <div
                                    key={index}
                                    className="grid gap-3 rounded-xl border p-3 md:grid-cols-[1fr_7rem_9rem_8rem_2.5rem] md:items-start md:border-0 md:p-0"
                                >
                                    <div className="space-y-1">
                                        <Select
                                            value={
                                                line.variant_id
                                                    ? String(line.variant_id)
                                                    : undefined
                                            }
                                            onValueChange={(value) =>
                                                chooseVariant(
                                                    index,
                                                    Number(value),
                                                )
                                            }
                                        >
                                            <SelectTrigger
                                                aria-label="Article"
                                                className="w-full"
                                            >
                                                <SelectValue placeholder="Choisir un article…" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {variants.map((v) => (
                                                    <SelectItem
                                                        key={v.id}
                                                        value={String(v.id)}
                                                        disabled={
                                                            used.has(v.id) &&
                                                            v.id !==
                                                                line.variant_id
                                                        }
                                                    >
                                                        {v.product} — {v.name}
                                                        <span className="text-muted-foreground">
                                                            {' '}
                                                            · stock {v.stock}
                                                        </span>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {variant && (
                                            <p className="px-1 text-xs text-muted-foreground">
                                                En stock : {variant.stock} →
                                                après livraison :{' '}
                                                <span className="font-medium text-emerald-700 dark:text-emerald-300">
                                                    {variant.stock +
                                                        (Number(
                                                            line.quantity,
                                                        ) || 0)}
                                                </span>
                                            </p>
                                        )}
                                        <InputError
                                            message={
                                                errors[
                                                    `items.${index}.variant_id`
                                                ]
                                            }
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Input
                                            type="number"
                                            min={1}
                                            value={line.quantity}
                                            onChange={(event) =>
                                                update(index, {
                                                    quantity:
                                                        event.target.value,
                                                })
                                            }
                                            aria-label="Quantité"
                                        />
                                        <InputError
                                            message={
                                                errors[
                                                    `items.${index}.quantity`
                                                ]
                                            }
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Input
                                            type="number"
                                            min={0}
                                            value={line.unit_cost}
                                            onChange={(event) =>
                                                update(index, {
                                                    unit_cost:
                                                        event.target.value,
                                                })
                                            }
                                            aria-label="Prix d'achat unitaire"
                                            placeholder="HTG"
                                        />
                                        <InputError
                                            message={
                                                errors[
                                                    `items.${index}.unit_cost`
                                                ]
                                            }
                                        />
                                    </div>
                                    <p className="pt-2 text-right font-medium tabular-nums">
                                        {formatHTG(
                                            (Number(line.quantity) || 0) *
                                                (Number(line.unit_cost) || 0),
                                        )}
                                    </p>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        disabled={lines.length === 1}
                                        onClick={() =>
                                            setLines((items) =>
                                                items.filter(
                                                    (_, i) => i !== index,
                                                ),
                                            )
                                        }
                                        aria-label="Retirer la ligne"
                                        className="justify-self-end text-muted-foreground hover:text-destructive"
                                    >
                                        <Trash2 />
                                    </Button>
                                </div>
                            );
                        })}
                        <InputError message={errors.items} />
                    </div>
                </Panel>

                <div className="grid gap-6 md:grid-cols-2">
                    <Panel title="Fournisseur et notes">
                        <div className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="supplier">Fournisseur</Label>
                                <Select
                                    value={
                                        form.data.supplier_id
                                            ? String(form.data.supplier_id)
                                            : 'none'
                                    }
                                    onValueChange={(value) =>
                                        form.setData(
                                            'supplier_id',
                                            value === 'none'
                                                ? null
                                                : Number(value),
                                        )
                                    }
                                >
                                    <SelectTrigger id="supplier">
                                        <Building2 className="size-4 text-muted-foreground" />
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">
                                            Sans fournisseur
                                        </SelectItem>
                                        {suppliers.map((supplier) => (
                                            <SelectItem
                                                key={supplier.id}
                                                value={String(supplier.id)}
                                            >
                                                {supplier.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {suppliers.length === 0 && (
                                    <p className="text-xs text-muted-foreground">
                                        Aucun fournisseur enregistré.{' '}
                                        <Link
                                            href={SupplierController.index()}
                                            className="underline"
                                        >
                                            En ajouter un
                                        </Link>
                                    </p>
                                )}
                                <InputError message={errors.supplier_id} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="notes">Notes</Label>
                                <Textarea
                                    id="notes"
                                    rows={3}
                                    value={form.data.notes}
                                    onChange={(event) =>
                                        form.setData(
                                            'notes',
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Ex. : facture n° 1234, livré par camion"
                                />
                            </div>
                            <label className="flex items-start gap-3 rounded-xl bg-muted/50 p-3 text-sm">
                                <Checkbox
                                    checked={form.data.update_costs}
                                    onCheckedChange={(checked) =>
                                        form.setData(
                                            'update_costs',
                                            checked === true,
                                        )
                                    }
                                    className="mt-0.5"
                                />
                                <span>
                                    <span className="font-medium">
                                        Mettre à jour les prix d'achat
                                    </span>
                                    <span className="block text-muted-foreground">
                                        Le prix payé devient le nouveau prix
                                        d'achat du format (utilisé pour calculer
                                        les bénéfices).
                                    </span>
                                </span>
                            </label>
                        </div>
                    </Panel>

                    <section className="flex flex-col justify-between gap-6 rounded-2xl bg-brand-gradient p-6 text-white shadow-lg shadow-brand-600/20">
                        <div className="space-y-4">
                            <h2 className="font-semibold">Récapitulatif</h2>
                            <dl className="space-y-2 text-sm">
                                <div className="flex justify-between text-white/80">
                                    <dt>Lignes</dt>
                                    <dd className="tabular-nums">
                                        {
                                            lines.filter((l) => l.variant_id)
                                                .length
                                        }
                                    </dd>
                                </div>
                                <div className="flex justify-between text-white/80">
                                    <dt>Unités reçues</dt>
                                    <dd className="tabular-nums">
                                        {formatNumber(units)}
                                    </dd>
                                </div>
                                <div className="flex items-baseline justify-between border-t border-white/20 pt-3">
                                    <dt className="font-medium">Total payé</dt>
                                    <dd className="text-3xl font-bold tracking-tight tabular-nums">
                                        {formatHTG(total)}
                                    </dd>
                                </div>
                            </dl>
                        </div>
                        <Button
                            type="submit"
                            size="lg"
                            disabled={form.processing}
                            className="h-12 bg-white text-base text-brand-700 hover:bg-white/90"
                        >
                            <PackagePlus />
                            Enregistrer l'approvisionnement
                        </Button>
                    </section>
                </div>
            </form>
        </>
    );
}

PurchasesCreate.layout = {
    breadcrumbs: [
        { title: 'Approvisionnements', href: PurchaseController.index() },
        { title: 'Nouveau', href: PurchaseController.create() },
    ],
};
