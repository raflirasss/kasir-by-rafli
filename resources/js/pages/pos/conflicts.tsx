import { Head, Link, router, useForm } from '@inertiajs/react';
import { Check, CloudAlert, X } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { EmptyState } from '@/components/empty-state';
import { Field } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { Pager } from '@/components/pager';
import type { Paginated } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { formatRupiah } from '@/lib/money';
import { show as showOrder } from '@/routes/orders';
import * as routes from '@/routes/offline-conflicts';

type Conflict = {
    id: string;
    branch: string;
    cashier: string;
    sold_at: string;
    reason: string;
    reason_label: string;
    message: string;
    device_total: number;
    server_total: number | null;
    items: number;
    status: 'pending' | 'accepted' | 'rejected';
    resolved_by: string | null;
    resolved_at: string | null;
    resolution_note: string | null;
    order: { id: string; number: string } | null;
    can_accept: boolean;
};

type Props = {
    conflicts: Paginated<Conflict>;
    status: 'pending' | 'resolved';
};

function DecideDialog({
    conflict,
    decision,
    onClose,
}: {
    conflict: Conflict;
    decision: 'accept' | 'reject';
    onClose: () => void;
}) {
    const form = useForm({ note: '' });
    const accept = decision === 'accept';

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post((accept ? routes.accept : routes.reject).url(conflict.id), {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>
                            {accept
                                ? 'Terima transaksi offline?'
                                : 'Tolak transaksi offline?'}
                        </DialogTitle>
                        <DialogDescription>
                            {accept
                                ? `Transaksi dicatat di shift ${conflict.cashier} dengan total yang dibayar pelanggan, ${formatRupiah(conflict.device_total)}. Item dihargai dengan harga saat ini; selisihnya dicatat sebagai penyesuaian.`
                                : 'Tidak ada transaksi yang dibuat. Tulis bagaimana uangnya ditangani (mis. masuk selisih lebih saat tutup shift, atau dikembalikan).'}
                        </DialogDescription>
                    </DialogHeader>
                    <Field
                        label={accept ? 'Catatan (opsional)' : 'Catatan'}
                        htmlFor="decision-note"
                        error={form.errors.note}
                    >
                        <Textarea
                            id="decision-note"
                            value={form.data.note}
                            onChange={(event) =>
                                form.setData('note', event.target.value)
                            }
                            maxLength={500}
                            rows={3}
                            required={!accept}
                            autoFocus
                        />
                    </Field>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Kembali
                        </Button>
                        <Button
                            variant={accept ? 'default' : 'destructive'}
                            disabled={form.processing}
                        >
                            {form.processing ? (
                                <Spinner />
                            ) : accept ? (
                                <Check />
                            ) : (
                                <X />
                            )}
                            {accept ? 'Terima' : 'Tolak'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/**
 * Offline sales the server could not apply automatically.
 */
export default function OfflineConflicts({ conflicts, status }: Props) {
    const [deciding, setDeciding] = useState<{
        conflict: Conflict;
        decision: 'accept' | 'reject';
    } | null>(null);

    return (
        <>
            <Head title="Transaksi offline" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title="Transaksi offline"
                    description="Transaksi yang dibuat saat kasir offline tetapi tidak bisa dicatat otomatis saat sinkron. Tidak ada yang ditebak: Anda yang memutuskan."
                />

                <div className="flex gap-2">
                    {(['pending', 'resolved'] as const).map((value) => (
                        <Button
                            key={value}
                            variant={status === value ? 'default' : 'outline'}
                            size="sm"
                            onClick={() =>
                                router.get(
                                    routes.index.url(),
                                    value === 'pending'
                                        ? {}
                                        : { status: value },
                                    { preserveScroll: true },
                                )
                            }
                        >
                            {value === 'pending'
                                ? 'Perlu keputusan'
                                : 'Sudah diputuskan'}
                        </Button>
                    ))}
                </div>

                {conflicts.data.length === 0 ? (
                    <EmptyState
                        icon={CloudAlert}
                        title={
                            status === 'pending'
                                ? 'Tidak ada transaksi offline yang menunggu'
                                : 'Belum ada keputusan'
                        }
                    />
                ) : (
                    <div className="grid gap-3">
                        {conflicts.data.map((conflict) => (
                            <Card key={conflict.id} className="gap-3 px-4 py-4">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="grid gap-1">
                                        <p className="flex flex-wrap items-center gap-2 font-semibold">
                                            <Badge variant="destructive">
                                                {conflict.reason_label}
                                            </Badge>
                                            {conflict.cashier} ·{' '}
                                            {conflict.branch}
                                        </p>
                                        <p className="num text-sm text-muted-foreground">
                                            {conflict.sold_at} ·{' '}
                                            {conflict.items} item · dibayar{' '}
                                            {formatRupiah(
                                                conflict.device_total,
                                            )}
                                            {conflict.server_total !== null &&
                                                ` · harga sekarang ${formatRupiah(conflict.server_total)}`}
                                        </p>
                                        <p className="text-sm">
                                            {conflict.message}
                                        </p>
                                    </div>
                                    {conflict.status === 'pending' ? (
                                        <div className="flex gap-2">
                                            <Button
                                                size="sm"
                                                variant="destructive"
                                                onClick={() =>
                                                    setDeciding({
                                                        conflict,
                                                        decision: 'reject',
                                                    })
                                                }
                                            >
                                                <X />
                                                Tolak
                                            </Button>
                                            {conflict.can_accept && (
                                                <Button
                                                    size="sm"
                                                    onClick={() =>
                                                        setDeciding({
                                                            conflict,
                                                            decision: 'accept',
                                                        })
                                                    }
                                                >
                                                    <Check />
                                                    Terima
                                                </Button>
                                            )}
                                        </div>
                                    ) : (
                                        <Badge
                                            variant={
                                                conflict.status === 'accepted'
                                                    ? 'secondary'
                                                    : 'dark'
                                            }
                                        >
                                            {conflict.status === 'accepted'
                                                ? 'Diterima'
                                                : 'Ditolak'}
                                        </Badge>
                                    )}
                                </div>
                                {conflict.status !== 'pending' && (
                                    <p className="text-sm text-muted-foreground">
                                        {conflict.resolved_by},{' '}
                                        {conflict.resolved_at}
                                        {conflict.resolution_note &&
                                            ` — ${conflict.resolution_note}`}
                                        {conflict.order && (
                                            <>
                                                {' · '}
                                                <Link
                                                    href={showOrder(
                                                        conflict.order.id,
                                                    )}
                                                    className="underline decoration-2 underline-offset-4"
                                                >
                                                    {conflict.order.number}
                                                </Link>
                                            </>
                                        )}
                                    </p>
                                )}
                                {conflict.status === 'pending' &&
                                    !conflict.can_accept && (
                                        <p className="text-xs text-muted-foreground">
                                            Tidak bisa diterima otomatis
                                            {conflict.reason === 'shift_closed'
                                                ? ': shift-nya sudah ditutup dan uangnya sudah dihitung.'
                                                : ': produknya sudah tidak dijual atau shift-nya sudah ditutup.'}
                                        </p>
                                    )}
                            </Card>
                        ))}
                        <Pager page={conflicts} />
                    </div>
                )}
            </div>

            {deciding && (
                <DecideDialog
                    conflict={deciding.conflict}
                    decision={deciding.decision}
                    onClose={() => setDeciding(null)}
                />
            )}
        </>
    );
}

OfflineConflicts.layout = {
    breadcrumbs: [{ title: 'Transaksi offline', href: routes.index() }],
};
