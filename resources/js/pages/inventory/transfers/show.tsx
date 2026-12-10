import { Head, useForm } from '@inertiajs/react';
import { Ban, PackageCheck } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { ReasonDialog } from '@/components/inventory/reason-dialog';
import { DocumentStatus } from '@/components/inventory/status-badge';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { firstError } from '@/lib/errors';
import { formatRupiah } from '@/lib/money';
import { formatQuantity } from '@/lib/quantity';
import { index as inventory } from '@/routes/inventory';
import { cancel, index, receive } from '@/routes/inventory/transfers';

type Transfer = {
    id: string;
    number: string;
    status: string;
    status_label: string;
    from: string;
    to: string;
    note: string | null;
    sent_by: string;
    sent_at: string;
    received_by: string | null;
    received_at: string | null;
    cancelled_by: string | null;
    cancelled_at: string | null;
    cancel_reason: string | null;
    value: number;
    lines: {
        id: string;
        name: string;
        unit_label: string;
        quantity: string;
        cost_total: number;
    }[];
};

export default function TransferShow({
    transfer,
    can,
}: {
    transfer: Transfer;
    can: { receive: boolean; cancel: boolean };
}) {
    const [cancelling, setCancelling] = useState(false);
    const form = useForm({});

    return (
        <>
            <Head title={transfer.number} />
            <div className="grid max-w-4xl gap-6 p-4 md:p-6">
                <PageHeader
                    title={transfer.number}
                    description={`${transfer.from} → ${transfer.to}`}
                >
                    <DocumentStatus
                        status={transfer.status}
                        label={transfer.status_label}
                    />
                    {can.cancel && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCancelling(true)}
                        >
                            <Ban />
                            Batalkan
                        </Button>
                    )}
                    {can.receive && (
                        <Button
                            size="sm"
                            disabled={form.processing}
                            onClick={() =>
                                form.post(receive.url(transfer.id), {
                                    preserveScroll: true,
                                })
                            }
                        >
                            {form.processing ? <Spinner /> : <PackageCheck />}
                            Terima barang
                        </Button>
                    )}
                </PageHeader>

                {Object.keys(form.errors).length > 0 && (
                    <p className="rounded-md border-2 border-foreground bg-coral px-3 py-2 text-sm font-medium text-ink">
                        {firstError(form.errors)}
                    </p>
                )}

                <Card>
                    <CardContent className="grid gap-3 text-sm sm:grid-cols-3">
                        <Info label="Dikirim">
                            {transfer.sent_at} · {transfer.sent_by}
                        </Info>
                        {transfer.received_at && (
                            <Info label="Diterima">
                                {transfer.received_at} · {transfer.received_by}
                            </Info>
                        )}
                        {transfer.cancelled_at && (
                            <Info label="Dibatalkan">
                                {transfer.cancelled_at} ·{' '}
                                {transfer.cancelled_by}
                            </Info>
                        )}
                        {transfer.cancel_reason && (
                            <Info label="Alasan">{transfer.cancel_reason}</Info>
                        )}
                        <Info label="Nilai">
                            <span className="num font-semibold">
                                {formatRupiah(transfer.value)}
                            </span>
                        </Info>
                        {transfer.note && (
                            <Info label="Catatan">{transfer.note}</Info>
                        )}
                    </CardContent>
                </Card>

                <Card className="gap-0 overflow-x-auto py-0">
                    <table className="w-full min-w-[28rem] text-sm">
                        <thead className="border-b-2 border-foreground bg-muted text-left">
                            <tr>
                                <th className="px-4 py-2.5 font-semibold">
                                    Barang
                                </th>
                                <th className="px-4 py-2.5 text-right font-semibold">
                                    Jumlah
                                </th>
                                <th className="px-4 py-2.5 text-right font-semibold">
                                    Nilai
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y-2 divide-foreground/10">
                            {transfer.lines.map((line) => (
                                <tr key={line.id}>
                                    <td className="px-4 py-2.5">{line.name}</td>
                                    <td className="num px-4 py-2.5 text-right whitespace-nowrap">
                                        {formatQuantity(line.quantity)}{' '}
                                        {line.unit_label}
                                    </td>
                                    <td className="num px-4 py-2.5 text-right whitespace-nowrap">
                                        {formatRupiah(line.cost_total)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Card>
            </div>

            {cancelling && (
                <ReasonDialog
                    url={cancel.url(transfer.id)}
                    title={`Batalkan ${transfer.number}?`}
                    description={`Barang dianggap kembali ke ${transfer.from} dan stoknya ditambahkan lagi dengan nilai yang sama.`}
                    confirmLabel="Batalkan transfer"
                    placeholder="mis. kurir batal berangkat"
                    onClose={() => setCancelling(false)}
                />
            )}
        </>
    );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase">
                {label}
            </p>
            <div>{children}</div>
        </div>
    );
}

TransferShow.layout = {
    breadcrumbs: [
        { title: 'Stok', href: inventory() },
        { title: 'Transfer', href: index() },
    ],
};
