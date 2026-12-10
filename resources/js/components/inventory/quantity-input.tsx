import { useState } from 'react';
import type { ComponentProps } from 'react';
import { Input } from '@/components/ui/input';
import { formatQuantity, parseQuantityInput } from '@/lib/quantity';

/**
 * A quantity field that accepts "1.250,5" and reports "1250.5". What the
 * user typed stays as typed; `onValueChange` gets "" while it is not a
 * valid quantity.
 */
export function QuantityInput({
    value,
    onValueChange,
    ...props
}: Omit<ComponentProps<typeof Input>, 'value' | 'onChange'> & {
    value: string;
    onValueChange: (value: string) => void;
}) {
    const [text, setText] = useState(() =>
        value === '' ? '' : formatQuantity(value),
    );

    return (
        <Input
            inputMode="decimal"
            autoComplete="off"
            {...props}
            value={text}
            onChange={(event) => {
                setText(event.target.value);
                onValueChange(parseQuantityInput(event.target.value));
            }}
            className={`num ${props.className ?? ''}`}
        />
    );
}
