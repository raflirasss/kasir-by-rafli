<?php

namespace App\Modules\Access\Support;

use App\Modules\Access\Models\Permission;
use Illuminate\Support\Str;

/**
 * The code-owned list of permissions. Only permissions that are actually
 * enforced somewhere belong here; each phase adds its own. The `permissions`
 * table mirrors this list (see sync()).
 */
final class PermissionCatalog
{
    /**
     * @var array<string, array{label: string, permissions: array<string, array{label: string, description: string}>}>
     */
    private const GROUPS = [
        'tenant' => [
            'label' => 'Bisnis',
            'permissions' => [
                'tenant.update' => [
                    'label' => 'Ubah profil bisnis',
                    'description' => 'Mengubah nama, jenis usaha, zona waktu, dan kontak bisnis.',
                ],
            ],
        ],
        'branch' => [
            'label' => 'Cabang',
            'permissions' => [
                'branch.view' => [
                    'label' => 'Lihat cabang',
                    'description' => 'Membuka halaman daftar cabang.',
                ],
                'branch.manage' => [
                    'label' => 'Kelola cabang',
                    'description' => 'Menambah, mengubah, dan mengarsipkan cabang.',
                ],
            ],
        ],
        'member' => [
            'label' => 'Tim',
            'permissions' => [
                'member.view' => [
                    'label' => 'Lihat anggota tim',
                    'description' => 'Membuka halaman tim dan undangan.',
                ],
                'member.invite' => [
                    'label' => 'Undang anggota',
                    'description' => 'Mengirim dan membatalkan undangan.',
                ],
                'member.manage' => [
                    'label' => 'Kelola anggota',
                    'description' => 'Mengubah peran, akses cabang, dan status anggota.',
                ],
            ],
        ],
        'role' => [
            'label' => 'Peran',
            'permissions' => [
                'role.view' => [
                    'label' => 'Lihat peran',
                    'description' => 'Membuka halaman peran dan izin.',
                ],
                'role.manage' => [
                    'label' => 'Kelola peran',
                    'description' => 'Membuat, mengubah, dan menghapus peran.',
                ],
            ],
        ],
        'catalog' => [
            'label' => 'Produk',
            'permissions' => [
                'catalog.view' => [
                    'label' => 'Lihat produk',
                    'description' => 'Membuka daftar produk, kategori, dan pajak.',
                ],
                'catalog.manage' => [
                    'label' => 'Kelola produk',
                    'description' => 'Menambah, mengubah harga, dan mengarsipkan produk, kategori, dan pajak.',
                ],
            ],
        ],
        'sales' => [
            'label' => 'Penjualan',
            'permissions' => [
                'pos.use' => [
                    'label' => 'Menggunakan kasir',
                    'description' => 'Membuka dan menutup shift sendiri, kas masuk/keluar, dan menerima pembayaran tunai.',
                ],
                'order.view' => [
                    'label' => 'Lihat transaksi',
                    'description' => 'Melihat riwayat transaksi di cabang yang dapat diakses.',
                ],
                'discount.apply' => [
                    'label' => 'Beri diskon',
                    'description' => 'Memakai diskon yang sudah disiapkan pada transaksi di kasir.',
                ],
                'order.void' => [
                    'label' => 'Batalkan transaksi',
                    'description' => 'Membatalkan transaksi selama shift-nya masih terbuka. Alasan wajib diisi.',
                ],
                'order.refund' => [
                    'label' => 'Refund transaksi',
                    'description' => 'Mengembalikan uang transaksi yang shift-nya sudah ditutup. Uang tunai keluar dari shift Anda yang sedang buka.',
                ],
                'shift.view' => [
                    'label' => 'Lihat semua shift',
                    'description' => 'Melihat shift semua kasir, termasuk selisih kas saat tutup.',
                ],
                'offline.resolve' => [
                    'label' => 'Putuskan transaksi offline',
                    'description' => 'Menerima atau menolak transaksi offline yang tidak bisa diterapkan otomatis saat sinkron.',
                ],
                'shift.manage' => [
                    'label' => 'Tutup shift kasir lain',
                    'description' => 'Menutup shift yang ditinggal kasir lain dengan menghitung laci.',
                ],
            ],
        ],
        'inventory' => [
            'label' => 'Stok',
            'permissions' => [
                'inventory.view' => [
                    'label' => 'Lihat stok',
                    'description' => 'Melihat stok, nilai persediaan, dan riwayat pergerakan stok cabang yang dapat diakses.',
                ],
                'inventory.manage' => [
                    'label' => 'Kelola stok',
                    'description' => 'Menambah barang dan bahan, mengatur resep, menyesuaikan stok, mencatat barang rusak, stok opname, dan transfer stok antar cabang.',
                ],
                'purchasing.manage' => [
                    'label' => 'Kelola pembelian',
                    'description' => 'Mengelola supplier, membuat dan membatalkan purchase order, dan mencatat penerimaan barang di cabang yang dapat diakses.',
                ],
            ],
        ],
        'restaurant' => [
            'label' => 'Restoran',
            'permissions' => [
                'restaurant.manage' => [
                    'label' => 'Kelola meja & dapur',
                    'description' => 'Mengatur meja, layar dapur, dan nomor antrian di cabang yang dapat diakses.',
                ],
                'kitchen.use' => [
                    'label' => 'Layar dapur',
                    'description' => 'Melihat pesanan yang masuk ke dapur dan mengubah statusnya (diproses, siap, selesai).',
                ],
            ],
        ],
        'customer' => [
            'label' => 'Pelanggan',
            'permissions' => [
                'customer.manage' => [
                    'label' => 'Kelola pelanggan & poin',
                    'description' => 'Melihat daftar dan riwayat pelanggan, mengubah data, menghapus data pribadi atas permintaan, mengunduh data pelanggan, menyesuaikan poin, dan mengatur program poin. Kasir tetap bisa mencari dan mendaftarkan pelanggan di layar kasir.',
                ],
            ],
        ],
        'report' => [
            'label' => 'Laporan',
            'permissions' => [
                'report.view' => [
                    'label' => 'Lihat laporan',
                    'description' => 'Melihat dan mengunduh laporan penjualan, refund, metode pembayaran, produk, dan laba kotor cabang yang dapat diakses.',
                ],
            ],
        ],
        'audit' => [
            'label' => 'Aktivitas',
            'permissions' => [
                'audit.view' => [
                    'label' => 'Lihat log aktivitas',
                    'description' => 'Melihat riwayat perubahan di bisnis ini.',
                ],
            ],
        ],
    ];

