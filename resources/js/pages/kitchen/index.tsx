import { Head, Link, router, usePage } from '@inertiajs/react';
import { ChefHat, CookingPot, Settings } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/hooks/use-permissions';
import { firstError } from '@/lib/errors';
import { useLiveReload } from '@/lib/realtime';
import { cn } from '@/lib/utils';
import { advance, index } from '@/routes/kitchen';
import { index as restaurant } from '@/routes/restaurant';

type Ticket = {
    id: string;
    status: 'new' | 'preparing' | 'ready' | 'served';
    number: string;
    queue_number: number | null;
    service_type: 'takeaway' | 'dine_in';
    service_label: string;
    table_name: string | null;
    customer_name: string | null;
    created_at: string;
    ready_at: string | null;
    served_at: string | null;
    items: {
        id: string;
        name: string;
        quantity: number;
        note: string | null;
        modifiers: string[];
    }[];
};

type Props = {
    branch: { id: string; name: string };
    enabled: boolean;
    tickets: Ticket[];
    now: string;
};

const COLUMNS = [
    { status: 'new', title: 'Baru', action: 'Mulai buat', tone: 'bg-sun' },
    {
        status: 'preparing',
        title: 'Diproses',
        action: 'Siap',
        tone: 'bg-lilac',
    },
    {
        status: 'ready',
        title: 'Siap diambil',
        action: 'Sudah diambil',
        tone: 'bg-card',
    },
] as const;

/**
 * Kitchen display. Refreshes every 5 seconds; a tap moves a ticket one
 * column on. Oldest orders first.
 */
