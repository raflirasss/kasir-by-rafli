<?php

namespace App\Modules\Branches\Actions;

use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchAccess;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class ArchiveBranch
{
    public function __construct(
        private readonly BranchAccess $access,
        private readonly AuditLogger $audit,
    ) {}

    public function handle(Branch $branch): void
    {
        if ($branch->is_main) {
            throw ValidationException::withMessages(['branch' => 'Cabang utama tidak dapat diarsipkan. Jadikan cabang lain sebagai utama terlebih dahulu.']);
        }

        DB::transaction(function () use ($branch): void {
            $branch->delete();
            $this->access->forget();
            $this->audit->record('branch.archived', $branch, ['name' => $branch->name, 'code' => $branch->code], $branch->id);
        });
    }
}
