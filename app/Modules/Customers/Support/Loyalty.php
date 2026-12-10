<?php

namespace App\Modules\Customers\Support;

use App\Modules\Customers\Models\Customer;
use App\Modules\Customers\Models\LoyaltyEntry;
use App\Modules\Sales\Models\Order;
use App\Modules\Tenancy\Models\Tenant;
use App\Modules\Tenancy\Support\TenantContext;
use Carbon\CarbonImmutable;
use Illuminate\Validation\ValidationException;

/**
 * Points, through the ledger only. Every change locks the customer row,
 * writes an entry with the balance after it, and updates the balance in the
 * same transaction; the database refuses a negative balance.
 *
 * Runs inside the caller's transaction.
 */
final class Loyalty
{
    public function __construct(private readonly TenantContext $context) {}

    public function program(): Tenant
    {
        return $this->context->requireTenant();
    }

    public function enabled(): bool
    {
        return $this->program()->loyalty_enabled;
    }

    /**
     * Puts a registered customer on the order (a bill may get one when it is
     * paid). The customer must be in this business and not erased.
     */
    public function attach(Order $order, ?string $customerId): void
    {
        if ($customerId === null || $customerId === $order->customer_id) {
            return;
        }

        if ($order->customer_id !== null) {
            throw ValidationException::withMessages(['customer_id' => 'Transaksi ini sudah punya pelanggan lain.']);
        }

        if (! Customer::query()->active()->whereKey($customerId)->exists()) {
            throw ValidationException::withMessages(['customer_id' => 'Pelanggan tidak ditemukan.']);
        }

        $order->customer_id = $customerId;
    }

    /**
     * For the receipt: points used and earned on this sale, and the balance
     * after it.
     *
     * @return array{name: string, used: int, value: int, earned: int, balance: int}|null
     */
    public function receipt(Order $order): ?array
    {
        $customer = $order->customer_id === null ? null : Customer::query()->find($order->customer_id);

        if ($customer === null || $customer->isAnonymized()) {
            return null;
        }

        return [
            'name' => (string) $customer->name,
            'used' => $order->points_redeemed,
            'value' => $this->valueOf($order->points_redeemed),
            'earned' => $order->points_earned,
            'balance' => $customer->points_balance,
        ];
    }

    /** Rupiah that `points` pay. */
    public function valueOf(int $points): int
    {
        return $points * $this->program()->loyalty_point_value;
    }

    /**
     * Pays part of an order with the customer's points. Returns the rupiah
     * value; the caller records it as a `points` payment.
     */
    public function redeem(Order $order, int $points, ?string $userId): int
    {
        if ($points <= 0) {
            return 0;
        }

        if (! $this->enabled() || $order->customer_id === null) {
            throw ValidationException::withMessages(['points' => 'Poin hanya bisa dipakai oleh pelanggan terdaftar.']);
        }

        $customer = $this->lock($order->customer_id);

        if ($customer->isAnonymized()) {
            throw ValidationException::withMessages(['points' => 'Data pelanggan ini sudah dihapus.']);
        }

        if ($customer->points_balance < $points) {
            throw ValidationException::withMessages(['points' => "Poin tidak cukup: saldo {$customer->points_balance} poin."]);
        }

        $this->post($customer, 'redeem', -$points, $order->id, $userId);
        $order->points_redeemed = $points;

        return $this->valueOf($points);
    }

    /**
     * Points for the money actually spent, excluding tax and the part paid
     * with points.
     */
    public function earn(Order $order, int $pointsValue, ?string $userId): void
    {
        if (! $this->enabled() || $order->customer_id === null) {
            return;
        }

        $spent = max(0, $order->grand_total - $order->tax_total - $pointsValue);
        $points = intdiv($spent, $this->program()->loyalty_spend_per_point);

        if ($points <= 0) {
            return;
        }

        $customer = $this->lock($order->customer_id);

        if ($customer->isAnonymized()) {
            return;
        }

        $this->post($customer, 'earn', $points, $order->id, $userId);
        $order->points_earned = $points;
    }

    /**
     * A voided or refunded sale: points paid come back; points earned are
     * taken back, as far as the balance allows (the customer may have spent
     * them already; the shortfall is not chased).
     */
    public function reverse(Order $order, ?string $userId): void
    {
        if ($order->customer_id === null || ($order->points_redeemed === 0 && $order->points_earned === 0)) {
            return;
        }

        $customer = $this->lock($order->customer_id);

        if ($order->points_redeemed > 0) {
            $this->post($customer, 'redeem_returned', $order->points_redeemed, $order->id, $userId);
        }

        $take = min($order->points_earned, $customer->points_balance);

        if ($take > 0) {
            $this->post($customer, 'earn_reversed', -$take, $order->id, $userId);
        }
    }

    public function adjust(Customer $customer, int $points, string $note, string $userId): void
    {
        $locked = $this->lock($customer->id);

        if ($locked->isAnonymized()) {
            throw ValidationException::withMessages(['points' => 'Data pelanggan ini sudah dihapus.']);
        }

        if ($locked->points_balance + $points < 0) {
            throw ValidationException::withMessages(['points' => "Saldo tidak boleh minus: saldo sekarang {$locked->points_balance} poin."]);
        }

        $this->post($locked, 'adjust', $points, null, $userId, $note);
    }

    private function lock(string $customerId): Customer
    {
        return Customer::query()->whereKey($customerId)->lockForUpdate()->firstOrFail();
    }

    private function post(Customer $customer, string $type, int $points, ?string $orderId, ?string $userId, ?string $note = null): void
    {
        $balance = $customer->points_balance + $points;

        $entry = new LoyaltyEntry;
        $entry->customer_id = $customer->id;
        $entry->order_id = $orderId;
        $entry->type = $type;
        $entry->points = $points;
        $entry->balance_after = $balance;
        $entry->note = $note;
        $entry->user_id = $userId;
        $entry->created_at = CarbonImmutable::now();
        $entry->save();

        $customer->points_balance = $balance;
        $customer->save();
    }
}
