import { useForm } from '@inertiajs/react';
import { Ban } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { Field } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { firstError } from '@/lib/errors';

/**
 * A destructive step that needs a written reason (cancelling an order or a
 * transfer). Posts `{ reason }` to `url`.
 */
export function ReasonDialog({
    url,
    title,
    description,
    confirmLabel,
    placeholder,
    onClose,
}: {
    url: string;
    title: string;
    description: ReactNode;
    confirmLabel: string;
    placeholder: string;
    onClose: () => void;
}) {
    const form = useForm({ reason: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(url, { preserveScroll: true, onSuccess: onClose });
    };

    const other = Object.entries(form.errors).find(([key]) => key !== 'reason');

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                        <DialogDescription>{description}</DialogDescription>
                    </DialogHeader>
                    <Field
                        label="Alasan"
                        htmlFor="end-reason"
                        error={form.errors.reason}
                    >
                        <Input
                            id="end-reason"
                            value={form.data.reason}
                            onChange={(event) =>
                                form.setData('reason', event.target.value)
                            }
                            placeholder={placeholder}
                            maxLength={200}
                            required
                            autoFocus
                        />
                    </Field>
                    {other && (
                        <p className="text-sm text-destructive">
                            {firstError(form.errors)}
                        </p>
                    )}
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Kembali
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={form.processing}
                        >
                            {form.processing ? <Spinner /> : <Ban />}
                            {confirmLabel}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