export default function Kitchen({ branch, enabled, tickets, now }: Props) {
    const { can } = usePermissions();
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string>();

    const tenantId = usePage().props.tenancy.tenant?.id;
    const live = useLiveReload({
        channel: tenantId
            ? `tenant.${tenantId}.branch.${branch.id}.kitchen`
            : null,
        event: 'kitchen.changed',
        only: ['tickets', 'now', 'enabled'],
        privateChannel: true,
        fallbackMs: 5_000,
    });

    const minutes = (from: string) =>
        Math.max(0, Math.floor((Date.parse(now) - Date.parse(from)) / 60_000));

    const move = (ticket: Ticket) => {
        router.post(
            advance.url(ticket.id),
            { from: ticket.status },
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => {
                    setBusy(ticket.id);
                    setError(undefined);
                },
                onFinish: () => setBusy(null),
                onError: (errors) => setError(firstError(errors)),
            },
        );
    };

    const served = tickets.filter((ticket) => ticket.status === 'served');

    return (
        <>
            <Head title="Dapur" />
            <div className="grid gap-4 p-4 md:p-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            Dapur · {branch.name}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            <LiveNote live={live} seconds={5} />{' '}
                            {served.length > 0 &&
                                `${served.length} pesanan selesai dalam 30 menit terakhir.`}
                        </p>
                    </div>
                </div>

                {!enabled && (
                    <EmptyState
                        icon={ChefHat}
                        title="Layar dapur belum aktif di cabang ini"
                        description="Pesanan baru tidak dikirim ke dapur sampai layar dapur diaktifkan."
                    >
                        {can('restaurant.manage') && (
                            <Button asChild size="sm">
                                <Link href={restaurant()}>
                                    <Settings />
                                    Pengaturan restoran
                                </Link>
                            </Button>
                        )}
                    </EmptyState>
                )}

                {error && (
                    <p className="rounded-md border-2 border-foreground bg-coral px-3 py-2 text-sm font-medium text-ink">
                        {error}
                    </p>
                )}

                {enabled && (
                    <div className="grid gap-4 lg:grid-cols-3">
                        {COLUMNS.map((column) => {
                            const list = tickets.filter(
                                (ticket) => ticket.status === column.status,
                            );

                            return (
                                <section
                                    key={column.status}
                                    aria-label={column.title}
                                    className="grid content-start gap-3"
                                >
                                    <h2 className="flex items-center justify-between font-display text-lg font-bold">
                                        {column.title}
                                        <Badge variant="outline">
                                            {list.length}
                                        </Badge>
                                    </h2>
                                    {list.length === 0 && (
                                        <p className="rounded-md border-2 border-dashed border-foreground/40 px-3 py-6 text-center text-sm text-muted-foreground">
                                            Kosong
                                        </p>
                                    )}
                                    {list.map((ticket) => {
                                        const age = minutes(ticket.created_at);

                                        return (
                                            <article
                                                key={ticket.id}
                                                aria-label={`Pesanan ${ticket.queue_number ?? ticket.number}`}
                                                className="overflow-hidden rounded-lg border-2 border-foreground bg-card shadow-brutal-sm"
                                            >
                                                <header
                                                    className={cn(
                                                        'flex items-start justify-between gap-2 border-b-2 border-foreground px-3 py-2 text-ink',
                                                        column.tone,
                                                    )}
                                                >
                                                    <div>
                                                        <p className="num font-display text-2xl leading-none font-bold">
                                                            {ticket.queue_number ??
                                                                ticket.number
                                                                    .split('-')
                                                                    .pop()}
                                                        </p>
                                                        <p className="text-xs font-semibold">
                                                            {
                                                                ticket.service_label
                                                            }
                                                            {ticket.table_name &&
                                                                ` · Meja ${ticket.table_name}`}
                                                            {ticket.customer_name &&
                                                                ` · ${ticket.customer_name}`}
                                                        </p>
                                                    </div>
                                                    <span
                                                        className={cn(
                                                            'num shrink-0 rounded-sm border-2 border-foreground bg-card px-1.5 text-xs font-bold whitespace-nowrap',
                                                            age >= 15 &&
                                                                ticket.status !==
                                                                    'ready' &&
                                                                'bg-coral',
                                                        )}
                                                    >
                                                        {age} mnt
                                                    </span>
                                                </header>
                                                <ul className="grid gap-1.5 px-3 py-2 text-sm">
                                                    {ticket.items.map(
                                                        (item) => (
                                                            <li key={item.id}>
                                                                <span className="num font-bold">
                                                                    {
                                                                        item.quantity
                                                                    }
                                                                    ×
                                                                </span>{' '}
                                                                {item.name}
                                                                {item.modifiers
                                                                    .length >
                                                                    0 && (
                                                                    <span className="block pl-5 text-xs text-muted-foreground">
                                                                        {item.modifiers.join(
                                                                            ', ',
                                                                        )}
                                                                    </span>
                                                                )}
                                                                {item.note && (
                                                                    <span className="block pl-5 text-xs font-semibold">
                                                                        Catatan:{' '}
                                                                        {
                                                                            item.note
                                                                        }
                                                                    </span>
                                                                )}
                                                            </li>
                                                        ),
                                                    )}
                                                </ul>
                                                <div className="border-t-2 border-foreground/15 px-3 py-2">
                                                    <Button
                                                        className="w-full"
                                                        size="sm"
                                                        variant={
                                                            column.status ===
                                                            'ready'
                                                                ? 'outline'
                                                                : 'default'
                                                        }
                                                        disabled={
                                                            busy === ticket.id
                                                        }
                                                        onClick={() =>
                                                            move(ticket)
                                                        }
                                                    >
                                                        {column.action}
                                                    </Button>
                                                </div>
                                            </article>
                                        );
                                    })}
                                </section>
                            );
                        })}
                    </div>
                )}

                {enabled && tickets.length === 0 && (
                    <EmptyState
                        icon={CookingPot}
                        title="Belum ada pesanan"
                        description="Pesanan dari kasir muncul di sini."
                    />
                )}
            </div>
        </>
    );
}

function LiveNote({ live, seconds }: { live: boolean; seconds: number }) {
    return live ? (
        <span>Diperbarui langsung.</span>
    ) : (
        <span>Diperbarui otomatis tiap {seconds} detik.</span>
    );
}

Kitchen.layout = {
    breadcrumbs: [{ title: 'Dapur', href: index() }],
};
