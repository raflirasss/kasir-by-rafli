import { Head, Link } from '@inertiajs/react';
import {
    ArrowDownLeft,
    ArrowRightLeft,
    ArrowUpRight,
    Plus,
} from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { DocumentStatus } from '@/components/inventory/status-badge';
import { PageHeader } from '@/components/page-header';
import { Pager } from '@/components/pager';
import type { Paginated } from '@/components/pager';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { index as inventory } from '@/routes/inventory';
import { create, index, show } from '@/routes/inventory/transfers';

type Transfer = {
    id: string;
    number: string;
    direction: 'in' | 'out';
    from: string;
    to: string;
    status: string;
    status_label: string;
    lines: number;
    sent_at: string;
};

type Props = {
    branch: { id: string; name: string } | null;
    transfers: Paginated<Transfer>;
    can: { manage: boolean };
};

export default function Transfers({ branch, transfers, can }: Props) {
    return (
        <>
            <Head title="Transfer stok" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title={
                        branch
                            ? `Transfer stok · ${branch.name}`
                            : 'Transfer stok'
                    }
                    description="Stok keluar dari cabang pengirim saat dikirim, dan masuk ke cabang tujuan setelah cabang tujuan menekan Terima."
                >
                    {can.manage && (
                        <Button asChild size="sm">
                            <Link href={create()}>
                                <Plus />
                                Kirim stok
                            </Link>
                        </Button>
                    )}
                </PageHeader>

                {transfers.data.length === 0 ? (
                    <EmptyState
                        icon={ArrowRightLeft}
                        title="Belum ada transfer"
                    />
                ) : (
                    <Card className="gap-0 overflow-x-auto py-0">
                        <table className="w-full min-w-[40rem] text-sm">
                            <thead className="border-b-2 border-foreground bg-muted text-left">
                                <tr>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Nomor
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Arah
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Dikirim
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Status
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y-2 divide-foreground/10">
                                {transfers.data.map((transfer) => (
                                    <tr
                                        key={transfer.id}
                                        className="hover:bg-muted/60"
                                    >
                                        <td className="px-4 py-2.5">
                                            <Link
                                                href={show(transfer.id)}
                                                className="num font-semibold underline-offset-4 hover:underline"
                                            >
                                                {transfer.number}
                                            </Link>
                                            <p className="text-xs text-muted-foreground">
                                                {transfer.lines} barang
                                            </p>
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <span className="inline-flex items-center gap-1.5">
                                                {transfer.direction ===
                                                'out' ? (
                                                    <>
                                                        <ArrowUpRight className="size-4" />
                                                        Ke {transfer.to}
                                                    </>
                                                ) : (
                                                    <>
                                                        <ArrowDownLeft className="size-4" />
                                                        Dari {transfer.from}
                                                    </>
                                                )}
                                            </span>
                                        </td>
                                        <td className="num px-4 py-2.5 whitespace-nowrap">
                                            {transfer.sent_at}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <DocumentStatus
                                                status={transfer.status}
                                                label={
                                                    transfer.status ===
                                                        'in_transit' &&
                                                    transfer.direction === 'in'
                                                        ? 'Menunggu diterima'
                                                        : transfer.status_label
                                                }
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </Card>
                )}
                <Pager page={transfers} />
            </div>
        </>
    );
}

Transfers.layout = {
    breadcrumbs: [
        { title: 'Stok', href: inventory() },
        { title: 'Transfer', href: index() },
    ],
};
