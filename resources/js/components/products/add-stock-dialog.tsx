import { Form } from '@inertiajs/react';
import { ArrowDownLeft, ArrowUpRight, PackagePlus } from 'lucide-react';
import { useState } from 'react';
import StockController from '@/actions/App/Http/Controllers/StockController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { Product, ProductVariant } from '@/types';

/**
 * Petite fenêtre "Stock" pour un format :
 * - Entrée : on vient de recevoir 10 gallons ;
 * - Sortie : casse, perte, usage interne.
 * Chaque mouvement est inscrit dans le journal des mouvements de stock.
 */
export default function AddStockDialog({
    product,
    variant,
}: {
    product: Product;
    variant: ProductVariant;
}) {
    const [open, setOpen] = useState(false);
    const [direction, setDirection] = useState<'in' | 'out'>('in');
    const inputId = `quantity-${variant.id}`;

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                setDirection('in');
            }}
        >
            <DialogTrigger asChild>
                <Button variant="ghost" size="sm">
                    <PackagePlus />
                    Stock
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle>Mouvement de stock</DialogTitle>
                    <DialogDescription>
                        {product.name} ({variant.name}). Stock actuel :{' '}
                        <strong className="text-foreground">
                            {variant.stock}
                        </strong>
                        .
                    </DialogDescription>
                </DialogHeader>

                <Form
                    {...StockController.store.form(variant.id)}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    resetOnSuccess
                    className="space-y-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <input
                                type="hidden"
                                name="direction"
                                value={direction}
                            />
                            <div
                                className="grid grid-cols-2 gap-2"
                                role="radiogroup"
                                aria-label="Sens du mouvement"
                            >
                                <DirectionButton
                                    active={direction === 'in'}
                                    onClick={() => setDirection('in')}
                                    icon={<ArrowDownLeft />}
                                    label="Entrée"
                                    hint="Livraison reçue"
                                    tone="emerald"
                                />
                                <DirectionButton
                                    active={direction === 'out'}
                                    onClick={() => setDirection('out')}
                                    icon={<ArrowUpRight />}
                                    label="Sortie"
                                    hint="Casse, perte…"
                                    tone="rose"
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor={inputId}>
                                    {direction === 'in'
                                        ? 'Quantité reçue'
                                        : 'Quantité retirée'}
                                </Label>
                                <Input
                                    id={inputId}
                                    name="quantity"
                                    type="number"
                                    inputMode="numeric"
                                    min={1}
                                    max={
                                        direction === 'out'
                                            ? variant.stock
                                            : undefined
                                    }
                                    step={1}
                                    required
                                    autoFocus
                                />
                                <InputError message={errors.quantity} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor={`note-${variant.id}`}>
                                    Motif (facultatif)
                                </Label>
                                <Input
                                    id={`note-${variant.id}`}
                                    name="note"
                                    placeholder={
                                        direction === 'in'
                                            ? 'Ex. : livraison du marché'
                                            : 'Ex. : flacon cassé'
                                    }
                                />
                                <InputError message={errors.note} />
                            </div>

                            <DialogFooter className="gap-2">
                                <DialogClose asChild>
                                    <Button type="button" variant="secondary">
                                        Annuler
                                    </Button>
                                </DialogClose>
                                <Button
                                    disabled={processing}
                                    variant={
                                        direction === 'out'
                                            ? 'destructive'
                                            : 'default'
                                    }
                                >
                                    {direction === 'in'
                                        ? 'Ajouter au stock'
                                        : 'Retirer du stock'}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}

function DirectionButton({
    active,
    onClick,
    icon,
    label,
    hint,
    tone,
}: {
    active: boolean;
    onClick: () => void;
    icon: React.ReactNode;
    label: string;
    hint: string;
    tone: 'emerald' | 'rose';
}) {
    return (
        <button
            type="button"
            role="radio"
            aria-checked={active}
            onClick={onClick}
            className={cn(
                'flex items-center gap-2 rounded-xl border p-3 text-left text-sm transition [&_svg]:size-4',
                active &&
                    tone === 'emerald' &&
                    'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200',
                active &&
                    tone === 'rose' &&
                    'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-500/10 dark:text-rose-200',
                !active && 'text-muted-foreground hover:bg-muted',
            )}
        >
            {icon}
            <span>
                <span className="block font-medium">{label}</span>
                <span className="block text-xs opacity-80">{hint}</span>
            </span>
        </button>
    );
}
