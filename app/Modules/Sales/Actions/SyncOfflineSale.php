<?php

namespace App\Modules\Sales\Actions;

use App\Models\User;
use App\Modules\Branches\Models\Branch;
use App\Modules\Catalog\Models\Discount;
use App\Modules\Restaurant\Support\ServiceDetails;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\OfflineSaleConflict;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Support\CartPricer;
use App\Modules\Sales\Support\SaleOrigin;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Validation\ValidationException;

/**
 * Apply one sale that was made while the till was offline.
 *
 * Everything is checked again on the server, exactly like a live sale:
 * tenant (the session's tenant scope), branch and shift (the shift must be
 * the cashier's own), products, modifiers, discount and prices. Replaying the
 * same `client_uuid` returns the earlier result and creates nothing.
 *
 * Outcomes:
 *  - synced:    an order was created (or already existed: duplicate)
 *  - conflict:  the sale could not be applied as is; a conflict record keeps
 *               it for a manager (price changed, product archived, discount
 *               no longer valid, shift already closed)
 *  - rejected:  the request itself is not acceptable (not this cashier's
 *               shift, inconsistent payment); nothing is stored
 *
 * Only cash and EDC-slip payments exist offline. There is no online payment
 * method (QRIS) at all yet; when it comes it must not be accepted here.
 */
class SyncOfflineSale
{
    public function __construct(
        private readonly Checkout $checkout,
        private readonly CartPricer $pricer,
    ) {}

    /**
     * @param  array{client_uuid: string, shift_id: string, sold_at: string, device_id: string|null, expected_total: int, tendered: int, card_amount: int, card_reference: string|null, discount_id: string|null, items: list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>, service_type: string|null, table_id: string|null, customer_name: string|null}  $sale
     * @return array{client_uuid: string, status: string, order_id?: string, number?: string, conflict_id?: string, reason?: string, message?: string}
     */
    public function handle(User $cashier, array $sale): array
    {
        $order = Order::query()->where('client_uuid', $sale['client_uuid'])->first();

        if ($order !== null) {
            return $order->cashier_user_id === $cashier->id
                ? $this->result($sale['client_uuid'], 'duplicate', ['order_id' => $order->id, 'number' => $order->number])
                : $this->result($sale['client_uuid'], 'rejected', ['message' => 'ID transaksi sudah dipakai.']);
        }

        $conflict = OfflineSaleConflict::query()->where('client_uuid', $sale['client_uuid'])->first();

        if ($conflict !== null) {
            return $conflict->cashier_user_id === $cashier->id
                ? $this->result($sale['client_uuid'], 'conflict', ['conflict_id' => $conflict->id, 'reason' => $conflict->reason, 'message' => $conflict->message])
                : $this->result($sale['client_uuid'], 'rejected', ['message' => 'ID transaksi sudah dipakai.']);
        }

        $session = CashSession::query()->find($sale['shift_id']);

        if ($session === null || $session->opened_by_user_id !== $cashier->id) {
            return $this->result($sale['client_uuid'], 'rejected', ['message' => 'Shift tidak dikenal untuk kasir ini.']);
        }

        $branch = Branch::query()->find($session->branch_id);

        if ($branch === null) {
            return $this->result($sale['client_uuid'], 'rejected', ['message' => 'Cabang shift ini sudah tidak aktif.']);
        }

        $soldAt = $this->soldAt($sale['sold_at'], $session);

        if (! $session->isOpen()) {
            return $this->conflict($cashier, $session, $sale, $soldAt, 'shift_closed', 'Shift sudah ditutup sebelum transaksi ini tersinkron.', null);
        }

        $discount = null;

        if ($sale['discount_id'] !== null) {
            $discount = Discount::query()->find($sale['discount_id']);

            if ($discount === null || ! $discount->isAvailableAt($soldAt) || ! $cashier->can('discount.apply')) {
                return $this->conflict($cashier, $session, $sale, $soldAt, 'discount', 'Diskon tidak berlaku untuk transaksi ini.', null);
            }
        }

        try {
            $serverTotal = $this->pricer->quote($sale['items'], $branch, $discount)['grand_total'];
        } catch (ValidationException $exception) {
            return $this->conflict($cashier, $session, $sale, $soldAt, 'unavailable', $this->first($exception), null);
        }

        if ($serverTotal !== $sale['expected_total']) {
            return $this->conflict($cashier, $session, $sale, $soldAt, 'price_changed', 'Total di perangkat berbeda dengan harga saat ini.', $serverTotal);
        }

        try {
            ['order' => $order] = $this->checkout->handle($cashier, $branch, $this->checkoutData($sale), new SaleOrigin(
                session: $session,
                soldAt: $soldAt,
                deviceId: $sale['device_id'],
            ), ServiceDetails::fromInput($sale));
        } catch (ValidationException $exception) {
            // Payment fields that do not add up are a client fault, not a
            // business conflict.
            return $this->result($sale['client_uuid'], 'rejected', ['message' => $this->first($exception)]);
        }

        return $this->result($sale['client_uuid'], 'synced', ['order_id' => $order->id, 'number' => $order->number]);
    }

