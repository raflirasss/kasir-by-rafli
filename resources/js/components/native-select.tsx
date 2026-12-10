import { ChevronDown } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * A styled native <select>: fastest to operate on touch devices and with a
 * keyboard, which matters more here than a custom dropdown.
 */
export function NativeSelect({
    className,
    children,
    ...props
}: ComponentProps<'select'>) {
    return (
        <div className="relative">
            <select
                className={cn(
                    'h-10 w-full appearance-none rounded-md border-2 border-foreground bg-card px-3 pr-9 text-base transition-shadow outline-none focus-visible:shadow-brutal-sm disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-sm',
                    className,
                )}
                {...props}
            >
                {children}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" />
        </div>
    );
}
