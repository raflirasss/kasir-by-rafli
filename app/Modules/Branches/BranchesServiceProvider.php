<?php

namespace App\Modules\Branches;

use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Policies\BranchPolicy;
use App\Modules\Branches\Support\BranchAccess;
use App\Modules\Branches\Support\BranchContext;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

class BranchesServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->scoped(BranchAccess::class);

        $this->app->scoped(BranchContext::class);
    }

    public function boot(): void
    {
        Gate::policy(Branch::class, BranchPolicy::class);

        Route::middleware('web')->group(__DIR__.'/routes.php');
    }
}
