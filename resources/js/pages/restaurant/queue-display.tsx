import { Head } from '@inertiajs/react';
import { useLiveReload } from '@/lib/realtime';

type Props = {
    business: string;
    branch: string;
    /** Public channel that only says "look again". */
    channel: string;
    preparing: number[];
    ready: number[];
};

/**
 * The screen customers watch: numbers being made and numbers to collect.
 * Opened on a TV or tablet with the branch's secret link; no names, items
 * or amounts.
 */
export default function QueueScreen({
    business,
    branch,
    channel,
    preparing,
    ready,
}: Props) {
    const live = useLiveReload({
        channel,
        event: 'queue.changed',
        only: ['preparing', 'ready'],
        fallbackMs: 5_000,
    });

    return (
        <>
            <Head title={`Antrian · ${branch}`} />
            <main className="grid min-h-svh grid-rows-[auto_1fr] bg-background text-foreground">
                <header className="flex items-center justify-between border-b-4 border-foreground bg-sun px-6 py-4 text-ink">
                    <div>
                        <p className="text-sm font-semibold tracking-wide uppercase">
                            {business}
                        </p>
                        <h1 className="font-display text-3xl font-bold">
                            Antrian · {branch}
                        </h1>
                    </div>
                    <span
                        className="size-3 rounded-full border-2 border-foreground"
                        style={{ background: live ? '#22c55e' : '#a3a3a3' }}
                        title={
                            live ? 'Terhubung langsung' : 'Diperbarui berkala'
                        }
                    />
                </header>
                <div className="grid gap-0 md:grid-cols-[2fr_3fr]">
                    <section
                        aria-label="Sedang dibuat"
                        className="border-b-4 border-foreground p-6 md:border-r-4 md:border-b-0"
                    >
                        <h2 className="mb-4 text-2xl font-bold">
                            Sedang dibuat
                        </h2>
                        <ul className="flex flex-wrap gap-3">
                            {preparing.map((number) => (
                                <li
                                    key={number}
                                    className="num rounded-md border-2 border-foreground bg-card px-4 py-2 font-display text-4xl font-bold"
                                >
                                    {number}
                                </li>
                            ))}
                        </ul>
                    </section>
                    <section
                        aria-label="Silakan ambil"
                        className="bg-lilac p-6 text-ink"
                    >
                        <h2 className="mb-4 text-2xl font-bold">
                            Silakan ambil
                        </h2>
                        <ul className="flex flex-wrap gap-4">
                            {ready.map((number) => (
                                <li
                                    key={number}
                                    className="num rounded-md border-4 border-foreground bg-card px-6 py-3 font-display text-7xl font-bold shadow-[6px_6px_0_0_var(--foreground)]"
                                >
                                    {number}
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            </main>
        </>
    );
}
