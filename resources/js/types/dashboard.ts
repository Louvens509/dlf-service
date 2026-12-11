import type {
    PaymentBreakdown,
    Sale,
    SalesTotals,
    SeriesPoint,
    TopProduct,
} from './business';

// Les données du tableau de bord envoyées par DashboardController.

export type DashboardSales = {
    today: SalesTotals;
    yesterday: SalesTotals;
    month: SalesTotals;
    lastMonth: SalesTotals;
    receivable: number;
    debtors: number;
};

export type DashboardStock = {
    products: number;
    variants: number;
    units: number;
    value: number;
    retailValue: number;
    lowStock: number;
    outOfStock: number;
};

export type LowStockItem = {
    id: number;
    product: string;
    variant: string;
    stock: number;
    threshold: number;
};

export type Infrastructure = {
    hostname: string;
    inDocker: boolean;
    environment: string;
    php: string;
    laravel: string;
    database: {
        driver: string;
        host: string;
        version: string | null;
    };
    cache: string;
    session: string;
};

export type DashboardProps = {
    sales: DashboardSales;
    stock: DashboardStock;
    series: SeriesPoint[];
    topProducts: TopProduct[];
    paymentMethods: PaymentBreakdown[];
    recentSales: Sale[];
    lowStock: LowStockItem[];
    infrastructure: Infrastructure | null;
};
