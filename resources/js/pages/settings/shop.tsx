import { Form, Head } from '@inertiajs/react';
import { Smartphone } from 'lucide-react';
import ShopController from '@/actions/App/Http/Controllers/Settings/ShopController';
import AppLogoMark from '@/components/app-logo-mark';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { Shop } from '@/types';

/**
 * Les informations de la boutique, imprimées en haut et en bas des reçus.
 */
export default function ShopSettings({ shop }: { shop: Shop }) {
    return (
        <>
            <Head title="Ma boutique" />

            <h1 className="sr-only">Ma boutique</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Ma boutique"
                    description="Ces informations apparaissent sur les reçus remis aux clients."
                />

                <Form
                    {...ShopController.update.form()}
                    options={{ preserveScroll: true }}
                    className="space-y-5"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor="shop-name">
                                        Nom de la boutique
                                    </Label>
                                    <Input
                                        id="shop-name"
                                        name="name"
                                        defaultValue={shop.name}
                                        required
                                    />
                                    <InputError message={errors.name} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="shop-slogan">Slogan</Label>
                                    <Input
                                        id="shop-slogan"
                                        name="slogan"
                                        defaultValue={shop.slogan ?? ''}
                                    />
                                    <InputError message={errors.slogan} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="shop-phone">
                                        Téléphone
                                    </Label>
                                    <Input
                                        id="shop-phone"
                                        name="phone"
                                        type="tel"
                                        defaultValue={shop.phone ?? ''}
                                        placeholder="+509 …"
                                    />
                                    <InputError message={errors.phone} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="shop-email">E-mail</Label>
                                    <Input
                                        id="shop-email"
                                        name="email"
                                        type="email"
                                        defaultValue={shop.email ?? ''}
                                    />
                                    <InputError message={errors.email} />
                                </div>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="shop-address">Adresse</Label>
                                <Input
                                    id="shop-address"
                                    name="address"
                                    defaultValue={shop.address ?? ''}
                                />
                                <InputError message={errors.address} />
                            </div>
                            <fieldset className="grid gap-4 rounded-xl border bg-muted/30 p-4 sm:grid-cols-2">
                                <legend className="flex items-center gap-2 px-1 text-sm font-medium">
                                    <Smartphone className="size-4 text-primary" />
                                    Paiement mobile
                                </legend>
                                <p className="text-sm text-muted-foreground sm:col-span-2">
                                    Les clients envoient leur paiement à ces
                                    numéros. Ils s'affichent à la caisse, sur
                                    les reçus et sur la page d'accueil.
                                </p>
                                <div className="grid gap-2">
                                    <Label htmlFor="shop-moncash">
                                        Numéro MonCash
                                    </Label>
                                    <Input
                                        id="shop-moncash"
                                        name="moncash_number"
                                        type="tel"
                                        inputMode="numeric"
                                        defaultValue={shop.moncash_number ?? ''}
                                        placeholder="3X XX XX XX"
                                    />
                                    <InputError
                                        message={errors.moncash_number}
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="shop-natcash">
                                        Numéro NatCash
                                    </Label>
                                    <Input
                                        id="shop-natcash"
                                        name="natcash_number"
                                        type="tel"
                                        inputMode="numeric"
                                        defaultValue={shop.natcash_number ?? ''}
                                        placeholder="3X XX XX XX"
                                    />
                                    <InputError
                                        message={errors.natcash_number}
                                    />
                                </div>
                            </fieldset>
                            <div className="grid gap-2">
                                <Label htmlFor="shop-footer">
                                    Message en bas du reçu
                                </Label>
                                <Textarea
                                    id="shop-footer"
                                    name="receipt_footer"
                                    rows={2}
                                    defaultValue={shop.receipt_footer ?? ''}
                                />
                                <InputError message={errors.receipt_footer} />
                            </div>
                            <Button disabled={processing}>Enregistrer</Button>
                        </>
                    )}
                </Form>

                {/* Aperçu de l'en-tête du reçu */}
                <div className="rounded-2xl border border-dashed p-5">
                    <p className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Aperçu du reçu
                    </p>
                    <div className="flex flex-col items-center gap-1.5 text-center">
                        <AppLogoMark className="size-10" />
                        <p className="font-bold">{shop.name}</p>
                        {shop.slogan && (
                            <p className="text-sm text-muted-foreground">
                                {shop.slogan}
                            </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                            {[shop.address, shop.phone, shop.email]
                                .filter(Boolean)
                                .join(' · ')}
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}

ShopSettings.layout = {
    breadcrumbs: [{ title: 'Ma boutique', href: ShopController.edit() }],
};
