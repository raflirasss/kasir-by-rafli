<?php

namespace App\Modules\Branches\Support;

use App\Modules\Branches\Models\Branch;

/**
 * The branch the member is currently working in. Like the tenant, it comes
 * from the server-side session and is only honoured if the member may access
 * that branch; otherwise it falls back to the main branch, then the first
 * accessible one.
 */
final class BranchContext
{
    public const SESSION_KEY = 'current_branch_id';

    private ?Branch $override = null;

    public function __construct(private readonly BranchAccess $access) {}

    public function current(): ?Branch
    {
        if ($this->override !== null) {
            return $this->override;
        }

        $branches = $this->access->active();
        $request = request();
        $sessionId = $request->hasSession() ? $request->session()->get(self::SESSION_KEY) : null;

        return $branches->firstWhere('id', $sessionId)
            ?? $branches->firstWhere('is_main', true)
            ?? $branches->first();
    }

    public function currentId(): ?string
    {
        return $this->current()?->id;
    }

    /**
     * For non-HTTP code paths (jobs, commands) that act for one branch.
     */
    public function use(?Branch $branch): void
    {
        $this->override = $branch;
    }
}
