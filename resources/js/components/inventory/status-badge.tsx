import { Badge } from '@/components/ui/badge';

const variants = {
    ordered: 'secondary',
    partial: 'default',
    in_transit: 'default',
    received: 'outline',
    closed: 'muted',
    cancelled: 'muted',
} as const;

/** Status of a purchase order or a transfer. */
export function DocumentStatus({
    status,
    label,
}: {
    status: string;
    label: string;
}) {
    return (
        <Badge variant={variants[status as keyof typeof variants] ?? 'outline'}>
            {label}
        </Badge>
    );
}
