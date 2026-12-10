import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    ChartColumn,
    CloudOff,
    Gift,
    Package,
    ShoppingCart,
    UtensilsCrossed,
    History,
    LockKeyhole,
    MapPin,
    ShieldCheck,
    Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { dashboard, login, register } from '@/routes';

type Feature = {
    icon: LucideIcon;
    title: string;
    body: string;
    tone?: 'lilac' | 'coral' | 'sun';
    span?: string;
};

/** What works today. Upcoming modules are listed separately, labelled as such. */
const available: Feature[] = [
    {
        icon: ShoppingCart,
        title: 'Kasir (POS)',
        body: 'Tunai, kartu EDC, dan bayar campur; tahan keranjang, diskon, shift kas yang bisa direkonsiliasi.',
        tone: 'sun',
        span: 'md:col-span-2',
    },
    {
        icon: CloudOff,
        title: 'Mode offline',
        body: 'Tetap jualan saat internet putus; transaksi dikirim otomatis saat online.',
    },
    {
        icon: Package,
        title: 'Produk & stok',
        body: 'Stok berbasis buku besar, resep, pembelian dari supplier, dan transfer antar cabang.',
    },
    {
        icon: UtensilsCrossed,
        title: 'Restoran',
        body: 'Meja, layar dapur, nomor antrian, tagihan, dan pesan lewat QR meja.',
        tone: 'lilac',
    },
    {
        icon: ChartColumn,
        title: 'Laporan',
        body: 'Penjualan, refund, metode bayar, produk terlaris, dan laba kotor; unduh CSV.',
    },
    {
        icon: Gift,
        title: 'Pelanggan & poin',
        body: 'Poin belanja untuk pelanggan, dengan persetujuan mereka; data bisa diunduh atau dihapus atas permintaan.',
        tone: 'coral',
    },
    {
        icon: MapPin,
        title: 'Multi-cabang',
        body: 'Kelola semua lokasi usaha dari satu akun. Pindah cabang dalam satu ketukan.',
    },
    {
        icon: Users,
        title: 'Tim & undangan',
        body: 'Undang karyawan lewat email, atur siapa bekerja di cabang mana.',
    },
    {
        icon: ShieldCheck,
        title: 'Peran & izin',
        body: 'Pemilik, admin, manajer, kasir, atau peran buatan Anda sendiri.',
    },
    {
        icon: LockKeyhole,
        title: 'Data terisolasi',
        body: 'Data tiap bisnis dipisah sampai ke tingkat basis data.',
        tone: 'coral',
    },
    {
        icon: History,
        title: 'Jejak aktivitas',
        body: 'Setiap perubahan penting tercatat permanen dan tidak bisa dihapus.',
    },
];

const upcoming = ['QRIS', 'Paket langganan'];

export default function Welcome() {
    const { auth } = usePage().props;

    return (
        <>
            <Head title="Semua Bisnis, Satu Platform" />
            <div className="min-h-svh bg-background text-foreground">
                <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
                    <Link
                        href="/"
                        className="flex items-center gap-2.5"
                        aria-label="Kasir by Rafli"
                    >
                        <span className="flex size-10 items-center justify-center rounded-md border-2 border-foreground bg-sun text-ink shadow-brutal-sm">
                            <AppLogoIcon className="size-5 fill-current" />
                        </span>
                        <span className="font-display text-xl font-bold tracking-tight">
                            Kasir{' '}
                            <span className="hidden font-medium text-muted-foreground sm:inline">
                                by Rafli
                            </span>
                        </span>
                    </Link>
                    <nav className="flex items-center gap-2">
                        {auth.user ? (
                            <Button asChild>
                                <Link href={dashboard()}>
                                    Buka dasbor
                                    <ArrowRight />
                                </Link>
                            </Button>
                        ) : (
                            <>
                                <Button asChild variant="ghost">
                                    <Link href={login()}>Masuk</Link>
                                </Button>
                                <Button asChild>
                                    <Link href={register()}>Daftar</Link>
                                </Button>
                            </>
                        )}
                    </nav>
                </header>

                <main className="mx-auto grid w-full max-w-6xl gap-4 px-4 pb-16 sm:px-6">
                    <section className="grid gap-4 md:grid-cols-3">
                        <Card
                            tone="sun"
                            className="justify-between gap-10 py-8 md:col-span-2 md:py-12"
                        >
                            <CardHeader className="gap-5 px-6 md:px-10">
                                <Badge variant="dark">
                                    Untuk UMKM Indonesia
                                </Badge>
                                <h1 className="text-5xl leading-[0.95] font-bold tracking-tight sm:text-6xl lg:text-7xl">
                                    Semua Bisnis,
                                    <br />
                                    Satu Platform.
                                </h1>
                                <p className="max-w-lg text-base sm:text-lg">
                                    Kafe, toko, laundry, bengkel, atau salon:
                                    satu aplikasi untuk mengelola cabang, tim,
                                    dan hak akses Anda.
                                </p>
                            </CardHeader>
                            <CardContent className="flex flex-wrap gap-3 px-6 md:px-10">
                                <Button asChild size="lg" variant="dark">
                                    <Link
                                        href={
                                            auth.user ? dashboard() : register()
                                        }
                                    >
                                        {auth.user
                                            ? 'Buka dasbor'
                                            : 'Mulai sekarang'}
                                        <ArrowRight />
                                    </Link>
                                </Button>
                                {!auth.user && (
                                    <Button asChild size="lg" variant="outline">
                                        <Link href={login()}>
                                            Saya sudah punya akun
                                        </Link>
                                    </Button>
                                )}
                            </CardContent>
                        </Card>

                        <Card tone="ink" className="justify-between py-8">
                            <CardHeader className="gap-3 px-6">
                                <span className="text-sm font-semibold opacity-70">
                                    Sedang dibangun
                                </span>
                                <CardTitle className="text-2xl">
                                    Modul berikutnya
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="px-6">
                                <ul className="flex flex-wrap gap-2">
                                    {upcoming.map((item) => (
                                        <li
                                            key={item}
                                            className="rounded-sm border-2 border-background/60 px-2 py-0.5 text-xs font-semibold"
                                        >
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                                <p className="mt-4 text-sm opacity-70">
                                    Belum tersedia. Fitur di bawah ini sudah
                                    bisa dipakai.
                                </p>
                            </CardContent>
                        </Card>
                    </section>

                    <section
                        aria-label="Fitur yang sudah tersedia"
                        className="grid gap-4 sm:grid-cols-2 md:grid-cols-3"
                    >
                        {available.map((feature) => (
                            <Card
                                key={feature.title}
                                tone={feature.tone}
                                className={feature.span}
                            >
                                <CardHeader className="gap-3">
                                    <span className="flex size-10 items-center justify-center rounded-md border-2 border-current">
                                        <feature.icon className="size-5" />
                                    </span>
                                    <CardTitle className="text-xl">
                                        {feature.title}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="text-sm">
                                    {feature.body}
                                </CardContent>
                            </Card>
                        ))}
                    </section>
                </main>

                <footer className="border-t-2 border-foreground">
                    <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-sm sm:px-6">
                        <span className="font-display font-bold">
                            Kasir by Rafli
                        </span>
                        <span className="text-muted-foreground">
                            Semua Bisnis, Satu Platform.
                        </span>
                    </div>
                </footer>
            </div>
        </>
    );
}
