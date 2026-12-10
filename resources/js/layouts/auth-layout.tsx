import AuthLayoutTemplate from '@/layouts/auth/auth-simple-layout';
import type { AuthLayoutProps } from '@/types';

export default function AuthLayout({
    title = '',
    description = '',
    size = 'sm',
    children,
}: AuthLayoutProps) {
    return (
        <AuthLayoutTemplate title={title} description={description} size={size}>
            {children}
        </AuthLayoutTemplate>
    );
}
