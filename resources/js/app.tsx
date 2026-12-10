import { createInertiaApp } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import { registerServiceWorker } from '@/lib/pwa';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';

const appName = import.meta.env.VITE_APP_NAME || 'Kasir by Rafli';

/** Single-task screens shown without the app shell. */
const focusedPages = ['team/invitation'];

void createInertiaApp({
    title: (title) => (title ? `${title} · ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
            case name === 'orders/receipt':
            case name === 'restaurant/qr':
            case name === 'restaurant/queue-display':
            case name.startsWith('guest/'):
                return null;
            case name.startsWith('auth/'):
            case name.startsWith('onboarding/'):
            case focusedPages.includes(name):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#171717',
    },
});

// This will set light / dark mode on load...
initializeTheme();

registerServiceWorker();
