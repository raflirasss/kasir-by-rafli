import type { ReactNode } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

/**
 * A full-width, touch-sized checkbox row: the whole row is the target.
 */
export function CheckRow({
    checked,
    onChange,
    disabled = false,
    label,
    description,
    className,
}: {
    checked: boolean;
    onChange: (checked: boolean) => void;
    disabled?: boolean;
    label: ReactNode;
    description?: ReactNode;
    className?: string;
}) {
    return (
        <label
            className={cn(
                'flex min-h-11 items-start gap-3 rounded-md border-2 border-foreground bg-card px-3 py-2.5 text-sm',
                disabled
                    ? 'cursor-not-allowed opacity-60'
                    : 'cursor-pointer hover:bg-muted',
                checked && !disabled && 'bg-sun/40 hover:bg-sun/50',
                className,
            )}
        >
            <Checkbox
                checked={checked}
                disabled={disabled}
                onCheckedChange={(value) => onChange(value === true)}
                className="mt-0.5"
            />
            <span className="grid gap-0.5">
                <span className="font-medium">{label}</span>
                {description && (
                    <span className="text-xs text-muted-foreground">
                        {description}
                    </span>
                )}
            </span>
        </label>
    );
}
