import { Form, Head } from '@inertiajs/react';
import {
    Clock3,
    Crown,
    Info,
    Repeat,
    ShieldCheck,
    ShieldOff,
    ShoppingBag,
    Store,
    UserCog,
    Users,
    UserX,
} from 'lucide-react';
import { useState } from 'react';
import UserController from '@/actions/App/Http/Controllers/UserController';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataTable, Td, Th } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { MailStatusPanel } from '@/components/users/mail-status-panel';
import type { MailStatus } from '@/components/users/mail-status-panel';
import { RolePicker, roleLabel } from '@/components/users/role-picker';
import { useInitials } from '@/hooks/use-initials';
import { formatDate, formatNumber, formatRelativeDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ManagedUser, UserAccess, UserRole } from '@/types';

type Props = {
    users: ManagedUser[];
    summary: {
        total: number;
        pending: number;
        admins: number;
        sellers: number;
        customers: number;
    };
    adminEmailConfigured: boolean;
    mail: MailStatus;
};

/**
 * L'administrateur décide qui peut utiliser l'application.
 */
export default function UsersIndex({
    users,
    summary,
    adminEmailConfigured,
    mail,
}: Props) {
    const getInitials = useInitials();
    const pending = users.filter((user) => !user.approved_at);
    const active = users.filter((user) => user.approved_at);

    return (
        <>
            <Head title="Utilisateurs" />

            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Utilisateurs"
                    description="Qui peut se connecter, et ce que chacun voit. Un client ne voit que son espace, un vendeur que la caisse ; toi seul vois tout."
                    icon={UserCog}
                />

                {!adminEmailConfigured && (
                    <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                        <Info className="mt-0.5 size-4 shrink-0" />
                        <span>
                            Aucune adresse ADMIN_EMAIL n'est configurée : les
                            demandes d'accès sont envoyées aux administrateurs
                            ci-dessous.
                        </span>
                    </p>
                )}

                <MailStatusPanel mail={mail} />

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        label="Demandes en attente"
                        value={formatNumber(summary.pending)}
                        icon={Clock3}
                        tone="amber"
                    />
                    <StatCard
                        label="Vendeurs"
                        value={formatNumber(summary.sellers)}
                        icon={Store}
                        tone="sky"
                    />
                    <StatCard
                        label="Clients"
                        value={formatNumber(summary.customers)}
                        icon={ShoppingBag}
                        tone="emerald"
                    />
                    <StatCard
                        label="Administrateurs"
                        value={formatNumber(summary.admins)}
                        icon={Crown}
                        tone="brand"
                    />
                </div>

                {/* ── Demandes ── */}
                <section className="space-y-3" aria-labelledby="pending-title">
                    <h2
                        id="pending-title"
                        className="flex items-center gap-2 font-semibold"
                    >
                        Demandes d'accès
                        {pending.length > 0 && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                                {pending.length}
                            </span>
                        )}
                    </h2>

                    {pending.length === 0 ? (
                        <EmptyState
                            icon={ShieldCheck}
                            title="Aucune demande en attente"
                            description="Quand quelqu'un crée un compte, sa demande apparaît ici et tu reçois un e-mail."
                        />
                    ) : (
                        <ul className="grid gap-3 md:grid-cols-2">
                            {pending.map((user) => (
                                <PendingRequest key={user.id} user={user} />
                            ))}
                        </ul>
                    )}
                </section>

                {/* ── Comptes actifs ── */}
                <section className="space-y-3" aria-labelledby="active-title">
                    <h2 id="active-title" className="font-semibold">
                        Comptes actifs
                    </h2>

                    {active.length === 0 ? (
                        <EmptyState icon={Users} title="Aucun compte actif" />
                    ) : (
                        <DataTable
                            head={
                                <>
                                    <Th>Utilisateur</Th>
                                    <Th>Rôle</Th>
                                    <Th className="hidden md:table-cell">
                                        Accès depuis
                                    </Th>
                                    <Th align="right">Actions</Th>
                                </>
                            }
                        >
                            {active.map((user) => (
                                <tr
                                    key={user.id}
                                    className="transition hover:bg-muted/40"
                                >
                                    <Td>
                                        <div className="flex items-center gap-3">
                                            <Avatar
                                                initials={getInitials(
                                                    user.name,
                                                )}
                                            />
                                            <div className="min-w-0">
                                                <p className="truncate font-medium">
                                                    {user.name}
                                                    {user.is_me && (
                                                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                                                            (toi)
                                                        </span>
                                                    )}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {user.email}
                                                </p>
                                            </div>
                                        </div>
                                    </Td>
                                    <Td>
                                        <RoleBadge access={user.access} />
                                    </Td>
                                    <Td className="hidden text-muted-foreground md:table-cell">
                                        {formatDate(user.approved_at)}
                                    </Td>
                                    <Td align="right">
                                        {user.is_me ? (
                                            <span className="text-xs text-muted-foreground">
                                                —
                                            </span>
                                        ) : (
                                            <div className="flex flex-wrap justify-end gap-1">
                                                {!user.is_admin && (
                                                    <Form
                                                        {...UserController.updateRole.form(
                                                            user.id,
                                                        )}
                                                        options={{
                                                            preserveScroll: true,
                                                        }}
                                                    >
                                                        {({ processing }) => (
                                                            <>
                                                                <input
                                                                    type="hidden"
                                                                    name="role"
                                                                    value={
                                                                        user.role ===
                                                                        'seller'
                                                                            ? 'customer'
                                                                            : 'seller'
                                                                    }
                                                                />
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    disabled={
                                                                        processing
                                                                    }
                                                                >
                                                                    <Repeat />
                                                                    {user.role ===
                                                                    'seller'
                                                                        ? 'Passer en client'
                                                                        : 'Passer en vendeur'}
                                                                </Button>
                                                            </>
                                                        )}
                                                    </Form>
                                                )}
                                                <Form
                                                    {...UserController.toggleAdmin.form(
                                                        user.id,
                                                    )}
                                                    options={{
                                                        preserveScroll: true,
                                                    }}
                                                >
                                                    {({ processing }) => (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            disabled={
                                                                processing
                                                            }
                                                        >
                                                            <Crown />
                                                            {user.is_admin
                                                                ? 'Retirer admin'
                                                                : 'Nommer admin'}
                                                        </Button>
                                                    )}
                                                </Form>
                                                <ConfirmDialog
                                                    title={`Retirer l'accès de ${user.name} ?`}
                                                    description="La personne ne pourra plus utiliser l'application. Ses ventes restent enregistrées et tu pourras lui redonner accès plus tard."
                                                    confirmLabel="Retirer l'accès"
                                                    form={UserController.revoke.form(
                                                        user.id,
                                                    )}
                                                    trigger={
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="text-destructive hover:text-destructive"
                                                        >
                                                            <ShieldOff />
                                                            Retirer l'accès
                                                        </Button>
                                                    }
                                                />
                                            </div>
                                        )}
                                    </Td>
                                </tr>
                            ))}
                        </DataTable>
                    )}
                </section>
            </div>
        </>
    );
}

