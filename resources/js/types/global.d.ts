import type { Auth } from '@/types/auth';
import type { Shop } from '@/types/business';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Auth;
            sidebarOpen: boolean;
            /** Demandes d'accès en attente (0 si on n'est pas administrateur). */
            pendingUsers: number;
            shop: Shop;
            [key: string]: unknown;
        };
    }
}
