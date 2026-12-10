<?php

namespace App\Modules\Sales\Support;

use App\Modules\Branches\Support\BranchAccess;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Restricts sales queries to the branches the current member may access.
 *
 * Members with access to every branch see everything in the business,
 * including sales of branches that were archived later; others see only the
 * branches assigned to them.
 */
final class BranchScope
{
    public function __construct(private readonly BranchAccess $access) {}

    /**
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query
     * @return Builder<TModel>
     */
    public function apply(Builder $query, string $column = 'branch_id'): Builder
    {
        if ($this->access->hasAllBranches()) {
            return $query;
        }

        return $query->whereIn($column, $this->access->accessible()->pluck('id')->all());
    }

    public function allows(string $branchId): bool
    {
        return $this->access->hasAllBranches() || $this->access->canAccess($branchId);
    }
}
