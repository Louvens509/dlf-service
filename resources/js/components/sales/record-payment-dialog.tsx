import { Form } from '@inertiajs/react';
import { HandCoins } from 'lucide-react';
import { useState } from 'react';
import SalePaymentController from '@/actions/App/Http/Controllers/SalePaymentController';
import InputError from '@/components/input-error';
import { MobileNumbers } from '@/components/mobile-payment';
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
import { formatHTG } from '@/lib/format';
import type { Sale } from '@/types';

/**
 * "Encaisser" : le client rembourse tout ou partie d'une vente à crédit.
 */
export function RecordPaymentDialog({
    sale,
    size = 'sm',
}: {
    sale: Pick<Sale, 'id' | 'number' | 'balance'>;
    size?: 'sm' | 'default';
}) {
    const [open, setOpen] = useState(false);
    const inputId = `payment-${sale.id}`;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size={size} variant="outline">
                    <HandCoins />
                    Encaisser
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader>
                    <DialogTitle>Encaisser un paiement</DialogTitle>
                    <DialogDescription>
                        Vente {sale.number} · reste à payer :{' '}
                        <strong className="text-foreground">
                            {formatHTG(sale.balance)}
                        </strong>
                    </DialogDescription>
                </DialogHeader>

                <Form
                    {...SalePaymentController.store.form(sale.id)}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    resetOnSuccess
                    className="space-y-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor={inputId}>
                                    Montant reçu (HTG)
                                </Label>
                                <Input
                                    id={inputId}
                                    name="amount"
                                    type="number"
                                    inputMode="numeric"
                                    min={1}
                                    max={sale.balance}
                                    step={1}
                                    defaultValue={sale.balance}
                                    required
                                    autoFocus
                                />
                                <InputError message={errors.amount} />
                            </div>
                            <div className="space-y-1 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
                                <p>Le client peut aussi payer par mobile :</p>
                                <MobileNumbers
                                    compact
                                    className="font-medium text-foreground"
                                />
                            </div>
                            <DialogFooter className="gap-2">
                                <DialogClose asChild>
                                    <Button type="button" variant="secondary">
                                        Annuler
                                    </Button>
                                </DialogClose>
                                <Button disabled={processing}>
                                    Enregistrer
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