    /**
     * The device clock is not trusted: the time is kept inside the shift.
     */
    private function soldAt(string $deviceTime, CashSession $session): CarbonImmutable
    {
        $now = CarbonImmutable::now();
        $at = CarbonImmutable::parse($deviceTime)->utc();
        $closed = $session->closed_at ?? $now;

        return match (true) {
            $at->lessThan($session->opened_at) => $session->opened_at,
            $at->greaterThan($closed) => $closed,
            default => $at,
        };
    }

    /**
     * @param  array<string, mixed>  $sale
     * @return array{client_uuid: string, expected_total: int, tendered: int, card_amount: int, card_reference: string|null, discount_id: string|null, items: list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>}
     */
    public static function checkoutData(array $sale): array
    {
        /** @var array{client_uuid: string, expected_total: int, tendered: int, card_amount: int, card_reference: string|null, discount_id: string|null, items: list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>} $data */
        $data = array_intersect_key($sale, array_flip(['client_uuid', 'expected_total', 'tendered', 'card_amount', 'card_reference', 'discount_id', 'items']));

        return $data;
    }

    /**
     * @param  array{order_id?: string, number?: string, conflict_id?: string, reason?: string, message?: string}  $extra
     * @return array{client_uuid: string, status: string, order_id?: string, number?: string, conflict_id?: string, reason?: string, message?: string}
     */
    private function result(string $clientUuid, string $status, array $extra = []): array
    {
        return ['client_uuid' => $clientUuid, 'status' => $status, ...$extra];
    }

    /**
     * @param  array<string, mixed>  $sale
     * @return array{client_uuid: string, status: string, order_id?: string, number?: string, conflict_id?: string, reason?: string, message?: string}
     */
    private function conflict(User $cashier, CashSession $session, array $sale, CarbonImmutable $soldAt, string $reason, string $message, ?int $serverTotal): array
    {
        $conflict = new OfflineSaleConflict;
        $conflict->branch_id = $session->branch_id;
        $conflict->cash_session_id = $session->id;
        $conflict->cashier_user_id = $cashier->id;
        $conflict->device_id = is_string($sale['device_id'] ?? null) ? $sale['device_id'] : null;
        $conflict->client_uuid = (string) $sale['client_uuid'];
        $conflict->payload = $sale;
        $conflict->reason = $reason;
        $conflict->message = mb_substr($message, 0, 255);
        $conflict->device_total = (int) $sale['expected_total'];
        $conflict->server_total = $serverTotal;
        $conflict->sold_at = $soldAt;
        $conflict->status = OfflineSaleConflict::PENDING;

        try {
            $conflict->save();
        } catch (UniqueConstraintViolationException) {
            // A concurrent replay stored it first.
            $conflict = OfflineSaleConflict::query()->where('client_uuid', $sale['client_uuid'])->firstOrFail();
        }

        return $this->result($conflict->client_uuid, 'conflict', ['conflict_id' => $conflict->id, 'reason' => $conflict->reason, 'message' => $conflict->message]);
    }

    private function first(ValidationException $exception): string
    {
        return collect($exception->errors())->flatten()->first() ?? 'Transaksi tidak valid.';
    }
}
