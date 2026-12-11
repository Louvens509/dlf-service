const numberFormat = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
});

const compactFormat = new Intl.NumberFormat('fr-FR', {
    notation: 'compact',
    maximumFractionDigits: 1,
});

/**
 * Le format français sépare les milliers par une espace fine (U+202F) que la
 * police de l'app n'affiche pas : on la remplace par une espace insécable normale.
 */
function withVisibleSpaces(text: string): string {
    return text.replace(/ /g, ' ');
}

/**
 * Affiche un montant en gourdes : 1250 => "1 250 HTG"
 */
export function formatHTG(amount: number): string {
    return `${withVisibleSpaces(numberFormat.format(amount))} HTG`;
}

/**
 * Affiche un nombre entier lisible : 12345 => "12 345"
 */
export function formatNumber(value: number): string {
    return withVisibleSpaces(numberFormat.format(value));
}

/**
 * Un montant sans l'unité, pour les tableaux : 1250 => "1 250"
 */
export function formatAmount(amount: number): string {
    return formatNumber(amount);
}

/**
 * Évolution en pourcentage entre deux valeurs : (120, 100) => +20.
 * null quand la comparaison n'a pas de sens (rien la période d'avant).
 */
export function percentChange(
    current: number,
    previous: number,
): number | null {
    if (previous === 0) {
        return null;
    }

    return Math.round(((current - previous) / Math.abs(previous)) * 100);
}

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
});

const dateTimeFormat = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
});

const timeFormat = new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
});

/**
 * Les dates arrivent de Laravel au format ISO ("2026-12-08T14:30:00-05:00")
 * ou "2026-12-08" / "2026-12-08 14:30:00".
 */
function toDate(value: string): Date {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        // Une date seule est lue à midi pour éviter les décalages de fuseau.
        return new Date(`${value}T12:00:00`);
    }

    return new Date(value.replace(' ', 'T'));
}

/** "8 déc. 2026" */
export function formatDate(value: string | null | undefined): string {
    return value ? dateFormat.format(toDate(value)) : '—';
}

/** "8 déc. 2026, 14:30" */
export function formatDateTime(value: string | null | undefined): string {
    return value ? dateTimeFormat.format(toDate(value)) : '—';
}

/** "Aujourd'hui, 14:30", "Hier, 09:10" ou "3 déc. 2026, 14:30" */
export function formatRelativeDateTime(
    value: string | null | undefined,
): string {
    if (!value) {
        return '—';
    }

    const date = toDate(value);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
        return `Aujourd'hui, ${timeFormat.format(date)}`;
    }

    if (date.toDateString() === yesterday.toDateString()) {
        return `Hier, ${timeFormat.format(date)}`;
    }

    return dateTimeFormat.format(date);
}

/** La date du jour au format des champs <input type="date"> : "2026-12-08" */
export function todayInputValue(): string {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');

    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Un numéro haïtien à 8 chiffres, lisible : "36358878" => "3635 8878".
 * Les autres formats sont rendus tels quels.
 */
export function formatPhone(value: string | null | undefined): string {
    if (!value) {
        return '';
    }

    const digits = value.replace(/\D/g, '');

    return digits.length === 8
        ? `${digits.slice(0, 4)} ${digits.slice(4)}`
        : value;
}

/**
 * Version courte pour les grands montants : 2450000 => "2,5 M HTG"
 */
export function formatCompactHTG(amount: number): string {
    return Math.abs(amount) >= 1_000_000
        ? `${withVisibleSpaces(compactFormat.format(amount))} HTG`
        : formatHTG(amount);
}