    /**
     * Roles every new tenant starts with. `owner` grants everything and is
     * locked; the others are ordinary roles the tenant may edit.
     *
     * @var array<string, array{name: string, description: string, grants_all: bool, permissions: list<string>|'*'}>
     */
    public const ROLE_TEMPLATES = [
        'owner' => [
            'name' => 'Pemilik',
            'description' => 'Akses penuh ke seluruh bisnis. Tidak dapat diubah.',
            'grants_all' => true,
            'permissions' => [],
        ],
        'admin' => [
            'name' => 'Admin',
            'description' => 'Mengelola cabang, tim, peran, produk, dan penjualan.',
            'grants_all' => false,
            'permissions' => '*',
        ],
        'manager' => [
            'name' => 'Manajer',
            'description' => 'Mengelola produk dan operasional penjualan, memantau cabang dan tim.',
            'grants_all' => false,
            'permissions' => [
                'branch.view', 'member.view', 'member.invite', 'role.view', 'audit.view',
                'catalog.view', 'catalog.manage', 'pos.use', 'discount.apply', 'order.view', 'order.void', 'order.refund', 'shift.view', 'shift.manage', 'offline.resolve',
                'inventory.view', 'inventory.manage', 'purchasing.manage',
                'report.view', 'customer.manage',
                'restaurant.manage', 'kitchen.use',
            ],
        ],
        'cashier' => [
            'name' => 'Kasir',
            'description' => 'Melayani penjualan di kasir dan melihat riwayat transaksi cabangnya.',
            'grants_all' => false,
            'permissions' => ['pos.use', 'order.view', 'kitchen.use'],
        ],
    ];

    /**
     * @return list<string>
     */
    public static function keys(): array
    {
        $keys = [];

        foreach (self::GROUPS as $group) {
            array_push($keys, ...array_keys($group['permissions']));
        }

        return $keys;
    }

    public static function has(string $key): bool
    {
        return in_array($key, self::keys(), true);
    }

    /**
     * For the role editor.
     *
     * @return list<array{key: string, label: string, permissions: list<array{key: string, label: string, description: string}>}>
     */
    public static function grouped(): array
    {
        $groups = [];

        foreach (self::GROUPS as $key => $group) {
            $permissions = [];

            foreach ($group['permissions'] as $permissionKey => $meta) {
                $permissions[] = ['key' => $permissionKey, ...$meta];
            }

            $groups[] = ['key' => $key, 'label' => $group['label'], 'permissions' => $permissions];
        }

        return $groups;
    }

    /**
     * Mirror the catalog into the permissions table. Idempotent.
     */
    public static function sync(): void
    {
        $existing = Permission::query()->pluck('id', 'key');
        $order = 0;

        foreach (self::GROUPS as $groupKey => $group) {
            foreach (array_keys($group['permissions']) as $key) {
                Permission::query()->updateOrCreate(
                    ['key' => $key],
                    ['group' => $groupKey, 'sort_order' => $order++],
                );
            }
        }

        $removed = $existing->keys()->diff(self::keys());

        if ($removed->isNotEmpty()) {
            Permission::query()->whereIn('key', $removed)->delete();
        }
    }

    public static function slug(string $name): string
    {
        return Str::slug($name) ?: 'peran';
    }
}
