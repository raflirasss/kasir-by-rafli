<?php

namespace App\Modules\Branches\Support;

use App\Modules\Branches\Models\Branch;
use App\Modules\Tenancy\Models\TenantUser;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Database\Eloquent\Collection;

/**
 * Which branches the acting member may work in. Owners and members flagged
 * all_branches see every branch of the tenant; everyone else only the
 * branches they were assigned.
 */
final class BranchAccess
{
    private ?TenantUser $resolvedFor = null;

    /** @var Collection<int, Branch>|null */
    private ?Collection $resolved = null;

    public function __construct(private readonly TenantContext $context) {}

    public function hasAllBranches(): bool
    {
        $membership = $this->context->membership();

        return $membership !== null && ($membership->is_owner || $membership->all_branches);
    }

    /**
     * Includes inactive branches; main branch first.
     *
     * @return Collection<int, Branch>
     */
    public function accessible(): Collection
    {
        $membership = $this->context->membership();

        if ($membership === null) {
            return new Collection;
        }

        if ($this->resolvedFor === $membership && $this->resolved !== null) {
            return $this->resolved;
        }

        $query = $this->hasAllBranches() ? Branch::query() : $membership->branches();

        $this->resolvedFor = $membership;

        return $this->resolved = $query
            ->orderByDesc('is_main')
            ->orderBy('name')
            ->get();
    }

    /**
     * @return Collection<int, Branch>
     */
    public function active(): Collection
    {
        return $this->accessible()->where('is_active', true)->values();
    }

    public function canAccess(Branch|string $branch): bool
    {
        $id = $branch instanceof Branch ? $branch->id : $branch;

        return $this->accessible()->contains('id', $id);
    }

    /**
     * @param  list<string>  $branchIds
     */
    public function canAccessAll(array $branchIds): bool
    {
        foreach ($branchIds as $id) {
            if (! $this->canAccess($id)) {
                return false;
            }
        }

        return true;
    }

    public function forget(): void
    {
        $this->resolvedFor = null;
        $this->resolved = null;
    }
}
