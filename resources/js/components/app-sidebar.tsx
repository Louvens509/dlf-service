import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    History,
    Home,
    LayoutGrid,
    LogOut,
    Package,
    Receipt,
    ShoppingBag,
    ShoppingCart,
    Store,
    Truck,
    UserCog,
    Users,
    Wallet,
    Warehouse,
} from 'lucide-react';
import ClientAreaController from '@/actions/App/Http/Controllers/ClientAreaController';
import CustomerController from '@/actions/App/Http/Controllers/CustomerController';
import ExpenseController from '@/actions/App/Http/Controllers/ExpenseController';
import ProductController from '@/actions/App/Http/Controllers/ProductController';
import PurchaseController from '@/actions/App/Http/Controllers/PurchaseController';
import ReportController from '@/actions/App/Http/Controllers/ReportController';
import SaleController from '@/actions/App/Http/Controllers/SaleController';
import ShopController from '@/actions/App/Http/Controllers/Settings/ShopController';
import StockMovementController from '@/actions/App/Http/Controllers/StockMovementController';
import SupplierController from '@/actions/App/Http/Controllers/SupplierController';
import UserController from '@/actions/App/Http/Controllers/UserController';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useAccess } from '@/hooks/use-access';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { dashboard, logout } from '@/routes';
import type { NavItem } from '@/types';

// Le menu de gauche, rangé par grands domaines.
const sellingItems: NavItem[] = [
    { title: 'Tableau de bord', href: dashboard(), icon: LayoutGrid },
    { title: 'Caisse', href: SaleController.create(), icon: ShoppingCart },
    { title: 'Ventes', href: SaleController.index(), icon: Receipt },
    { title: 'Clients', href: CustomerController.index(), icon: Users },
];

const stockItems: NavItem[] = [
    { title: 'Produits', href: ProductController.index(), icon: Package },
    {
        title: 'Approvisionnements',
        href: PurchaseController.index(),
        icon: Warehouse,
    },
    { title: 'Fournisseurs', href: SupplierController.index(), icon: Truck },
    {
        title: 'Mouvements de stock',
        href: StockMovementController.index(),
        icon: History,
    },
];

const managementItems: NavItem[] = [
    { title: 'Dépenses', href: ExpenseController.index(), icon: Wallet },
    { title: 'Rapports', href: ReportController.index(), icon: BarChart3 },
    { title: 'Ma boutique', href: ShopController.edit(), icon: Store },
];

// Un client ne voit que son espace.
const clientItems: NavItem[] = [
    { title: 'Mon espace', href: ClientAreaController.home(), icon: Home },
    {
        title: 'Catalogue',
        href: ClientAreaController.catalogue(),
        icon: ShoppingBag,
    },
];

export function AppSidebar() {
    const { isCurrentUrl } = useCurrentUrl();
    const cleanup = useMobileNavigation();
    const { pendingUsers } = usePage().props;
    const { isAdmin, isCustomer } = useAccess();

    // « Utilisateurs » n'apparaît que pour l'administrateur, avec le nombre de demandes en attente.
    const management: NavItem[] = [
        ...managementItems,
        {
            title: 'Utilisateurs',
            href: UserController.index(),
            icon: UserCog,
            badge: pendingUsers,
        },
    ];

    // "Ventes" ne doit pas s'allumer quand on est sur la caisse (/ventes/create).
    // Le vendeur voit « Mes ventes » : seulement celles qu'il a faites.
    const selling = sellingItems.map((item) => {
        if (item.title !== 'Ventes') {
            return item;
        }

        return {
            ...item,
            title: isAdmin ? 'Ventes' : 'Mes ventes',
            ...(isCurrentUrl(SaleController.create())
                ? { isActive: false }
                : {}),
        };
    });

    return (
        // La barre latérale est blanche (gris en mode sombre), l'accent cuivre marque la page ouverte.
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {isCustomer ? (
                    <NavMain label="Espace client" items={clientItems} />
                ) : (
                    <>
                        <NavMain label="Vendre" items={selling} />
                        {/* Le vendeur consulte les produits, sans achats ni fournisseurs. */}
                        <NavMain
                            label="Stock"
                            items={
                                isAdmin ? stockItems : stockItems.slice(0, 1)
                            }
                        />
                        {isAdmin && (
                            <NavMain label="Gestion" items={management} />
                        )}
                    </>
                )}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            tooltip={{ children: 'Se déconnecter' }}
                            className="text-muted-foreground hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-300"
                        >
                            <Link
                                href={logout()}
                                as="button"
                                onClick={() => {
                                    cleanup();
                                    router.flushAll();
                                }}
                                data-test="sidebar-logout-button"
                            >
                                <LogOut />
                                <span>Se déconnecter</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}
