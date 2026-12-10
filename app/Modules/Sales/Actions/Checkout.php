<?php

namespace App\Modules\Sales\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Catalog\Models\Discount;
use App\Modules\Customers\Support\Loyalty;
use App\Modules\Restaurant\Support\ServiceDetails;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Support\OrderBuilder;
use App\Modules\Sales\Support\PaymentRecorder;
use App\Modules\Sales\Support\SaleOrigin;
use Closure;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * A sale at the till, from cart to receipt, in one database transaction:
 * paid at once (`handle`) or opened as a bill to be paid later (`open`).
 *
 * The client sends only what was picked (variant ids, quantities, notes),
 * the cash handed over, and the total it showed. Prices, taxes and totals
 * are computed here from the catalog; the shown total is only compared, so a
 * price change between loading the screen and paying is caught instead of
 * silently charging a different amount.
 *
 * `client_uuid` makes the request idempotent: a retried request (double tap,
 * flaky network) returns the order it already created.
 */
class Checkout
{
    public const MAX_LINES = 200;

    public function __construct(
        private readonly OrderBuilder $builder,
        private readonly PaymentRecorder $payments,
        private readonly AuditLogger $audit,
        private readonly Loyalty $loyalty,
    ) {}

    /**
     * @param  array{client_uuid: string, expected_total: int, tendered: int, card_amount: int, card_reference: string|null, discount_id: string|null, customer_id?: string|null, points?: int, items: list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>}  $data
     * @return array{order: Order, replayed: bool}
     */
    public function handle(User $cashier, Branch $branch, array $data, ?SaleOrigin $origin = null, ?ServiceDetails $service = null): array
    {
        $origin ??= SaleOrigin::live();
        $service ??= new ServiceDetails;

        return $this->once($cashier, $branch, $data['client_uuid'], fn (): Order => $this->sell($cashier, $branch, $data, $origin, $service));
    }

    /**
     * A bill: the order goes to the kitchen now and is paid later from the
     * open orders list. Needs a connection (not available offline).
     *
     * @param  array{client_uuid: string, expected_total: int, discount_id: string|null, customer_id?: string|null, items: list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>}  $data
     * @return array{order: Order, replayed: bool}
     */
    public function open(User $cashier, Branch $branch, array $data, ServiceDetails $service): array
    {
        return $this->once($cashier, $branch, $data['client_uuid'], function () use ($cashier, $branch, $data, $service): Order {
            $session = $this->session($cashier, $branch, null);
            $order = $this->builder->build(
                branch: $branch,
                items: $data['items'],
                discount: $this->discount($cashier, $data['discount_id']),
                clientUuid: $data['client_uuid'],
                channel: 'pos',
                expectedTotal: $data['expected_total'],
                service: $service,
                placedBy: $cashier->id,
                session: $session,
                open: true,
            );

            if (($data['customer_id'] ?? null) !== null) {
                $this->loyalty->attach($order, $data['customer_id']);
                $order->save();
            }

            $this->audit->record('order.opened', $order, ['name' => $order->number, 'amount' => $order->grand_total], $branch->id);

            return $order;
        });
    }

    /**
     * @param  Closure(): Order  $create
     * @return array{order: Order, replayed: bool}
     */
    private function once(User $cashier, Branch $branch, string $clientUuid, Closure $create): array
    {
        $existing = $this->existing($cashier, $branch, $clientUuid);

        if ($existing !== null) {
            return ['order' => $existing, 'replayed' => true];
        }

        try {
            return ['order' => DB::transaction($create), 'replayed' => false];
        } catch (UniqueConstraintViolationException $exception) {
            // Two identical requests raced; the other one won.
            $existing = $this->existing($cashier, $branch, $clientUuid);

            if ($existing === null) {
                throw $exception;
            }

            return ['order' => $existing, 'replayed' => true];
        }
    }

    private function existing(User $cashier, Branch $branch, string $clientUuid): ?Order
    {
        $order = Order::query()->where('client_uuid', $clientUuid)->first();

        if ($order !== null && ($order->placed_by_user_id !== $cashier->id || $order->branch_id !== $branch->id)) {
            throw ValidationException::withMessages(['cart' => 'Permintaan transaksi tidak valid. Muat ulang halaman kasir.']);
        }

        return $order;
    }

    /**
     * @param  array{client_uuid: string, expected_total: int, tendered: int, card_amount: int, card_reference: string|null, discount_id: string|null, customer_id?: string|null, points?: int, items: list<array{variant_id: string, quantity: int, note: string|null, modifier_option_ids: list<string>}>}  $data
     */
    private function sell(User $cashier, Branch $branch, array $data, SaleOrigin $origin, ServiceDetails $service): Order
    {
        $session = $this->session($cashier, $branch, $origin->session);

        $order = $this->builder->build(
            branch: $branch,
            items: $data['items'],
            discount: $this->discount($cashier, $data['discount_id']),
            clientUuid: $data['client_uuid'],
            channel: $origin->isOffline() ? 'pos_offline' : 'pos',
            expectedTotal: $data['expected_total'],
            service: $service,
            placedBy: $cashier->id,
            session: $session,
            acceptedTotal: $origin->acceptedTotal,
            soldAt: $origin->soldAt,
            deviceId: $origin->deviceId,
        );

        return $this->payments->record(
            $order, $session, $cashier->id, $data['tendered'], $data['card_amount'], $data['card_reference'],
            $data['customer_id'] ?? null, $data['points'] ?? 0,
        );
    }

    /**
     * Offline sales belong to the shift they were made in, which must still
     * be open; live sales to the cashier's open shift.
     */
    private function session(User $cashier, Branch $branch, ?CashSession $offlineShift): CashSession
    {
        $session = CashSession::query()
            ->where('branch_id', $branch->id)
            ->where('opened_by_user_id', $cashier->id)
            ->whereNull('closed_at')
            ->when($offlineShift !== null, fn ($query) => $query->whereKey($offlineShift?->id))
            ->lockForUpdate()
            ->first();

        if ($session === null) {
            throw ValidationException::withMessages(['cart' => 'Buka shift terlebih dahulu.']);
        }

        return $session;
    }

    /**
     * A discount may only be applied with `discount.apply`, and only while it
     * is active and inside its schedule.
     */
    private function discount(User $cashier, ?string $discountId): ?Discount
    {
        if ($discountId === null) {
            return null;
        }

        if (! $cashier->can('discount.apply')) {
            throw ValidationException::withMessages(['cart' => 'Anda tidak memiliki izin memberi diskon.']);
        }

        $discount = Discount::query()->find($discountId);

        if ($discount === null || ! $discount->isAvailableAt(now()->toImmutable())) {
            throw ValidationException::withMessages(['cart' => 'Diskon tidak berlaku saat ini. Hapus diskon lalu bayar lagi.']);
        }

        return $discount;
    }
}
