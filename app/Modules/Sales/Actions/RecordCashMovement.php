<?php

namespace App\Modules\Sales\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Sales\Models\CashMovement;
use App\Modules\Sales\Models\CashSession;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;

/**
 * Cash put into or taken out of the drawer outside a sale (change float,
 * paying a supplier in cash, a bank deposit). A reason is always required.
 */
class RecordCashMovement
{
    public function __construct(private readonly AuditLogger $audit) {}

    /**
     * @param  'cash_in'|'cash_out'  $type
     */
    public function handle(CashSession $session, User $user, string $type, int $amount, string $reason): CashMovement
    {
        if ($amount <= 0) {
            throw new InvalidArgumentException('Amount must be positive; the type gives the direction.');
        }

        return DB::transaction(function () use ($session, $user, $type, $amount, $reason): CashMovement {
            $locked = CashSession::query()->whereKey($session->id)->lockForUpdate()->firstOrFail();

            if (! $locked->isOpen()) {
                throw ValidationException::withMessages(['amount' => 'Shift sudah ditutup.']);
            }

            if ($type === 'cash_out' && $amount > $locked->expectedCash()) {
                throw ValidationException::withMessages(['amount' => 'Kas keluar melebihi uang yang seharusnya ada di laci.']);
            }

            $movement = new CashMovement;
            $movement->cash_session_id = $locked->id;
            $movement->type = $type;
            $movement->amount = $type === 'cash_out' ? -$amount : $amount;
            $movement->reason = $reason;
            $movement->user_id = $user->id;
            $movement->save();

            $this->audit->record($type === 'cash_in' ? 'shift.cash_in' : 'shift.cash_out', $locked, [
                'amount' => $amount,
                'reason' => $reason,
            ], $locked->branch_id);

            return $movement;
        });
    }
}
