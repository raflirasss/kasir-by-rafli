import { Head } from '@inertiajs/react';
import { useEffect } from 'react';
import { formatNumber } from '@/lib/money';
import type { OrderDetail } from './show';

type Props = {
    order: OrderDetail;
    business: {
        name: string;
        phone: string | null;
        address: string | null;
        city: string | null;
    };
    width: 58 | 80;
    autoprint: boolean;
};

/**
 * A thermal-printer receipt, printed through the browser's print dialog.
 * Plain black on white and monospace regardless of the app theme.
 */
export default function Receipt({ order, business, width, autoprint }: Props) {
    // Opened from a print button: show the print dialog straight away.
    useEffect(() => {
        if (!autoprint) {
            return;
        }

        const timer = window.setTimeout(() => window.print(), 300);

        return () => window.clearTimeout(timer);
    }, [autoprint]);

    const voided = order.status === 'voided';

    return (
        <>
            <Head title={`Struk ${order.number}`} />
            <style>{`
                @page { size: ${width}mm auto; margin: 0; }
                html, body { background: #fff !important; }
                @media print { .no-print { display: none !important; } }
            `}</style>
            <div className="no-print flex justify-center gap-2 bg-muted p-3 text-sm">
                <button
                    type="button"
                    className="rounded border-2 border-black bg-white px-3 py-1 font-semibold"
                    onClick={() => window.print()}
                >
                    Cetak
                </button>
                <button
                    type="button"
                    className="rounded border-2 border-black bg-white px-3 py-1"
                    onClick={() => window.close()}
                >
                    Tutup
                </button>
            </div>
            <main
                className="mx-auto bg-white px-[3mm] py-[4mm] font-mono text-black"
                style={{
                    width: `${width}mm`,
                    fontSize: width === 58 ? '10px' : '12px',
                    lineHeight: 1.35,
                }}
            >
                <header className="text-center">
                    <p className="text-[1.3em] font-bold">{business.name}</p>
                    {(business.address || business.city) && (
                        <p>
                            {[business.address, business.city]
                                .filter(Boolean)
                                .join(', ')}
                        </p>
                    )}
                    {business.phone && <p>{business.phone}</p>}
                </header>

                <Divider />
                {order.queue_number !== null && (
                    <p className="text-center text-2xl font-bold">
                        ANTRIAN {order.queue_number}
                    </p>
                )}
                <p>{order.number}</p>
                <p>{order.completed_at}</p>
                <p>
                    {order.service_label}
                    {order.table_name && ` · Meja ${order.table_name}`}
                    {order.customer_name && ` · ${order.customer_name}`}
                </p>
                <p>Kasir: {order.cashier}</p>
                {voided && (
                    <p className="mt-1 text-center font-bold">
                        *** DIBATALKAN ***
                    </p>
                )}
                <Divider />

                {order.items.map((item) => (
                    <div key={item.id} className="mb-1">
                        <p className="break-words">{item.name}</p>
                        <Line
                            left={`${item.quantity} x ${formatNumber(item.unit_price)}`}
                            right={formatNumber(item.line_subtotal)}
                        />
                        {item.modifiers.map((modifier) => (
                            <p key={modifier.name}>
                                {' '}
                                + {modifier.name}
                                {modifier.price_delta > 0 &&
                                    ` ${formatNumber(modifier.price_delta)}`}
                            </p>
                        ))}
                        {item.note && <p className="italic"> {item.note}</p>}
                    </div>
                ))}

                <Divider />
                <Line left="Subtotal" right={formatNumber(order.subtotal)} />
                {order.discount_total > 0 && (
                    <Line
                        left={`Diskon ${order.discount_name ?? ''}`}
                        right={`-${formatNumber(order.discount_total)}`}
                    />
                )}
                {order.service_charge_total > 0 && (
                    <Line
                        left="Service charge"
                        right={formatNumber(order.service_charge_total)}
                    />
                )}
                {order.tax_total > 0 && (
                    <Line left="Pajak" right={formatNumber(order.tax_total)} />
                )}
                {order.adjustment_total !== 0 && (
                    <Line
                        left="Penyesuaian"
                        right={formatNumber(order.adjustment_total)}
                    />
                )}
                <Line
                    left="TOTAL"
                    right={formatNumber(order.grand_total)}
                    bold
                />
                {order.payments.map((payment) =>
                    payment.method === 'card' ? (
                        <Line
                            key={payment.id}
                            left={`Kartu EDC ${payment.reference ?? ''}`}
                            right={formatNumber(payment.amount)}
                        />
                    ) : (
                        <div key={payment.id}>
                            <Line
                                left="Tunai"
                                right={formatNumber(
                                    payment.tendered ?? payment.amount,
                                )}
                            />
                            <Line
                                left="Kembali"
                                right={formatNumber(payment.change)}
                            />
                        </div>
                    ),
                )}
                {order.refund && (
                    <p className="mt-1 text-center font-bold">*** REFUND ***</p>
                )}
                {order.items.some((item) => item.tax_inclusive) && (
                    <p className="mt-1">Harga sudah termasuk pajak.</p>
                )}
                <Divider />
                <p className="text-center">Terima kasih!</p>
            </main>
        </>
    );
}

function Divider() {
    return <div className="my-1.5 border-t border-dashed border-black" />;
}

function Line({
    left,
    right,
    bold = false,
}: {
    left: string;
    right: string;
    bold?: boolean;
}) {
    return (
        <div
            className={`flex justify-between gap-2 ${bold ? 'font-bold' : ''}`}
        >
            <span>{left}</span>
            <span className="shrink-0">{right}</span>
        </div>
    );
}
