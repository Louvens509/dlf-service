import { Form } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { useState } from 'react';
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
import { Textarea } from '@/components/ui/textarea';

type Values = {
    name?: string | null;
    contact_name?: string | null;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    notes?: string | null;
};

/**
 * Fenêtre d'ajout / de modification d'un client ou d'un fournisseur.
 * Les deux ont presque les mêmes champs ; le fournisseur a en plus un "contact".
 */
export function ContactFormDialog({
    kind,
    trigger,
    form,
    values = {},
    onSaved,
}: {
    kind: 'customer' | 'supplier';
    trigger: ReactNode;
    form: {
        action: string;
        method: 'get' | 'post' | 'put' | 'patch' | 'delete';
    };
    values?: Values;
    onSaved?: () => void;
}) {
    const [open, setOpen] = useState(false);
    const editing = Boolean(values.name);
    const noun = kind === 'customer' ? 'client' : 'fournisseur';
    const id = (field: string) => `${kind}-${field}`;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>
                        {editing ? `Modifier le ${noun}` : `Nouveau ${noun}`}
                    </DialogTitle>
                    <DialogDescription>
                        {kind === 'customer'
                            ? 'Seul le nom est obligatoire. Le téléphone aide à relancer un client qui doit de l’argent.'
                            : 'Seul le nom est obligatoire.'}
                    </DialogDescription>
                </DialogHeader>

                <Form
                    {...form}
                    options={{ preserveScroll: true }}
                    onSuccess={() => {
                        setOpen(false);
                        onSaved?.();
                    }}
                    resetOnSuccess={!editing}
                    className="space-y-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor={id('name')}>
                                    {kind === 'customer'
                                        ? 'Nom du client'
                                        : 'Nom du fournisseur'}
                                </Label>
                                <Input
                                    id={id('name')}
                                    name="name"
                                    defaultValue={values.name ?? ''}
                                    required
                                    autoFocus
                                    placeholder={
                                        kind === 'customer'
                                            ? 'Ex. : Marie Joseph'
                                            : 'Ex. : Distribution Caraïbes'
                                    }
                                />
                                <InputError message={errors.name} />
                            </div>

                            {kind === 'supplier' && (
                                <div className="grid gap-2">
                                    <Label htmlFor={id('contact')}>
                                        Personne à contacter
                                    </Label>
                                    <Input
                                        id={id('contact')}
                                        name="contact_name"
                                        defaultValue={values.contact_name ?? ''}
                                    />
                                    <InputError message={errors.contact_name} />
                                </div>
                            )}

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor={id('phone')}>
                                        Téléphone
                                    </Label>
                                    <Input
                                        id={id('phone')}
                                        name="phone"
                                        type="tel"
                                        defaultValue={values.phone ?? ''}
                                        placeholder="+509 37 00 0000"
                                    />
                                    <InputError message={errors.phone} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor={id('email')}>E-mail</Label>
                                    <Input
                                        id={id('email')}
                                        name="email"
                                        type="email"
                                        defaultValue={values.email ?? ''}
                                    />
                                    <InputError message={errors.email} />
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor={id('address')}>Adresse</Label>
                                <Input
                                    id={id('address')}
                                    name="address"
                                    defaultValue={values.address ?? ''}
                                    placeholder="Ex. : Delmas 33"
                                />
                                <InputError message={errors.address} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor={id('notes')}>Notes</Label>
                                <Textarea
                                    id={id('notes')}
                                    name="notes"
                                    rows={2}
                                    defaultValue={values.notes ?? ''}
                                />
                                <InputError message={errors.notes} />
                            </div>

                            <DialogFooter className="gap-2">
                                <DialogClose asChild>
                                    <Button type="button" variant="secondary">
                                        Annuler
                                    </Button>
                                </DialogClose>
                                <Button disabled={processing}>
                                    {editing ? 'Enregistrer' : 'Ajouter'}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
