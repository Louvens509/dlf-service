import { Link, usePage } from '@inertiajs/react';
import { Plus, ShoppingBag } from 'lucide-react';
import ClientAreaController from '@/actions/App/Http/Controllers/ClientAreaController';
import SaleController from '@/actions/App/Http/Controllers/SaleController';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { LogoutButton } from '@/components/logout-button';
import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { UserInfo } from '@/components/user-info';
import { useAccess } from '@/hooks/use-access';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { auth } = usePage().props;
    const { isCustomer } = useAccess();

    return (
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-sidebar-border/50 bg-background/80 px-4 backdrop-blur transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:rounded-t-xl md:px-4 print:hidden">
            <div className="flex min-w-0 items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>

            <div className="flex shrink-0 items-center gap-2">
                {/* Raccourci vers la caisse (équipe) ou le catalogue (client) */}
                <Button
                    size="sm"
                    asChild
                    className="bg-brand-gradient text-white shadow-sm shadow-brand-600/25 hover:opacity-90"
                >
                    {isCustomer ? (
                        <Link href={ClientAreaController.catalogue()} prefetch>
                            <ShoppingBag />
                            <span className="hidden sm:inline">Catalogue</span>
                        </Link>
                    ) : (
                        <Link href={SaleController.create()} prefetch>
                            <Plus />
                            <span className="hidden sm:inline">
                                Nouvelle vente
                            </span>
                        </Link>
                    )}
                </Button>

                {auth.user && (
                    <div className="hidden items-center gap-2 border-l pl-3 text-sm lg:flex">
                        <UserInfo user={auth.user} />
                    </div>
                )}

                <LogoutButton compact />
            </div>
        </header>
    );
}