UsersIndex.layout = {
    breadcrumbs: [{ title: 'Utilisateurs', href: UserController.index() }],
};

function Avatar({
    initials,
    pending = false,
}: {
    initials: string;
    pending?: boolean;
}) {
    return (
        <span
            className={cn(
                'inline-flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ring-1',
                pending
                    ? 'bg-amber-50 text-amber-800 ring-amber-600/15 dark:bg-amber-500/10 dark:text-amber-300'
                    : 'bg-brand-50 text-brand-700 ring-brand-600/15 dark:bg-brand-500/15 dark:text-brand-300',
            )}
        >
            {initials}
        </span>
    );
}

/**
 * Une demande d'accès : l'administrateur choisit Client ou Vendeur, puis accepte.
 */
function PendingRequest({ user }: { user: ManagedUser }) {
    const getInitials = useInitials();
    const [role, setRole] = useState<UserRole>('customer');

    return (
        <li className="flex flex-col gap-4 rounded-2xl border border-amber-200/70 bg-card p-4 shadow-xs dark:border-amber-500/25">
            <div className="flex items-center gap-3">
                <Avatar initials={getInitials(user.name)} pending />
                <div className="min-w-0">
                    <p className="truncate font-medium">{user.name}</p>
                    <p className="truncate text-sm text-muted-foreground">
                        {user.email}
                    </p>
                </div>
                <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                    {formatRelativeDateTime(user.created_at)}
                </span>
            </div>

            <Form
                {...UserController.approve.form(user.id)}
                options={{ preserveScroll: true }}
                className="space-y-3"
            >
                {({ processing }) => (
                    <>
                        <div className="space-y-1.5">
                            <p className="text-xs font-medium text-muted-foreground">
                                Cette personne est :
                            </p>
                            <RolePicker
                                name="role"
                                value={role}
                                onChange={setRole}
                            />
                        </div>
                        <div className="flex gap-2">
                            <Button className="flex-1" disabled={processing}>
                                <ShieldCheck />
                                Accepter comme {roleLabel(role).toLowerCase()}
                            </Button>
                            <ConfirmDialog
                                title={`Refuser la demande de ${user.name} ?`}
                                description="Le compte est supprimé. La personne pourra refaire une demande plus tard."
                                confirmLabel="Refuser"
                                form={UserController.destroy.form(user.id)}
                                trigger={
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="text-destructive hover:text-destructive"
                                    >
                                        <UserX />
                                        Refuser
                                    </Button>
                                }
                            />
                        </div>
                    </>
                )}
            </Form>
        </li>
    );
}

function RoleBadge({ access }: { access: UserAccess }) {
    if (access === 'admin') {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-800 ring-1 ring-brand-600/15 dark:bg-brand-500/15 dark:text-brand-200">
                <Crown className="size-3" />
                Administrateur
            </span>
        );
    }

    const Icon = access === 'seller' ? Store : ShoppingBag;

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
                access === 'seller'
                    ? 'bg-zinc-100 text-zinc-700 ring-zinc-500/15 dark:bg-zinc-800 dark:text-zinc-200'
                    : 'bg-emerald-50 text-emerald-800 ring-emerald-600/15 dark:bg-emerald-500/10 dark:text-emerald-300',
            )}
        >
            <Icon className="size-3" />
            {roleLabel(access)}
        </span>
    );
}
