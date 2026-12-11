import { Form, Head } from '@inertiajs/react';
import { Pencil, Plus, ReceiptText, Trash2, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import ExpenseController from '@/actions/App/Http/Controllers/ExpenseController';
import { PaymentBadge } from '@/components/business-badges';
import { BarList } from '@/components/charts/bar-list';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable, Td, Th } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { applyFilters, FilterBar, FilterSelect } from '@/components/filters';
import InputError from '@/components/input-error';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { Panel } from '@/components/panel';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    formatDate,
    formatHTG,
    formatNumber,
    todayInputValue,
} from '@/lib/format';
import type {
    Expense,
    ExpenseCategory,
    Option,
    Paginated,
    PaymentMethod,
} from '@/types';

type Filters = { periode: string; categorie: string | null };

type Props = {
    expenses: Paginated<Expense>;
    summary: {
        total: number;
        count: number;
        byCategory: {
            category: ExpenseCategory;
            label: string;
            total: number;
            count: number;
        }[];
    };
    filters: Filters;
    periods: Option[];
    categories: Option<ExpenseCategory>[];
    paymentMethods: Option<PaymentMethod>[];
};

export default function ExpensesIndex({
    expenses,
    summary,
    filters,
    periods,
    categories,
    paymentMethods,
}: Props) {
    const filter = (changes: Partial<Filters>) =>
        applyFilters(filters, changes);
    const labels = Object.fromEntries(
        categories.map((c) => [c.value, c.label]),
    );
    const periodLabel =
        periods.find((p) => p.value === filters.periode)?.label.toLowerCase() ??
        '';
    const biggest = summary.byCategory[0];

    const addButton = (
        <ExpenseDialog
            categories={categories}
            paymentMethods={paymentMethods}
            trigger={
                <Button>
                    <Plus />
                    Nouvelle dépense
                </Button>
            }
        />
    );

    return (
        <>
            <Head title="Dépenses" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Dépenses"
                    description="Loyer, transport, électricité… Elles sont retirées du bénéfice pour calculer le bénéfice net."
                    icon={Wallet}
                    actions={addButton}
                />

                <div className="grid gap-4 sm:grid-cols-3">
                    <StatCard
                        label="Total des dépenses"
                        value={formatHTG(summary.total)}
                        hint={periodLabel}
                        icon={Wallet}
                        tone="rose"
                    />
                    <StatCard
                        label="Nombre de dépenses"
                        value={formatNumber(summary.count)}
                        hint={periodLabel}
                        icon={ReceiptText}
                        tone="sky"
                    />
                    <StatCard
                        label="Poste le plus important"
                        value={biggest ? biggest.label : '—'}
                        hint={biggest ? formatHTG(biggest.total) : undefined}
                        icon={ReceiptText}
                        tone="sky"
                    />
                </div>

                <FilterBar>
                    <FilterSelect
                        label="Catégorie"
                        value={filters.categorie}
                        options={categories}
                        allLabel="Toutes les catégories"
                        onChange={(categorie) => filter({ categorie })}
                        className="sm:flex-1"
                    />
                    <FilterSelect
                        label="Période"
                        value={filters.periode}
                        options={periods}
                        onChange={(periode) =>
                            filter({ periode: periode ?? 'all' })
                        }
                    />
                </FilterBar>

                <div className="grid items-start gap-6 lg:grid-cols-3">
                    <div className="space-y-3 lg:col-span-2">
                        {expenses.data.length === 0 ? (
                            <EmptyState
                                icon={Wallet}
                                title="Aucune dépense sur cette période"
                                description="Note tes frais pour connaître ton vrai bénéfice."
                                action={addButton}
                            />
                        ) : (
                            <>
                                <DataTable
                                    head={
                                        <>
                                            <Th>Dépense</Th>
                                            <Th className="hidden sm:table-cell">
                                                Date
                                            </Th>
                                            <Th align="right">Montant</Th>
                                            <Th align="right">
                                                <span className="sr-only">
                                                    Actions
                                                </span>
                                            </Th>
                                        </>
                                    }
                                >
                                    {expenses.data.map((expense) => (
                                        <tr
                                            key={expense.id}
                                            className="transition hover:bg-muted/40"
                                        >
                                            <Td>
                                                <span className="font-medium">
                                                    {expense.description}
                                                </span>
                                                <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                                    {labels[expense.category]}
                                                    <PaymentBadge
                                                        method={
                                                            expense.payment_method
                                                        }
                                                    />
                                                </span>
                                            </Td>
                                            <Td className="hidden whitespace-nowrap text-muted-foreground sm:table-cell">
                                                {formatDate(expense.spent_on)}
                                            </Td>
                                            <Td
                                                align="right"
                                                className="font-semibold"
                                            >
                                                {formatHTG(expense.amount)}
                                            </Td>
                                            <Td align="right">
                                                <div className="flex justify-end gap-1">
                                                    <ExpenseDialog
                                                        expense={expense}
                                                        categories={categories}
                                                        paymentMethods={
                                                            paymentMethods
                                                        }
                                                        trigger={
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="size-8"
                                                                aria-label="Modifier"
                                                            >
                                                                <Pencil />
                                                            </Button>
                                                        }
                                                    />
                                                    <ConfirmDialog
                                                        title="Supprimer cette dépense ?"
                                                        description={`${expense.description} · ${formatHTG(expense.amount)}`}
                                                        form={ExpenseController.destroy.form(
                                                            expense.id,
                                                        )}
                                                        trigger={
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="size-8 text-muted-foreground hover:text-destructive"
                                                                aria-label="Supprimer"
                                                            >
                                                                <Trash2 />
                                                            </Button>
                                                        }
                                                    />
                                                </div>
                                            </Td>
                                        </tr>
                                    ))}
                                </DataTable>
                                <Pagination page={expenses} noun="dépenses" />
                            </>
                        )}
                    </div>

                    <Panel title="Par catégorie" description={periodLabel}>
                        {summary.byCategory.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Rien à afficher.
                            </p>
                        ) : (
                            <BarList
                                barClassName="bg-rose-100/80 dark:bg-rose-500/15"
                                items={summary.byCategory.map((row) => ({
                                    key: row.category,
                                    label: row.label,
                                    sublabel: `${row.count} dépense${row.count > 1 ? 's' : ''}`,
                                    value: row.total,
                                    display: formatHTG(row.total),
                                }))}
                            />
                        )}
                    </Panel>
                </div>
            </div>
        </>
    );
}

