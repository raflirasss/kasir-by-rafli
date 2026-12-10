<?php

namespace App\Modules\Sales\Actions;

use App\Models\User;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Sales\Models\CashSession;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OpenCashSession
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function handle(User $cashier, Branch $branch, int $openingAmount): CashSession
    {
        $alreadyOpen = CashSession::query()
            ->where('branch_id', $branch->id)
            ->where('opened_by_user_id', $cashier->id)
            ->whereNull('closed_at')
            ->exists();

        if ($alreadyOpen) {
            throw ValidationException::withMessages(['opening_amount' => 'Anda masih punya shift terbuka di cabang ini.']);
        }

        try {
            return DB::transaction(function () use ($cashier, $branch, $openingAmount): CashSession {
                $session = new CashSession;
                $session->branch_id = $branch->id;
                $session->opened_by_user_id = $cashier->id;
                $session->opened_at = now();
                $session->opening_amount = $openingAmount;
                $session->save();

                $this->audit->record('shift.opened', $session, ['opening_amount' => $openingAmount], $branch->id);

                return $session;
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['opening_amount' => 'Anda masih punya shift terbuka di cabang ini.']);
        }
    }
}
