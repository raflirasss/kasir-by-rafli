import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function EmptyState({
    icon: Icon,
    title,
    description,
    children,
}: {
    icon: LucideIcon;
    title: string;
    description?: string;
    children?: ReactNode;
}) {
    return (
        <div className="flex flex-col items-center gap-3 rounded-lg border-2 border-dashed border-foreground/50 px-6 py-10 text-center">
            <div className="flex size-11 items-center justify-center rounded-md border-2 border-foreground bg-sun text-ink">
                <Icon className="size-5" />
            </div>
            <div>
                <p className="font-display text-base font-bold">{title}</p>
                {description && (
                    <p className="mt-1 text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {children}
        </div>
    );
}
