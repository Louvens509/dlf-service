import { Head, useForm } from '@inertiajs/react';
import {
    Banknote,
    CreditCard,
    Hourglass,
    Landmark,
    Minus,
    PackageSearch,
    Plus,
    ShoppingBasket,
    ShoppingCart,
    Smartphone,
    Trash2,
    UserRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import SaleController from '@/actions/App/Http/Controllers/SaleController';
import { EmptyState } from '@/components/empty-state';
import { FilterPills, SearchInput } from '@/components/filters';
import InputError from '@/components/input-error';
import {
    isMobileMethod,
    MobilePaymentPanel,
} from '@/components/mobile-payment';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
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
import { cn } from '@/lib/utils';
import type {
    CatalogueVariant,
    Customer,
    Option,
    PaymentMethod,
} from '@/types';

type Props = {
    variants: CatalogueVariant[];
    customers: Pick<Customer, 'id' | 'name' | 'phone'>[];
    paymentMethods: Option<PaymentMethod>[];
    preselectedCustomer: number | null;
};

type CartLine = { variant_id: number; quantity: number; unit_price: number };

type SaleForm = {
    customer_id: number | null;
    payment_method: PaymentMethod;
    payment_reference: string;
    discount: string;
    amount_paid: string;
    notes: string;
    items: CartLine[];
};

const METHOD_ICONS: Record<PaymentMethod, LucideIcon> = {
    especes: Banknote,
    moncash: Smartphone,
    natcash: Smartphone,
    carte: CreditCard,
    virement: Landmark,
    credit: Hourglass,
};

const CATEGORY_FILTERS = [
    { value: null, label: 'Tout' },
    { value: 'parfum', label: 'Parfums' },
    { value: 'liquide', label: 'Liquides' },
    { value: 'autre', label: 'Autres' },
];

export default function SalesCreate({
    variants,
    customers,
    paymentMethods,
    preselectedCustomer,
}: Props) {
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState<string | null>(null);
    // Pour le calcul de la monnaie (non envoyé au serveur).
    const [cashReceived, setCashReceived] = useState('');

    const form = useForm<SaleForm>({
        customer_id: preselectedCustomer,
        payment_method: 'especes',
        payment_reference: '',
        discount: '',
        amount_paid: '',
        notes: '',
        items: [],
    });

    const errors = form.errors as Record<string, string | undefined>;
    const byId = useMemo(
        () => new Map(variants.map((variant) => [variant.id, variant])),
        [variants],
    );

    const visible = variants.filter((variant) => {
        const haystack = `${variant.product} ${variant.name}`.toLowerCase();

        return (
            (category === null || variant.category === category) &&
            haystack.includes(search.toLowerCase())
        );
    });

    const lines = form.data.items;
    const subtotal = lines.reduce(
        (sum, line) => sum + line.quantity * line.unit_price,
        0,
    );
    const discount = Math.min(Number(form.data.discount) || 0, subtotal);
    const total = subtotal - discount;
    const units = lines.reduce((sum, line) => sum + line.quantity, 0);
    const isCredit = form.data.payment_method === 'credit';
    const change = (Number(cashReceived) || 0) - total;

    function setItems(change: (items: CartLine[]) => CartLine[]) {
        form.setData((data) => ({ ...data, items: change(data.items) }));
    }

    function add(variant: CatalogueVariant) {
        setItems((items) => {
            const existing = items.find(
                (line) => line.variant_id === variant.id,
            );

            if (existing) {
                return items.map((line) =>
                    line.variant_id === variant.id
                        ? {
                              ...line,
                              quantity: Math.min(
                                  line.quantity + 1,
                                  variant.stock,
                              ),
                          }
                        : line,
                );
            }

            return [
                ...items,
                {
                    variant_id: variant.id,
                    quantity: 1,
                    unit_price: variant.price,
                },
            ];
        });
    }

    function setQuantity(variantId: number, quantity: number) {
        const max = byId.get(variantId)?.stock ?? quantity;

        setItems((items) =>
            quantity <= 0
                ? items.filter((line) => line.variant_id !== variantId)
                : items.map((line) =>
                      line.variant_id === variantId
                          ? { ...line, quantity: Math.min(quantity, max) }
                          : line,
                  ),
        );
    }

    function setPrice(variantId: number, price: number) {
        setItems((items) =>
            items.map((line) =>
                line.variant_id === variantId
                    ? { ...line, unit_price: Math.max(0, price) }
                    : line,
            ),
        );
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.submit(SaleController.store(), { preserveScroll: true });
    }

    return (
        <>
            <Head title="Caisse" />

            <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Caisse"
                    description="Touche un article pour l'ajouter au panier, puis encaisse."
                    icon={ShoppingCart}
                />

                <form
                    onSubmit={submit}
                    className="grid items-start gap-6 lg:grid-cols-5"
                >
                    {/* ── Catalogue ── */}
                    <section
                        className="space-y-4 lg:col-span-3"
                        aria-label="Catalogue"
                    >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <SearchInput
                                value={search}
                                onSearch={setSearch}
                                placeholder="Chercher un parfum, un liquide, un format…"
                            />
                            <FilterPills
                                label="Catégorie"
                                value={category}
                                options={CATEGORY_FILTERS}
                                onChange={setCategory}
                            />
                        </div>

                        {visible.length === 0 ? (
                            <EmptyState
                                icon={PackageSearch}
                                title="Aucun article trouvé"
                                description="Vérifie l'orthographe ou change de catégorie."
                            />
                        ) : (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {visible.map((variant) => {
                                    const inCart =
                                        lines.find(
                                            (line) =>
                                                line.variant_id === variant.id,
                                        )?.quantity ?? 0;
                                    const remaining = variant.stock - inCart;
                                    const out = variant.stock === 0;
                                    const low =
                                        !out &&
                                        variant.stock <=
                                            variant.low_stock_threshold;

                                    return (
                                        <button
                                            key={variant.id}
                                            type="button"
                                            disabled={remaining <= 0}
                                            onClick={() => add(variant)}
                                            className={cn(
                                                'group relative flex flex-col items-start gap-2 rounded-2xl border bg-card p-4 text-left shadow-xs transition',
                                                'hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md dark:hover:border-brand-500/60',
                                                'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-xs',
                                                inCart > 0 &&
                                                    'border-brand-500 ring-2 ring-brand-500/20 dark:border-brand-400',
                                            )}
                                        >
                                            {inCart > 0 && (
                                                <span className="absolute -top-2 -right-2 inline-flex size-6 items-center justify-center rounded-full bg-brand-gradient text-xs font-semibold text-white shadow ring-2 ring-background">
                                                    {inCart}
                                                </span>
                                            )}
                                            <span
                                                className={cn(
                                                    'inline-flex size-9 items-center justify-center rounded-xl text-white shadow-sm',
                                                    variant.category ===
                                                        'parfum'
                                                        ? 'bg-brand-gradient'
                                                        : variant.category ===
                                                            'liquide'
                                                          ? 'bg-gradient-to-br from-zinc-500 to-zinc-700'
                                                          : 'bg-gradient-to-br from-zinc-400 to-zinc-500',
                                                )}
                                            >
                                                <ShoppingBasket className="size-4" />
                                            </span>
                                            <span className="w-full">
                                                <span className="line-clamp-2 text-sm leading-snug font-medium">
                                                    {variant.product}
                                                </span>
                                                <span className="block text-xs text-muted-foreground">
                                                    {variant.name}
                                                </span>
                                            </span>
                                            <span className="mt-auto flex w-full items-end justify-between gap-2">
                                                <span className="font-semibold tabular-nums">
                                                    {formatHTG(variant.price)}
                                                </span>
                                                <span
                                                    className={cn(
                                                        'rounded-full px-1.5 py-0.5 text-[11px] font-medium tabular-nums',
                                                        out
                                                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                                                            : low
                                                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                                                              : 'bg-muted text-muted-foreground',
                                                    )}
                                                >
                                                    {out
                                                        ? 'Épuisé'
                                                        : `${variant.stock} en stock`}
                                                </span>
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* ── Panier ── */}
                    <aside
                        className="space-y-4 lg:sticky lg:top-20 lg:col-span-2"
                        aria-label="Panier"
                    >
                        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
                            <div className="flex items-center justify-between bg-brand-gradient px-5 py-4 text-white">
                                <h2 className="flex items-center gap-2 font-semibold">
                                    <ShoppingCart className="size-4" />
                                    Panier
                                </h2>
                                <span className="text-sm text-white/80">
                                    {formatNumber(units)} article
                                    {units > 1 ? 's' : ''}
                                </span>
                            </div>

                            <div className="space-y-4 p-5">
                                {lines.length === 0 ? (
                                    <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                                        Le panier est vide. Touche un article à
                                        gauche pour l'ajouter.
                                    </p>
                                ) : (
                                    <ul className="divide-y">
                                        {lines.map((line, index) => {
                                            const variant = byId.get(
                                                line.variant_id,
                                            );

                                            if (!variant) {
                                                return null;
                                            }

                                            return (
                                                <li
                                                    key={line.variant_id}
                                                    className="space-y-2 py-3 first:pt-0"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-medium">
                                                                {
                                                                    variant.product
                                                                }
                                                            </p>
                                                            <p className="text-xs text-muted-foreground">
                                                                {variant.name}
                                                            </p>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setQuantity(
                                                                    line.variant_id,
                                                                    0,
                                                                )
                                                            }
                                                            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
                                                            aria-label={`Retirer ${variant.product} du panier`}
                                                        >
                                                            <Trash2 className="size-4" />
                                                        </button>
                                                    </div>
                                                    <div className="flex items-center justify-between gap-3">
                                                        <div className="flex items-center rounded-lg border">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setQuantity(
                                                                        line.variant_id,
                                                                        line.quantity -
                                                                            1,
                                                                    )
                                                                }
                                                                className="p-1.5 text-muted-foreground hover:text-foreground"
                                                                aria-label="Un de moins"
                                                            >
                                                                <Minus className="size-3.5" />
                                                            </button>
                                                            <input
                                                                type="number"
                                                                min={1}
                                                                max={
                                                                    variant.stock
                                                                }
                                                                value={
                                                                    line.quantity
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    setQuantity(
                                                                        line.variant_id,
                                                                        Number(
                                                                            event
                                                                                .target
                                                                                .value,
                                                                        ),
                                                                    )
                                                                }
                                                                className="w-10 [appearance:textfield] bg-transparent text-center text-sm font-medium tabular-nums outline-none [&::-webkit-inner-spin-button]:appearance-none"
                                                                aria-label="Quantité"
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setQuantity(
                                                                        line.variant_id,
                                                                        line.quantity +
                                                                            1,
                                                                    )
                                                                }
                                                                disabled={
                                                                    line.quantity >=
                                                                    variant.stock
                                                                }
                                                                className="p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-40"
                                                                aria-label="Un de plus"
                                                            >
                                                                <Plus className="size-3.5" />
                                                            </button>
                                                        </div>
                                                        <span className="text-xs text-muted-foreground">
                                                            ×
                                                        </span>
                                                        <Input
                                                            type="number"
                                                            min={0}
                                                            value={
                                                                line.unit_price
                                                            }
                                                            onChange={(event) =>
                                                                setPrice(
                                                                    line.variant_id,
                                                                    Number(
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    ),
                                                                )
                                                            }
                                                            className="h-8 w-24 text-right tabular-nums"
                                                            aria-label="Prix unitaire"
                                                        />
                                                        <span className="ml-auto text-sm font-semibold tabular-nums">
                                                            {formatHTG(
                                                                line.quantity *
                                                                    line.unit_price,
                                                            )}
                                                        </span>
                                                    </div>
                                                    <InputError
                                                        message={
                                                            errors[
                                                                `items.${index}.quantity`
                                                            ] ??
                                                            errors[
                                                                `items.${index}.variant_id`
                                                            ]
                                                        }
                                                    />
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                                <InputError message={errors.items} />

                                {/* Client */}
                                <div className="grid gap-2">
                                    <Label htmlFor="customer">Client</Label>
                                    <Select
                                        value={
                                            form.data.customer_id
                                                ? String(form.data.customer_id)
                                                : 'none'
                                        }
                                        onValueChange={(value) =>
                                            form.setData(
                                                'customer_id',
                                                value === 'none'
                                                    ? null
                                                    : Number(value),
                                            )
                                        }
                                    >
                                        <SelectTrigger id="customer">
                                            <UserRound className="size-4 text-muted-foreground" />
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">
                                                Client de passage
                                            </SelectItem>
                                            {customers.map((customer) => (
                                                <SelectItem
                                                    key={customer.id}
                                                    value={String(customer.id)}
                                                >
                                                    {customer.name}
                                                    {customer.phone
                                                        ? ` · ${customer.phone}`
                                                        : ''}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError message={errors.customer_id} />
                                </div>

                                {/* Paiement */}
                                <fieldset className="grid gap-2">
                                    <legend className="mb-2 text-sm font-medium">
                                        Paiement
                                    </legend>
                                    <div className="grid grid-cols-3 gap-2">
                                        {paymentMethods.map((method) => {
                                            const Icon =
                                                METHOD_ICONS[method.value];
                                            const active =
                                                form.data.payment_method ===
                                                method.value;

                                            return (
                                                <button
                                                    key={method.value}
                                                    type="button"
                                                    onClick={() =>
                                                        form.setData(
                                                            'payment_method',
                                                            method.value,
                                                        )
                                                    }
                                                    aria-pressed={active}
                                                    className={cn(
                                                        'flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-medium transition',
                                                        active
                                                            ? 'border-brand-500 bg-brand-50 text-brand-800 ring-2 ring-brand-500/15 dark:bg-brand-500/15 dark:text-brand-200'
                                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                                                    )}
                                                >
                                                    <Icon className="size-4" />
                                                    {method.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <InputError
                                        message={errors.payment_method}
                                    />

                                    {/* MonCash / NatCash : le numéro de la boutique où envoyer l'argent */}
                                    {isMobileMethod(
                                        form.data.payment_method,
                                    ) && (
                                        <MobilePaymentPanel
                                            method={form.data.payment_method}
                                            amount={total}
                                            reference={
                                                form.data.payment_reference
                                            }
                                            onReferenceChange={(value) =>
                                                form.setData(
                                                    'payment_reference',
                                                    value,
                                                )
                                            }
                                            error={errors.payment_reference}
                                        />
                                    )}
                                </fieldset>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="grid gap-2">
                                        <Label htmlFor="discount">
                                            Remise (HTG)
                                        </Label>
                                        <Input
                                            id="discount"
                                            type="number"
                                            min={0}
                                            value={form.data.discount}
                                            onChange={(event) =>
                                                form.setData(
                                                    'discount',
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="0"
                                        />
                                        <InputError message={errors.discount} />
                                    </div>
                                    {isCredit ? (
                                        <div className="grid gap-2">
                                            <Label htmlFor="amount_paid">
                                                Acompte versé
                                            </Label>
                                            <Input
                                                id="amount_paid"
                                                type="number"
                                                min={0}
                                                max={total}
                                                value={form.data.amount_paid}
                                                onChange={(event) =>
                                                    form.setData(
                                                        'amount_paid',
                                                        event.target.value,
                                                    )
                                                }
                                                placeholder="0"
                                            />
                                            <InputError
                                                message={errors.amount_paid}
                                            />
                                        </div>
                                    ) : (
                                        form.data.payment_method ===
                                            'especes' && (
                                            <div className="grid gap-2">
                                                <Label htmlFor="cash">
                                                    Montant reçu
                                                </Label>
                                                <Input
                                                    id="cash"
                                                    type="number"
                                                    min={0}
                                                    value={cashReceived}
                                                    onChange={(event) =>
                                                        setCashReceived(
                                                            event.target.value,
                                                        )
                                                    }
                                                    placeholder={String(total)}
                                                />
                                            </div>
                                        )
                                    )}
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="notes">
                                        Note (facultatif)
                                    </Label>
                                    <Textarea
                                        id="notes"
                                        rows={2}
                                        value={form.data.notes}
                                        onChange={(event) =>
                                            form.setData(
                                                'notes',
                                                event.target.value,
                                            )
                                        }
                                        className="min-h-14"
                                    />
                                </div>

                                {/* Totaux */}
                                <dl className="space-y-1.5 rounded-xl bg-muted/50 p-4 text-sm">
                                    <div className="flex justify-between">
                                        <dt className="text-muted-foreground">
                                            Sous-total
                                        </dt>
                                        <dd className="tabular-nums">
                                            {formatHTG(subtotal)}
                                        </dd>
                                    </div>
                                    {discount > 0 && (
                                        <div className="flex justify-between">
                                            <dt className="text-muted-foreground">
                                                Remise
                                            </dt>
                                            <dd className="text-rose-600 tabular-nums dark:text-rose-400">
                                                − {formatHTG(discount)}
                                            </dd>
                                        </div>
                                    )}
                                    <div className="flex items-baseline justify-between border-t pt-2">
                                        <dt className="font-medium">Total</dt>
                                        <dd className="text-2xl font-bold tracking-tight tabular-nums">
                                            {formatHTG(total)}
                                        </dd>
                                    </div>
                                    {isCredit && (
                                        <div className="flex justify-between text-amber-700 dark:text-amber-300">
                                            <dt>Reste à payer</dt>
                                            <dd className="font-semibold tabular-nums">
                                                {formatHTG(
                                                    Math.max(
                                                        0,
                                                        total -
                                                            (Number(
                                                                form.data
                                                                    .amount_paid,
                                                            ) || 0),
                                                    ),
                                                )}
                                            </dd>
                                        </div>
                                    )}
                                    {!isCredit &&
                                        form.data.payment_method ===
                                            'especes' &&
                                        cashReceived !== '' && (
                                            <div
                                                className={cn(
                                                    'flex justify-between font-medium',
                                                    change >= 0
                                                        ? 'text-emerald-700 dark:text-emerald-300'
                                                        : 'text-rose-600 dark:text-rose-400',
                                                )}
                                            >
                                                <dt>
                                                    {change >= 0
                                                        ? 'Monnaie à rendre'
                                                        : 'Il manque'}
                                                </dt>
                                                <dd className="tabular-nums">
                                                    {formatHTG(
                                                        Math.abs(change),
                                                    )}
                                                </dd>
                                            </div>
                                        )}
                                </dl>

                                <Button
                                    type="submit"
                                    size="lg"
                                    disabled={
                                        form.processing || lines.length === 0
                                    }
                                    className="h-12 w-full bg-brand-gradient text-base text-white shadow-lg shadow-brand-600/25 hover:opacity-95"
                                >
                                    {isCredit
                                        ? 'Enregistrer la vente à crédit'
                                        : `Encaisser ${formatHTG(total)}`}
                                </Button>
                            </div>
                        </div>
                    </aside>
                </form>
            </div>
        </>
    );
}

SalesCreate.layout = {
    breadcrumbs: [
        { title: 'Ventes', href: SaleController.index() },
        { title: 'Caisse', href: SaleController.create() },
    ],
};
