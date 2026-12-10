<?php

namespace App\Modules\Sales\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Catalog\Models\Discount;
use App\Modules\Restaurant\Support\ServiceDetails;
use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\OfflineSaleConflict;
use App\Modules\Sales\Support\SaleOrigin;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * A manager decides an offline conflict.
 *
 * Accept (only when the sale itself is still possible: price changed or the
 * discount no longer applies, and the shift is still open): the order is
 * created in the original shift, lines priced by the server, total = what
 * the customer paid on the device; the difference is `adjustment_total`.
 * A discount that is no longer valid is dropped and covered by the
 * adjustment.
 *
 * Reject: nothing is created; a note says how the money was handled.
 */
class ResolveOfflineConflict
{
    public function __construct(
        private readonly Checkout $checkout,
        private readonly AuditLogger $audit,
    ) {}

    public function accept(OfflineSaleConflict $conflict, User $manager, ?string $note): OfflineSaleConflict
    {
        return DB::transaction(function () use ($conflict, $manager, $note): OfflineSaleConflict {
            $locked = OfflineSaleConflict::query()->whereKey($conflict->id)->lockForUpdate()->firstOrFail();

            if (! $locked->isAcceptable()) {
                throw ValidationException::withMessages(['note' => 'Konflik ini tidak bisa diterima. Tolak dan catat penanganannya.']);
            }

            $session = CashSession::query()->find($locked->cash_session_id);
            $branch = Branch::query()->find($locked->branch_id);
            $cashier = User::query()->find($locked->cashier_user_id);

            if ($session === null || ! $session->isOpen() || $branch === null || $cashier === null) {
                throw ValidationException::withMessages(['note' => 'Shift transaksi ini sudah ditutup. Tolak dan catat penanganannya.']);
            }

            $data = SyncOfflineSale::checkoutData($locked->payload);

            if ($data['discount_id'] !== null) {
                $discount = Discount::query()->find($data['discount_id']);

                if ($discount === null || ! $discount->isAvailableAt($locked->sold_at)) {
                    $data['discount_id'] = null;
                }
            }

            ['order' => $order] = $this->checkout->handle($cashier, $branch, $data, new SaleOrigin(
                session: $session,
                soldAt: $locked->sold_at,
                deviceId: $locked->device_id,
                acceptedTotal: $locked->device_total,
            ), ServiceDetails::fromInput($locked->payload));

            $locked->status = OfflineSaleConflict::ACCEPTED;
            $locked->order_id = $order->id;
            $locked->resolved_by_user_id = $manager->id;
            $locked->resolved_at = CarbonImmutable::now();
            $locked->resolution_note = $note;
            $locked->save();

            $this->audit->record('offline.accepted', $locked, [
                'name' => $order->number,
                'device_total' => $locked->device_total,
                'adjustment' => $order->adjustment_total,
            ], $locked->branch_id);

            return $locked;
        });
    }

    public function reject(OfflineSaleConflict $conflict, User $manager, string $note): OfflineSaleConflict
    {
        return DB::transaction(function () use ($conflict, $manager, $note): OfflineSaleConflict {
            $locked = OfflineSaleConflict::query()->whereKey($conflict->id)->lockForUpdate()->firstOrFail();

            if ($locked->status !== OfflineSaleConflict::PENDING) {
                throw ValidationException::withMessages(['note' => 'Konflik ini sudah diputuskan.']);
            }

            $locked->status = OfflineSaleConflict::REJECTED;
            $locked->resolved_by_user_id = $manager->id;
            $locked->resolved_at = CarbonImmutable::now();
            $locked->resolution_note = $note;
            $locked->save();

            $this->audit->record('offline.rejected', $locked, [
                'name' => $locked->client_uuid,
                'device_total' => $locked->device_total,
                'note' => $note,
            ], $locked->branch_id);

            return $locked;
        });
    }
}
