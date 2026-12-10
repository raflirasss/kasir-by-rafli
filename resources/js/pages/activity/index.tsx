import { Head, Link, usePage } from '@inertiajs/react';
import { History } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatDateTime } from '@/lib/format';
import { index } from '@/routes/activity';

type Log = {
    id: string;
    event: string;
    label: string;
    actor: string | null;
    detail: string | null;
    created_at: string;
};

type Props = {
    logs: {
        data: Log[];
        prev_page_url: string | null;
        next_page_url: string | null;
    };
};

export default function ActivityIndex({ logs }: Props) {
    const timezone = usePage().props.tenancy.tenant?.timezone;

    return (
        <>
            <Head title="Aktivitas" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title="Aktivitas"
                    description="Catatan permanen setiap perubahan penting di bisnis ini. Tidak dapat diubah atau dihapus."
                />

                {logs.data.length === 0 ? (
                    <EmptyState icon={History} title="Belum ada aktivitas" />
                ) : (
                    <Card className="py-0">
                        <CardContent className="px-0">
                            <ul className="divide-y-2 divide-foreground">
                                {logs.data.map((log) => (
                                    <li
                                        key={log.id}
                                        className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold">
                                                {log.label}
                                                {log.detail && (
                                                    <span className="font-normal text-muted-foreground">
                                                        {' '}
                                                        · {log.detail}
                                                    </span>
                                                )}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                oleh {log.actor ?? 'Sistem'}
                                            </p>
                                        </div>
                                        <time
                                            dateTime={log.created_at}
                                            className="num shrink-0 text-xs text-muted-foreground"
                                        >
                                            {formatDateTime(
                                                log.created_at,
                                                timezone,
                                            )}
                                        </time>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                )}

                {(logs.prev_page_url || logs.next_page_url) && (
                    <div className="flex justify-between">
                        {logs.prev_page_url ? (
                            <Button asChild variant="outline" size="sm">
                                <Link href={logs.prev_page_url}>
                                    Lebih baru
                                </Link>
                            </Button>
                        ) : (
                            <span />
                        )}
                        {logs.next_page_url && (
                            <Button asChild variant="outline" size="sm">
                                <Link href={logs.next_page_url}>
                                    Lebih lama
                                </Link>
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}

ActivityIndex.layout = {
    breadcrumbs: [{ title: 'Aktivitas', href: index() }],
};
