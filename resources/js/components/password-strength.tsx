import { cn } from '@/lib/utils';

type Level = {
    label: string;
    bars: number;
    color: string;
};

/**
 * A hint only: the server decides what is accepted (at least 8
 * characters, letters and numbers, not found in known data leaks).
 */
export function passwordStrength(password: string): Level | null {
    if (password === '') {
        return null;
    }

    if (password.length < 8) {
        return {
            label: 'Terlalu pendek (minimal 8)',
            bars: 1,
            color: 'bg-destructive',
        };
    }

    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
        return {
            label: 'Lemah (harus ada huruf dan angka)',
            bars: 1,
            color: 'bg-orange-400',
        };
    }

    const kinds = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((re) =>
        re.test(password),
    ).length;

    if (kinds === 4 && password.length >= 12) {
        return { label: 'Sangat kuat', bars: 3, color: 'bg-emerald-500' };
    }

    if (kinds >= 3 || password.length >= 12) {
        return { label: 'Kuat', bars: 2, color: 'bg-lime-400' };
    }

    return { label: 'Lemah', bars: 1, color: 'bg-orange-400' };
}

export default function PasswordStrength({ password }: { password: string }) {
    const level = passwordStrength(password);

    if (!level) {
        return null;
    }

    return (
        <div className="grid gap-1" aria-live="polite">
            <div className="grid grid-cols-3 gap-1">
                {[1, 2, 3].map((bar) => (
                    <div
                        key={bar}
                        className={cn(
                            'h-2 rounded-sm border-2 border-foreground',
                            bar <= level.bars ? level.color : 'bg-background',
                        )}
                    />
                ))}
            </div>
            <p className="text-xs font-semibold">
                Kekuatan kata sandi: {level.label}
            </p>
            {level.bars === 2 && (
                <p className="text-xs text-muted-foreground">
                    Tambah huruf besar, angka, simbol, atau buat lebih panjang
                    (12+) agar lebih kuat.
                </p>
            )}
        </div>
    );
}
