import { Link } from '@inertiajs/react';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import type { NavItem } from '@/types';

export function NavMain({ items, label }: { items: NavItem[]; label: string }) {
    // "OrParent" : le menu "Produits" reste actif sur /produits/create, /produits/3/edit...
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <SidebarGroup className="px-2 py-1">
            <SidebarGroupLabel>{label}</SidebarGroupLabel>
            <SidebarMenu>
                {items.map((item) => (
                    <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                            asChild
                            isActive={
                                item.isActive ?? isCurrentOrParentUrl(item.href)
                            }
                            tooltip={{ children: item.title }}
                            // Menu blanc : gris au repos, cuivre pour la page ouverte.
                            className="text-sidebar-foreground hover:bg-zinc-100 hover:text-zinc-900 data-[active=true]:bg-brand-50 data-[active=true]:font-semibold data-[active=true]:text-brand-800 data-[active=true]:shadow-[inset_3px_0_0_var(--color-brand-500)] dark:hover:bg-white/5 dark:hover:text-white dark:data-[active=true]:bg-brand-500/15 dark:data-[active=true]:text-brand-200 [&>svg]:text-zinc-400 hover:[&>svg]:text-zinc-600 data-[active=true]:[&>svg]:text-brand-600 dark:data-[active=true]:[&>svg]:text-brand-300"
                        >
                            <Link href={item.href} prefetch>
                                {item.icon && <item.icon />}
                                <span>{item.title}</span>
                            </Link>
                        </SidebarMenuButton>
                        {item.badge !== undefined && item.badge > 0 && (
                            <SidebarMenuBadge className="rounded-full bg-amber-400 px-1.5 text-[11px] font-semibold text-amber-950 peer-hover/menu-button:text-amber-950 peer-data-[active=true]/menu-button:text-amber-950">
                                {item.badge}
                            </SidebarMenuBadge>
                        )}
                    </SidebarMenuItem>
                ))}
            </SidebarMenu>
        </SidebarGroup>
    );
}
