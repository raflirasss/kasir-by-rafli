import { Link } from '@inertiajs/react';
import {
    UserRound,
    ChartColumn,
    Boxes,
    Building2,
    CloudAlert,
    History,
    LayoutGrid,
    MapPin,
    Package,
    ReceiptText,
    ShieldCheck,
    ShoppingCart,
    Users,
    Wallet,
    ShoppingBasket,
    ChefHat,
    UtensilsCrossed,
    NotebookPen,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { TenantSwitcher } from '@/components/tenant-switcher';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { usePermissions } from '@/hooks/use-permissions';
import { dashboard, pos } from '@/routes';
import { index as inventory } from '@/routes/inventory';
import { index as kitchen } from '@/routes/kitchen';
import { index as restaurant } from '@/routes/restaurant';
import { index as purchases } from '@/routes/inventory/purchases';
import { index as offlineConflicts } from '@/routes/offline-conflicts';
import { index as products } from '@/routes/catalog/products';
import { index as openOrders } from '@/routes/open-orders';
import { index as orders } from '@/routes/orders';
import { index as customers } from '@/routes/customers';
import { index as reports } from '@/routes/reports';
import { index as shifts } from '@/routes/shifts';
import { index as activity } from '@/routes/activity';
import { index as branches } from '@/routes/branches';
import { edit as business } from '@/routes/business';
import { index as roles } from '@/routes/roles';
import { index as team } from '@/routes/team';
import type { NavItem } from '@/types';

const navItems: NavItem[] = [
    { title: 'Dasbor', href: dashboard(), icon: LayoutGrid },
    { title: 'Kasir', href: pos(), icon: ShoppingCart, permission: 'pos.use' },
    {
        title: 'Tagihan',
        href: openOrders(),
        icon: NotebookPen,
        permission: 'pos.use',
    },
    {
        title: 'Transaksi',
        href: orders(),
        icon: ReceiptText,
        permission: 'order.view',
    },
    {
        title: 'Laporan',
        href: reports(),
        icon: ChartColumn,
        permission: 'report.view',
    },
    {
        title: 'Pelanggan',
        href: customers(),
        icon: UserRound,
        permission: 'customer.manage',
    },
    {
        title: 'Shift',
        href: shifts(),
        icon: Wallet,
        permission: ['pos.use', 'shift.view'],
    },
    {
        title: 'Dapur',
        href: kitchen(),
        icon: ChefHat,
        permission: 'kitchen.use',
    },
    {
        title: 'Stok',
        href: inventory(),
        icon: Boxes,
        permission: 'inventory.view',
    },
    {
        title: 'Pembelian',
        href: purchases(),
        icon: ShoppingBasket,
        permission: 'purchasing.manage',
    },
    {
        title: 'Transaksi offline',
        href: offlineConflicts(),
        icon: CloudAlert,
        permission: 'offline.resolve',
    },
    {
        title: 'Meja & dapur',
        href: restaurant(),
        icon: UtensilsCrossed,
        permission: 'restaurant.manage',
    },
    {
        title: 'Produk',
        href: products(),
        icon: Package,
        permission: 'catalog.view',
    },
    {
        title: 'Cabang',
        href: branches(),
        icon: MapPin,
        permission: 'branch.view',
    },
    { title: 'Tim', href: team(), icon: Users, permission: 'member.view' },
    {
        title: 'Peran & Izin',
        href: roles(),
        icon: ShieldCheck,
        permission: 'role.view',
    },
    {
        title: 'Aktivitas',
        href: activity(),
        icon: History,
        permission: 'audit.view',
    },
    {
        title: 'Profil Bisnis',
        href: business(),
        icon: Building2,
        permission: 'tenant.update',
    },
];

export function AppSidebar() {
    const { can } = usePermissions();

    const visible = navItems.filter(
        (item) =>
            !item.permission ||
            [item.permission].flat().some((permission) => can(permission)),
    );

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader className="gap-3">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                <TenantSwitcher />
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={visible} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
