import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    return (
        <>
            <div className="flex aspect-square size-9 items-center justify-center rounded-md border-2 border-foreground bg-sun text-ink shadow-brutal-sm">
                <AppLogoIcon className="size-5 fill-current" />
            </div>
            <div className="ml-1 grid flex-1 text-left leading-none">
                <span className="truncate font-display text-base font-bold tracking-tight">
                    Kasir
                </span>
                <span className="truncate text-[11px] font-medium text-muted-foreground">
                    by Rafli
                </span>
            </div>
        </>
    );
}
