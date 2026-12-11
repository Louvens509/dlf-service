export type User = {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    /** Peut accorder ou retirer l'accès aux autres comptes. */
    is_admin: boolean;
    /** Pour un compte qui n'est pas administrateur : vendeur ou client. */
    role: UserRole;
    /** null = le compte attend l'accord de l'administrateur. */
    approved_at: string | null;
    /* @chisel-2fa */
    two_factor_enabled?: boolean;
    /* @end-chisel-2fa */
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type UserRole = 'seller' | 'customer';

/** Ce que la personne connectée peut voir : tout, la caisse, ou son espace client. */
export type UserAccess = 'admin' | UserRole;

export type Auth = {
    user: User;
    access: UserAccess;
};

/* @chisel-passkeys */
export type Passkey = {
    id: number;
    name: string;
    authenticator: string | null;
    created_at_diff: string;
    last_used_at_diff: string | null;
};
/* @end-chisel-passkeys */

/* @chisel-2fa */
export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};
/* @end-chisel-2fa */
