<?php

namespace App\Modules\Sales\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Sales\Models\CashSession;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Close a shift: the cashier enters what is in the drawer; the expected
 * amount is computed on the server from the ledger at that moment and the
 * difference is recorded, not corrected. The card total read from the EDC
 * terminal's settlement can be recorded next to the system's card total.
 *
 * Closing someone else's shift (`shift.manage`) is allowed for a drawer left
 * open; the audit entry says so.
 */
class CloseCashSession
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function handle(CashSession $session, User $user, int $countedAmount, ?string $note, ?int $cardSettlement = null): CashSession
    {
        return DB::transaction(function () use ($session, $user, $countedAmount, $note, $cardSettlement): CashSession {
            // Serialises with checkout and cash movements on the same shift.
            $locked = CashSession::query()->whereKey($session->id)->lockForUpdate()->firstOrFail();

            if (! $locked->isOpen()) {
                throw ValidationException::withMessages(['counted_amount' => 'Shift sudah ditutup.']);
            }

            $expected = $locked->expectedCash();

            $locked->expected_amount = $expected;
            $locked->counted_amount = $countedAmount;
            $locked->closing_note = $note;
            $locked->card_settlement_amount = $cardSettlement;
            $locked->closed_at = now();
            $locked->closed_by_user_id = $user->id;
            $locked->save();

            $this->audit->record('shift.closed', $locked, [
                'expected' => $expected,
                'counted' => $countedAmount,
                'difference' => $countedAmount - $expected,
                'card_settlement' => $cardSettlement,
                'closed_for' => $locked->opened_by_user_id === $user->id ? null : $locked->opened_by_user_id,
            ], $locked->branch_id);

            return $locked;
        });
    }
}
