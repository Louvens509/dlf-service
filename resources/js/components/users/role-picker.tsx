import { Check, ShoppingBag, Store } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types';

const ROLES: Record<
    UserRole,
    { label: string; description: string; icon: LucideIcon }
> = {
    customer: {
        label: 'Client',
        description: 'Catalogue, ses achats et ce qu’il doit',
        icon: ShoppingBag,
    },
    seller: {
        label: 'Vendeur',
        description: 'Caisse, ses ventes et les clients',
        icon: Store,
    },
};

export function roleLabel(role: UserRole): string {
    return ROLES[role].label;
}

/**
 * Le choix « Client » ou « Vendeur » au moment d'accepter quelqu'un.
 * Avec `name`, la valeur part avec le formulaire qui l'entoure.
 */
export function RolePicker({
    value,
    onChange,
    name,
    className,
}: {
    value: UserRole;
    onChange: (role: UserRole) => void;
    name?: string;
    className?: string;
}) {
    return (
        <div
            role="radiogroup"
            aria-label="Rôle du compte"
            className={cn('grid grid-cols-2 gap-2', className)}
        >
            {name && <input type="hidden" name={name} value={value} />}
            {(Object.keys(ROLES) as UserRole[]).map((role) => {
                const { label, description, icon: Icon } = ROLES[role];
                const selected = value === role;

                return (
                    <button
                        key={role}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => onChange(role)}
                        className={cn(
                            'relative flex items-start gap-2.5 rounded-xl border p-3 text-left transition outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                            selected
                                ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/15 dark:bg-brand-500/10'
                                : 'bg-card hover:bg-muted/60',
                        )}
                    >
                        <span
                            className={cn(
                                'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg',
                                selected
                                    ? 'bg-brand-gradient text-white'
                                    : 'bg-muted text-muted-foreground',
                            )}
                        >
                            <Icon className="size-4" />
                        </span>
                        <span className="min-w-0">
                            <span
                                className={cn(
                                    'block text-sm font-semibold',
                                    selected &&
                                        'text-brand-800 dark:text-brand-200',
                                )}
                            >
                                {label}
                            </span>
                            <span className="block text-xs leading-snug text-muted-foreground">
                                {description}
                            </span>
                        </span>
                        {selected && (
                            <Check className="absolute top-2 right-2 size-3.5 text-brand-600" />
                        )}
                    </button>
                );
            })}
        </div>
    );
}
