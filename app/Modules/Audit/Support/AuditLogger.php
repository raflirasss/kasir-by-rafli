<?php

namespace App\Modules\Audit\Support;

use App\Models\User;
use App\Modules\Audit\Models\AuditLog;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

/**
 * Writes one audit row for a state-changing operation. Call it inside the
 * same database transaction as the change itself.
 */
final class AuditLogger
{
    /**
     * Human-readable labels for the activity feed.
     *
     * @var array<string, string>
     */
    public const EVENTS = [
        'tenant.created' => 'Bisnis didaftarkan',
        'tenant.updated' => 'Profil bisnis diperbarui',
        'branch.created' => 'Cabang ditambahkan',
        'branch.updated' => 'Cabang diperbarui',
        'branch.archived' => 'Cabang diarsipkan',
        'role.created' => 'Peran dibuat',
        'role.updated' => 'Peran diperbarui',
        'role.deleted' => 'Peran dihapus',
        'member.invited' => 'Anggota diundang',
        'member.joined' => 'Anggota bergabung',
        'member.updated' => 'Akses anggota diubah',
        'member.removed' => 'Anggota dikeluarkan',
        'invitation.revoked' => 'Undangan dibatalkan',
        'product.created' => 'Produk ditambahkan',
        'product.updated' => 'Produk diperbarui',
        'product.archived' => 'Produk diarsipkan',
        'category.created' => 'Kategori ditambahkan',
        'category.updated' => 'Kategori diperbarui',
        'category.archived' => 'Kategori dihapus',
        'tax_rate.created' => 'Pajak ditambahkan',
        'tax_rate.updated' => 'Pajak diperbarui',
        'tax_rate.archived' => 'Pajak dihapus',
        'shift.opened' => 'Shift dibuka',
        'shift.cash_in' => 'Kas masuk',
        'shift.cash_out' => 'Kas keluar',
        'shift.closed' => 'Shift ditutup',
        'order.voided' => 'Transaksi dibatalkan',
        'order.refunded' => 'Transaksi di-refund',
        'inventory_item.created' => 'Barang stok ditambahkan',
        'inventory_item.updated' => 'Barang stok diperbarui',
        'inventory_item.archived' => 'Barang stok diarsipkan',
        'stock.adjusted' => 'Stok disesuaikan',
        'stock.wasted' => 'Barang rusak dicatat',
        'stock.counted' => 'Stok opname',
        'recipe.updated' => 'Resep diperbarui',
        'supplier.created' => 'Supplier ditambahkan',
        'supplier.updated' => 'Supplier diperbarui',
        'supplier.archived' => 'Supplier diarsipkan',
        'purchase_order.created' => 'Purchase order dibuat',
        'purchase_order.received' => 'Barang diterima',
        'purchase_order.cancelled' => 'Purchase order dibatalkan',
        'purchase_order.closed' => 'Purchase order ditutup',
        'transfer.sent' => 'Transfer stok dikirim',
        'transfer.received' => 'Transfer stok diterima',
        'transfer.cancelled' => 'Transfer stok dibatalkan',
        'restaurant.settings_updated' => 'Pengaturan restoran diubah',
        'table.created' => 'Meja ditambahkan',
        'table.updated' => 'Meja diperbarui',
        'table.archived' => 'Meja dihapus',
        'table.qr_rotated' => 'QR meja diganti',
        'queue_display.rotated' => 'Link layar antrian diganti',
        'report.exported' => 'Laporan diunduh',
        'customer.created' => 'Pelanggan didaftarkan',
        'customer.updated' => 'Data pelanggan diubah',
        'customer.points_adjusted' => 'Poin pelanggan disesuaikan',
        'customer.exported' => 'Data pelanggan diunduh',
        'customer.erased' => 'Data pelanggan dihapus',
        'loyalty.updated' => 'Program poin diubah',
        'order.opened' => 'Tagihan dibuka',
        'order.settled' => 'Tagihan dibayar',
        'order.cancelled' => 'Tagihan dibatalkan',
        'qr_order.placed' => 'Pesanan QR masuk',
        'qr_order.confirmed' => 'Pesanan QR diterima',
        'qr_order.rejected' => 'Pesanan QR ditolak',
        'offline.accepted' => 'Transaksi offline diterima',
        'offline.rejected' => 'Transaksi offline ditolak',
        'cart.discarded' => 'Keranjang ditahan dihapus',
        'modifier_group.created' => 'Grup pilihan ditambahkan',
        'modifier_group.updated' => 'Grup pilihan diperbarui',
        'modifier_group.archived' => 'Grup pilihan dihapus',
        'discount.created' => 'Diskon ditambahkan',
        'discount.updated' => 'Diskon diperbarui',
        'discount.archived' => 'Diskon dihapus',
    ];

    public function __construct(private readonly TenantContext $context) {}

    /**
     * @param  array<string, mixed>  $properties
     */
    public function record(string $event, ?Model $subject = null, array $properties = [], ?string $branchId = null): AuditLog
    {
        $request = request();
        $actor = Auth::user();

        $log = new AuditLog;
        $log->tenant_id = $this->context->tenantId();
        $log->branch_id = $branchId;
        $log->user_id = $actor instanceof User ? $actor->id : null;
        $log->event = $event;
        $log->subject_type = $subject === null ? null : Str::snake(class_basename($subject));
        $log->subject_id = $subject?->getKey();
        $log->properties = $properties === [] ? null : $properties;
        $log->ip_address = $request->ip();
        $log->user_agent = Str::limit((string) $request->userAgent(), 500, '');
        $log->created_at = now();
        $log->save();

        return $log;
    }

    public static function label(string $event): string
    {
        return self::EVENTS[$event] ?? $event;
    }
}
