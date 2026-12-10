import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    Check,
    History,
    MapPin,
    ScanBarcode,
    ShieldCheck,
    UserPlus,
    Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePermissions } from '@/hooks/use-permissions';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { index as activity } from '@/routes/activity';
import { index as branches } from '@/routes/branches';
import { edit as business } from '@/routes/business';
import { index as roles } from '@/routes/roles';
import { index as team } from '@/routes/team';

type ActivityItem = {
    id: string;
    label: string;
    actor: string | null;
    detail: string | null;
    created_at: string;
};

type Props = {
    business: {
        name: string;
        type: string;
        timezone: string;
        currency: string;
        city: string | null;
    };
    stats: {
        branches: number;
        members: number | null;
        pending_invitations: number | null;
        roles: number | null;
    };
    setup: {
        profile_complete: boolean;
        has_team: boolean | null;
        has_multiple_branches: boolean;
    };
    recentActivity: ActivityItem[] | null;
};

function Stat({
    label,
    value,
    icon: Icon,
    tone,
}: {
    label: string;
    value: number;
    icon: LucideIcon;
    tone?: 'lilac' | 'coral';
}) {
    return (
        <Card tone={tone} className="justify-between gap-6">
            <CardHeader className="flex-row items-center justify-between">
                <span className="text-sm font-semibold">{label}</span>
                <Icon className="size-5" />
            </CardHeader>
            <CardContent>
                <span className="num font-display text-5xl font-bold">
                    {value}
                </span>
            </CardContent>
        </Card>
    );
}

function SetupStep({
    done,
    title,
    href,
}: {
    done: boolean;
    title: string;
    href: ComponentProps<typeof Link>['href'];
}) {
    return (
        <li>
            <Link
                href={href}
                className="group flex min-h-11 items-center gap-3 rounded-md border-2 border-foreground bg-card px-3 py-2 text-sm font-medium hover:bg-sun hover:text-ink"
            >
                <span
                    className={cn(
                        'flex size-5 shrink-0 items-center justify-center rounded-sm border-2 border-current',
                        done && 'bg-foreground text-background',
                    )}
                >
                    {done && <Check className="size-3.5" strokeWidth={3} />}
                </span>
                <span
                    className={cn('flex-1', done && 'line-through opacity-60')}
                >
                    {title}
                </span>
                <ArrowUpRight className="size-4 opacity-0 group-hover:opacity-100" />
            </Link>
        </li>
    );
}

