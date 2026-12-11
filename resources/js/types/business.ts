// La "forme" des données des modules Ventes, Clients, Fournisseurs, Stock, Dépenses.
import type { UserAccess, UserRole } from './auth';

export type Option<T extends string = string> = {
    value: T;
    label: string;
};

/** Une page de résultats renvoyée par Laravel (->paginate()). */
export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    from: number | null;
    to: number | null;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
    links: { url: string | null; label: string; active: boolean }[];
};

export type PaymentMethod =
    | 'especes'
    | 'moncash'
    | 'natcash'
    | 'carte'
    | 'virement'
    | 'credit';

export type Customer = {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    address: string | null;
    notes: string | null;
};

export type CustomerRow = Customer & {
    sales_count: number;
    total_spent: number;
    balance: number;
    last_sale_at: string | null;
};

export type Supplier = {
    id: number;
    name: string;
    contact_name: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
    notes: string | null;
};

export type SupplierRow = Supplier & {
    purchases_count: number;
    total_purchased: number;
    last_purchase_at: string | null;
};

export type UserRef = { id: number; name: string };

export type SaleItem = {
    id: number;
    product_variant_id: number | null;
    product_name: string;
    variant_name: string;
    quantity: number;
    unit_price: number;
    total: number;
};

export type Sale = {
    id: number;
    number: string;
    customer_id: number | null;
    subtotal: number;
    discount: number;
    total: number;
    amount_paid: number;
    balance: number;
    payment_method: PaymentMethod;
    /** N° de transaction MonCash / NatCash / carte / virement. */
    payment_reference: string | null;
    sold_at: string;
    notes: string | null;
    customer?: Pick<Customer, 'id' | 'name'> | Customer | null;
    user?: UserRef | null;
    items?: SaleItem[];
    items_count?: number;
};

export type PurchaseItem = {
    id: number;
    product_variant_id: number | null;
    product_name: string;
    variant_name: string;
    quantity: number;
    unit_cost: number;
    total: number;
};

export type Purchase = {
    id: number;
    number: string;
    supplier_id: number | null;
    total: number;
    purchased_at: string;
    notes: string | null;
    supplier?: Pick<Supplier, 'id' | 'name'> | Supplier | null;
    user?: UserRef | null;
    items?: PurchaseItem[];
    items_count?: number;
    units?: number | string | null;
};

export type StockMovementType =
    | 'initial'
    | 'entree'
    | 'sortie'
    | 'vente'
    | 'achat'
    | 'annulation'
    | 'ajustement';

export type StockMovement = {
    id: number;
    product_variant_id: number | null;
    product_name: string;
    variant_name: string;
    type: StockMovementType;
    quantity: number;
    stock_after: number;
    reference: string | null;
    note: string | null;
    created_at: string;
    user?: UserRef | null;
};

export type ExpenseCategory =
    | 'loyer'
    | 'electricite'
    | 'transport'
    | 'salaires'
    | 'emballage'
    | 'publicite'
    | 'entretien'
    | 'autre';

export type Expense = {
    id: number;
    category: ExpenseCategory;
    description: string;
    amount: number;
    payment_method: PaymentMethod;
    spent_on: string;
    user?: UserRef | null;
};

/** Un format vendable, tel que la caisse le reçoit. */
export type CatalogueVariant = {
    id: number;
    product: string;
    name: string;
    category: string;
    price: number;
    /** Prix d'achat : envoyé seulement à l'administrateur. */
    cost?: number;
    stock: number;
    low_stock_threshold: number;
};

export type Shop = {
    name: string;
    slogan: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
    receipt_footer: string | null;
    moncash_number: string | null;
    natcash_number: string | null;
};

/** Un compte vu par l'administrateur (page « Utilisateurs »). */
export type ManagedUser = {
    id: number;
    name: string;
    email: string;
    is_admin: boolean;
    role: UserRole;
    access: UserAccess;
    approved_at: string | null;
    created_at: string | null;
    is_me: boolean;
};

export type RoleOption = { value: UserRole; label: string };

// ── Statistiques (tableau de bord et rapports) ──

export type SalesTotals = {
    revenue: number;
    cost: number;
    profit: number;
    expenses: number;
    net: number;
    count: number;
    average: number;
    units: number;
    discount: number;
};

export type SeriesPoint = {
    date: string;
    label: string;
    revenue: number;
    profit: number;
    count: number;
};

export type TopProduct = {
    product: string;
    variant: string;
    quantity: number;
    revenue: number;
    profit: number;
};

export type CategoryBreakdown = {
    category: string;
    label: string;
    revenue: number;
    quantity: number;
};

export type PaymentBreakdown = {
    method: PaymentMethod;
    label: string;
    count: number;
    total: number;
};
