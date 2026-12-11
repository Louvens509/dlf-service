import { Link, router } from '@inertiajs/react';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { cn } from '@/lib/utils';
import { logout } from '@/routes';

/**
 * Bouton "Se déconnecter" toujours visible (barre du haut, menu, accueil).
 * La déconnexion est une requête POST (protégée contre les attaques CSRF).
 */
export function LogoutButton({
    className,
    compact = false,
    variant = 'outline',
}: {
    className?: string;
    /** Sur petit écran : seulement l'icône. */
    compact?: boolean;
    variant?: 'outline' | 'ghost' | 'default';
}) {
    const cleanup = useMobileNavigation();

    return (
        <Button
            variant={variant}
            size="sm"
            asChild
            className={cn(
                'text-muted-foreground hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:hover:border-red-500/30 dark:hover:bg-red-500/10 dark:hover:text-red-300',
                className,
            )}
        >
            <Link
                href={logout()}
                as="button"
                onClick={() => {
                    cleanup();
                    router.flushAll();
                }}
                aria-label="Se déconnecter"
            >
                <LogOut />
                <span className={cn(compact && 'hidden sm:inline')}>
                    Se déconnecter
                </span>
            </Link>
        </Button>
    );
}
