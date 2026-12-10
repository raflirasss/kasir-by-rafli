import { Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';

export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

export function Pager({ page }: { page: Paginated<unknown> }) {
    if (!page.prev_page_url && !page.next_page_url) {
        return null;
    }

    return (
        <div className="flex items-center justify-between gap-3">
            {page.prev_page_url ? (
                <Button asChild variant="outline" size="sm">
                    <Link href={page.prev_page_url} preserveScroll>
                        Sebelumnya
                    </Link>
                </Button>
            ) : (
                <span />
            )}
            <span className="num text-sm text-muted-foreground">
                Halaman {page.current_page} dari {page.last_page}
            </span>
            {page.next_page_url ? (
                <Button asChild variant="outline" size="sm">
                    <Link href={page.next_page_url} preserveScroll>
                        Berikutnya
                    </Link>
                </Button>
            ) : (
                <span />
            )}
        </div>
    );
}
