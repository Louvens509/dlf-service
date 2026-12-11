import { Link } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import ShopController from '@/actions/App/Http/Controllers/Settings/ShopController';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useAccess } from '@/hooks/use-access';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { NavItem } from '@/types';

const sidebarNavItems: NavItem[] = [
    {
        title: 'Profil',
        href: edit(),
        icon: null,
    },
    {
        title: 'Sécurité',
        href: editSecurity(),
        icon: null,
    },
    {
        title: 'Apparence',
        href: editAppearance(),
        icon: null,
    },
];

// Les informations de la boutique (reçus, numéros MonCash / NatCash) : administrateur seulement.
const shopNavItem: NavItem = {
    title: 'Ma boutique',
    href: ShopController.edit(),
    icon: null,
};

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const { isAdmin } = useAccess();
    const navItems = isAdmin
        ? [...sidebarNavItems, shopNavItem]
        : sidebarNavItems;

    return (
        <div className="px-4 py-6">
            <Heading
                title="Paramètres"
                description={
                    isAdmin
                        ? 'Gère ton profil, ton compte et les informations de ta boutique'
                        : 'Gère ton profil et la sécurité de ton compte'
                }
            />

            <div className="flex flex-col lg:flex-row lg:space-x-12">
                <aside className="w-full max-w-xl lg:w-48">
                    <nav
                        className="flex flex-col space-y-1 space-x-0"
                        aria-label="Paramètres"
                    >
                        {navItems.map((item, index) => (
                            <Button
                                key={`${toUrl(item.href)}-${index}`}
                                size="sm"
                                variant="ghost"
                                asChild
                                className={cn('w-full justify-start', {
                                    'bg-muted': isCurrentOrParentUrl(item.href),
                                })}
                            >
                                <Link href={item.href}>
                                    {item.icon && (
                                        <item.icon className="h-4 w-4" />
                                    )}
                                    {item.title}
                                </Link>
                            </Button>
                        ))}
                    </nav>
                </aside>

                <Separator className="my-6 lg:hidden" />

                <div className="flex-1 md:max-w-2xl">
                    <section className="max-w-xl space-y-12">
                        {children}
                    </section>
                </div>
            </div>
        </div>
    );
}
