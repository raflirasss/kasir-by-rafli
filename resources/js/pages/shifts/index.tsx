import { Head, Link } from '@inertiajs/react';
import { Wallet } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Pager } from '@/components/pager';
import type { Paginated } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { formatRupiah, formatSignedRupiah } from '@/lib/money';
import { cn } from '@/lib/utils';
import { index, show } from '@/routes/shifts';

type Session = {
    id: string;
    branch: string;
    cashier: string;
    opened_at: string;
    closed_at: string | null;
    opening_amount: number;
    expected_amount: number | null;
    counted_amount: number | null;
};

type Props = {
    sessions: Paginated<Session>;
    seesAll: boolean;
};

export function Difference({ value }: { value: number }) {
    return (
        <span
            className={cn(
                'num font-semibold',
                value < 0 && 'text-destructive',
                value === 0 && 'text-muted-foreground',
            )}
        >
            {value === 0 ? 'Pas' : formatSignedRupiah(value)}
        </span>
    );
}

export default function ShiftsIndex({ sessions, seesAll }: Props) {
    return (
        <>
            <Head title="Shift" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title="Shift kasir"
                    description={
                        seesAll
                            ? 'Semua shift di cabang yang dapat Anda akses, dengan selisih kas saat ditutup.'
                            : 'Shift Anda. Buka shift baru dari halaman Kasir.'
                    }
                />

                {sessions.data.length === 0 ? (
                    <EmptyState
                        icon={Wallet}
                        title="Belum ada shift"
                        description="Shift dibuka dari halaman Kasir."
                    />
                ) : (
                    <Card className="gap-0 overflow-x-auto py-0">
                        <table className="w-full min-w-[44rem] text-sm">
                            <thead className="border-b-2 border-foreground bg-muted text-left">
                                <tr>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Dibuka
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Kasir
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Cabang
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold">
                                        Modal
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold">
                                        Dihitung
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold">
                                        Selisih
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y-2 divide-foreground/10">
                                {sessions.data.map((session) => (
                                    <tr
                                        key={session.id}
                                        className="hover:bg-muted/60"
                                    >
                                        <td className="px-4 py-2.5">
                                            <Link
                                                href={show(session.id)}
                                                className="num font-semibold underline decoration-2 underline-offset-4"
                                            >
                                                {session.opened_at}
                                            </Link>
                                            {session.closed_at === null && (
                                                <Badge className="ml-2">
                                                    Terbuka
                                                </Badge>
                                            )}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            {session.cashier}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            {session.branch}
                                        </td>
                                        <td className="num px-4 py-2.5 text-right">
                                            {formatRupiah(
                                                session.opening_amount,
                                            )}
                                        </td>
                                        <td className="num px-4 py-2.5 text-right">
                                            {session.counted_amount === null
                                                ? '—'
                                                : formatRupiah(
                                                      session.counted_amount,
                                                  )}
                                        </td>
                                        <td className="px-4 py-2.5 text-right">
                                            {session.counted_amount !== null &&
                                            session.expected_amount !== null ? (
                                                <Difference
                                                    value={
                                                        session.counted_amount -
                                                        session.expected_amount
                                                    }
                                                />
                                            ) : (
                                                '—'
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </Card>
                )}

                <Pager page={sessions} />
            </div>
        </>
    );
}

ShiftsIndex.layout = {
    breadcrumbs: [{ title: 'Shift', href: index() }],
};
