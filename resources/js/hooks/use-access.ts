import { usePage } from '@inertiajs/react';
import type { UserAccess } from '@/types';

/**
 * Ce que la personne connectée a le droit de voir :
 * l'administrateur voit tout, le vendeur la caisse, le client son espace.
 */
export function useAccess() {
    const { auth } = usePage().props;
    const access: UserAccess = auth.access ?? 'customer';

    return {
        access,
        isAdmin: access === 'admin',
        isSeller: access === 'seller',
        isCustomer: access === 'customer',
        /** Administrateur ou vendeur : quelqu'un qui travaille à la boutique. */
        isStaff: access !== 'customer',
    };
}