export default function Dashboard({
    business: profile,
    stats,
    setup,
    recentActivity,
}: Props) {
    const { auth, tenancy } = usePage().props;
    const { can } = usePermissions();
    const firstName = auth.user.name.split(' ')[0];
    // Members without any management permission have nothing to set up.
    const hasSetupSteps =
        can('tenant.update') || setup.has_team !== null || can('branch.view');

    return (
        <>
            <Head title="Dasbor" />
            <div className="grid auto-rows-min gap-4 p-4 md:grid-cols-6 md:p-6">
                {/* Hero */}
                <Card
                    tone="sun"
                    className="justify-between gap-8 md:col-span-4"
                >
                    <CardHeader className="gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="dark">{profile.type}</Badge>
                            {tenancy.membership?.roles.map((role) => (
                                <Badge key={role} variant="outline">
                                    {role}
                                </Badge>
                            ))}
                        </div>
                        <h1 className="text-3xl leading-[1.05] font-bold sm:text-4xl">
                            Halo, {firstName}.
                            <br />
                            {profile.name} siap dikelola.
                        </h1>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                        {can('branch.manage') && (
                            <Button asChild variant="dark">
                                <Link href={branches()}>
                                    <MapPin />
                                    Kelola cabang
                                </Link>
                            </Button>
                        )}
                        {can('member.invite') && (
                            <Button asChild variant="outline">
                                <Link href={team()}>
                                    <UserPlus />
                                    Undang tim
                                </Link>
                            </Button>
                        )}
                        {can('role.view') && (
                            <Button asChild variant="outline">
                                <Link href={roles()}>
                                    <ShieldCheck />
                                    Peran &amp; izin
                                </Link>
                            </Button>
                        )}
                    </CardContent>
                </Card>

                {/* Working context */}
                <Card tone="ink" className="justify-between md:col-span-2">
                    <CardHeader>
                        <span className="text-sm font-semibold opacity-70">
                            Cabang aktif
                        </span>
                        <CardTitle className="text-2xl">
                            {tenancy.currentBranch?.name ?? 'Belum ada cabang'}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-1 text-sm">
                        <div className="flex justify-between gap-4">
                            <span className="opacity-70">Kode</span>
                            <span className="font-semibold">
                                {tenancy.currentBranch?.code ?? '—'}
                            </span>
                        </div>
                        <div className="flex justify-between gap-4">
                            <span className="opacity-70">Zona waktu</span>
                            <span className="font-semibold">
                                {profile.timezone}
                            </span>
                        </div>
                        <div className="flex justify-between gap-4">
                            <span className="opacity-70">Mata uang</span>
                            <span className="font-semibold">
                                {profile.currency}
                            </span>
                        </div>
                    </CardContent>
                </Card>

                {/* Figures */}
                <div className="grid grid-cols-2 gap-4 md:col-span-6 lg:grid-cols-4">
                    <Stat
                        label="Cabang aktif"
                        value={stats.branches}
                        icon={MapPin}
                    />
                    {stats.members !== null && (
                        <Stat
                            label="Anggota tim"
                            value={stats.members}
                            icon={Users}
                            tone="lilac"
                        />
                    )}
                    {stats.pending_invitations !== null && (
                        <Stat
                            label="Undangan tertunda"
                            value={stats.pending_invitations}
                            icon={UserPlus}
                            tone={
                                stats.pending_invitations > 0
                                    ? 'coral'
                                    : undefined
                            }
                        />
                    )}
                    {stats.roles !== null && (
                        <Stat
                            label="Peran"
                            value={stats.roles}
                            icon={ShieldCheck}
                        />
                    )}
                </div>

                {/* Set-up checklist */}
                {hasSetupSteps && (
                    <Card className="md:col-span-3 lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Lengkapi bisnis Anda</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="grid gap-2">
                                {can('tenant.update') && (
                                    <SetupStep
                                        done={setup.profile_complete}
                                        title="Isi kontak dan alamat bisnis"
                                        href={business()}
                                    />
                                )}
                                {setup.has_team !== null && (
                                    <SetupStep
                                        done={setup.has_team}
                                        title="Undang anggota tim pertama"
                                        href={team()}
                                    />
                                )}
                                {can('branch.view') && (
                                    <SetupStep
                                        done={setup.has_multiple_branches}
                                        title="Tambah cabang kedua (opsional)"
                                        href={branches()}
                                    />
                                )}
                            </ul>
                        </CardContent>
                    </Card>
                )}

                {/* Recent activity */}
                {recentActivity !== null && (
                    <Card className="md:col-span-3 lg:col-span-2">
                        <CardHeader className="flex-row items-center justify-between">
                            <CardTitle>Aktivitas terbaru</CardTitle>
                            <Link
                                href={activity()}
                                className="text-xs font-semibold underline decoration-2 underline-offset-4"
                            >
                                Semua
                            </Link>
                        </CardHeader>
                        <CardContent>
                            <ul className="grid gap-3">
                                {recentActivity.map((item) => (
                                    <li
                                        key={item.id}
                                        className="flex items-start gap-3 text-sm"
                                    >
                                        <History className="mt-0.5 size-4 shrink-0" />
                                        <div className="min-w-0">
                                            <p className="truncate font-medium">
                                                {item.label}
                                                {item.detail && (
                                                    <span className="text-muted-foreground">
                                                        {' '}
                                                        · {item.detail}
                                                    </span>
                                                )}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {item.actor ?? 'Sistem'} ·{' '}
                                                {formatDateTime(
                                                    item.created_at,
                                                    profile.timezone,
                                                )}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                )}

                {/* What is not here yet: stated plainly, no invented figures. */}
                <Card
                    tone="lilac"
                    className="justify-between md:col-span-6 lg:col-span-2"
                >
                    <CardHeader className="gap-3">
                        <div className="flex items-center gap-2">
                            <ScanBarcode className="size-5" />
                            <Badge variant="outline">Tahap berikutnya</Badge>
                        </div>
                        <CardTitle className="text-xl">
                            Penjualan belum tercatat di sini
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm">
                        Modul kasir, produk, dan laporan penjualan sedang
                        dibangun. Setelah aktif, omzet harian dan transaksi
                        tampil di dasbor ini.
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dasbor',
            href: dashboard(),
        },
    ],
};
