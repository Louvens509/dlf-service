import { Form } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import ProductController from '@/actions/App/Http/Controllers/ProductController';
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
import type { Product } from '@/types';

/**
 * Bouton "Supprimer" + fenêtre de confirmation.
 */
export default function DeleteProductDialog({ product }: { product: Product }) {
    const count = product.variants.length;

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                >
                    <Trash2 />
                    Supprimer
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Supprimer « {product.name} » ?</DialogTitle>
                    <DialogDescription>
                        Le produit et{' '}
                        {count > 1 ? `ses ${count} formats` : 'son format'}{' '}
                        seront supprimés définitivement.
                    </DialogDescription>
                </DialogHeader>

                <Form
                    {...ProductController.destroy.form(product.id)}
                    options={{ preserveScroll: true }}
                >
                    {({ processing }) => (
                        <DialogFooter className="gap-2">
                            <DialogClose asChild>
                                <Button type="button" variant="secondary">
                                    Annuler
                                </Button>
                            </DialogClose>
                            <Button variant="destructive" disabled={processing}>
                                Supprimer
                            </Button>
                        </DialogFooter>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
