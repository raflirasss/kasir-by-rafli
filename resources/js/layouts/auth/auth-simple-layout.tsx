import { Link } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { cn } from '@/lib/utils';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

/**
 * Focused, single-task screen: sign-in, registration, onboarding and the
 * invitation landing page.
 */
export default function AuthSimpleLayout({
    children,
    title,
    description,
    size = 'sm',
}: AuthLayoutProps) {
    return (
        <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background p-4 sm:p-6 md:p-10">
            <Link
                href={home()}
                className="flex items-center gap-2.5"
                aria-label="Kasir by Rafli"
            >
                <span className="flex size-10 items-center justify-center rounded-md border-2 border-foreground bg-sun text-ink shadow-brutal-sm">
                    <AppLogoIcon className="size-5 fill-current" />
                </span>
                <span className="font-display text-xl font-bold tracking-tight">
                    Kasir{' '}
                    <span className="font-medium text-muted-foreground">
                        by Rafli
                    </span>
                </span>
            </Link>

            <div
                className={cn(
                    'w-full rounded-lg border-2 border-foreground bg-card p-5 shadow-brutal-lg sm:p-8',
                    size === 'lg' ? 'max-w-2xl' : 'max-w-md',
                )}
            >
                <div className="mb-6 grid gap-1.5">
                    <h1 className="text-2xl font-bold tracking-tight">
                        {title}
                    </h1>
                    {description && (
                        <p className="text-sm text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
                {children}
            </div>
        </div>
    );
}
