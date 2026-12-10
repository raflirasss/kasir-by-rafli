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
 * difference is recorded, not corrected.
 */
class CloseCashSession
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function handle(CashSession $session, User $user, int $countedAmount, ?string $note): CashSession
    {
        return DB::transaction(function () use ($session, $user, $countedAmount, $note): CashSession {
            // Serialises with checkout and cash movements on the same shift.
            $locked = CashSession::query()->whereKey($session->id)->lockForUpdate()->firstOrFail();

            if (! $locked->isOpen()) {
                throw ValidationException::withMessages(['counted_amount' => 'Shift sudah ditutup.']);
            }

            $expected = $locked->expectedCash();

            $locked->expected_amount = $expected;
            $locked->counted_amount = $countedAmount;
            $locked->closing_note = $note;
            $locked->closed_at = now();
            $locked->closed_by_user_id = $user->id;
            $locked->save();

            $this->audit->record('shift.closed', $locked, [
                'expected' => $expected,
                'counted' => $countedAmount,
                'difference' => $countedAmount - $expected,
            ], $locked->branch_id);

            return $locked;
        });
    }
}
