import type { ComponentProps } from 'react';
import { Input } from '@/components/ui/input';
import { formatNumber, parseRupiah } from '@/lib/money';
import { cn } from '@/lib/utils';

/**
 * Rupiah input: shows thousands separators, stores an integer, opens the
 * numeric keypad on phones and tablets.
 */
export function MoneyInput({
    value,
    onValueChange,
    className,
    ...props
}: Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type'> & {
    value: number | null;
    onValueChange: (value: number) => void;
}) {
    return (
        <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                Rp
            </span>
            <Input
                {...props}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={value === null ? '' : formatNumber(value)}
                onChange={(event) =>
                    onValueChange(parseRupiah(event.target.value))
                }
                className={cn('num pl-10', className)}
            />
        </div>
    );
}
