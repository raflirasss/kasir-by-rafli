<?php

namespace App\Modules\Branches\Actions;

use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchAccess;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class UpdateBranch
{
    public function __construct(
        private readonly BranchAccess $access,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function handle(Branch $branch, array $data): Branch
    {
        $makeMain = ($data['is_main'] ?? false) === true && ! $branch->is_main;
        $isActive = array_key_exists('is_active', $data) ? (bool) $data['is_active'] : $branch->is_active;

        if (! $isActive && ($branch->is_main || $makeMain)) {
            throw ValidationException::withMessages(['is_active' => 'Cabang utama tidak dapat dinonaktifkan.']);
        }

        return DB::transaction(function () use ($branch, $data, $makeMain, $isActive): Branch {
            $branch->fill($data);

            if (isset($data['code'])) {
                $branch->code = strtoupper((string) $data['code']);
            }

            $branch->is_active = $isActive;

            if ($makeMain) {
                // Release the previous main branch first (one main per tenant).
                Branch::query()->where('is_main', true)->update(['is_main' => false]);
                $branch->is_main = true;
            }

            $changed = array_keys($branch->getDirty());
            $branch->save();

            $this->access->forget();

            if ($changed !== []) {
                $this->audit->record('branch.updated', $branch, ['name' => $branch->name, 'changed' => $changed], $branch->id);
            }

            return $branch;
        });
    }
}