ExpensesIndex.layout = {
    breadcrumbs: [{ title: 'Dépenses', href: ExpenseController.index() }],
};

function ExpenseDialog({
    expense,
    categories,
    paymentMethods,
    trigger,
}: {
    expense?: Expense;
    categories: Option<ExpenseCategory>[];
    paymentMethods: Option<PaymentMethod>[];
    trigger: ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const prefix = expense ? `expense-${expense.id}` : 'expense-new';

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {expense ? 'Modifier la dépense' : 'Nouvelle dépense'}
                    </DialogTitle>
                    <DialogDescription>
                        Le montant est en gourdes (HTG).
                    </DialogDescription>
                </DialogHeader>

                <Form
                    {...(expense
                        ? ExpenseController.update.form(expense.id)
                        : ExpenseController.store.form())}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setOpen(false)}
                    resetOnSuccess={!expense}
                    className="space-y-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor={`${prefix}-description`}>
                                    Description
                                </Label>
                                <Input
                                    id={`${prefix}-description`}
                                    name="description"
                                    defaultValue={expense?.description}
                                    placeholder="Ex. : Loyer de décembre"
                                    required
                                    autoFocus
                                />
                                <InputError message={errors.description} />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="grid gap-2">
                                    <Label htmlFor={`${prefix}-category`}>
                                        Catégorie
                                    </Label>
                                    <Select
                                        name="category"
                                        defaultValue={
                                            expense?.category ?? 'autre'
                                        }
                                    >
                                        <SelectTrigger
                                            id={`${prefix}-category`}
                                        >
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {categories.map((c) => (
                                                <SelectItem
                                                    key={c.value}
                                                    value={c.value}
                                                >
                                                    {c.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError message={errors.category} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor={`${prefix}-amount`}>
                                        Montant (HTG)
                                    </Label>
                                    <Input
                                        id={`${prefix}-amount`}
                                        name="amount"
                                        type="number"
                                        min={1}
                                        defaultValue={expense?.amount}
                                        required
                                    />
                                    <InputError message={errors.amount} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor={`${prefix}-method`}>
                                        Payé par
                                    </Label>
                                    <Select
                                        name="payment_method"
                                        defaultValue={
                                            expense?.payment_method ?? 'especes'
                                        }
                                    >
                                        <SelectTrigger id={`${prefix}-method`}>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {paymentMethods.map((m) => (
                                                <SelectItem
                                                    key={m.value}
                                                    value={m.value}
                                                >
                                                    {m.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={errors.payment_method}
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor={`${prefix}-date`}>
                                        Date
                                    </Label>
                                    <Input
                                        id={`${prefix}-date`}
                                        name="spent_on"
                                        type="date"
                                        max={todayInputValue()}
                                        defaultValue={
                                            expense?.spent_on ??
                                            todayInputValue()
                                        }
                                        required
                                    />
                                    <InputError message={errors.spent_on} />
                                </div>
                            </div>
                            <DialogFooter className="gap-2">
                                <DialogClose asChild>
                                    <Button type="button" variant="secondary">
                                        Annuler
                                    </Button>
                                </DialogClose>
                                <Button disabled={processing}>
                                    {expense ? 'Enregistrer' : 'Ajouter'}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
