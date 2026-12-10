import { Link, router, usePage } from '@inertiajs/react';
import { Check, ChevronsUpDown, Plus, Store } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { create as onboarding } from '@/routes/onboarding';
import { select } from '@/routes/tenants';

export function TenantSwitcher() {
    const { tenant, tenants } = usePage().props.tenancy;

    if (!tenant) {
        return null;
    }

    const switchTo = (tenantId: string) => {
        if (tenantId !== tenant.id) {
            router.post(select.url(), { tenant_id: tenantId });
        }
    };

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <SidebarMenuButton
                            size="lg"
                            className="border-2 border-foreground bg-card data-[state=open]:bg-sun"
                            data-test="tenant-switcher"
                        >
                            <div className="flex aspect-square size-8 items-center justify-center rounded-sm bg-lilac text-ink">
                                <Store className="size-4" />
                            </div>
                            <div className="grid flex-1 text-left text-sm leading-tight">
                                <span className="truncate font-semibold">
                                    {tenant.name}
                                </span>
                                <span className="truncate text-xs text-muted-foreground">
                                    {tenant.business_type}
                                </span>
                            </div>
                            <ChevronsUpDown className="ml-auto size-4" />
                        </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className="w-(--radix-dropdown-menu-trigger-width) min-w-60"
                        align="start"
                    >
                        <DropdownMenuLabel className="text-xs text-muted-foreground">
                            Bisnis Anda
                        </DropdownMenuLabel>
                        {tenants.map((item) => (
                            <DropdownMenuItem
                                key={item.id}
                                onSelect={() => switchTo(item.id)}
                                className="cursor-pointer"
                            >
                                <span className="truncate">{item.name}</span>
                                {item.id === tenant.id && (
                                    <Check className="ml-auto size-4" />
                                )}
                            </DropdownMenuItem>
                        ))}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                            <Link
                                href={onboarding()}
                                className="w-full cursor-pointer"
                            >
                                <Plus className="size-4" />
                                Tambah bisnis
                            </Link>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
