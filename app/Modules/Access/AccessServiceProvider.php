<?php

namespace App\Modules\Access;

use App\Models\User;
use App\Modules\Access\Console\SyncPermissionsCommand;
use App\Modules\Access\Models\Role;
use App\Modules\Access\Policies\RolePolicy;
use App\Modules\Access\Support\Authorizer;
use App\Modules\Access\Support\PermissionCatalog;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Database\Events\MigrationsEnded;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\ServiceProvider;

class AccessServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->scoped(Authorizer::class);
    }

    public function boot(): void
    {
        Gate::policy(Role::class, RolePolicy::class);

        // Any ability that is a catalog key ("branch.manage") is answered by
        // the member's roles in the current tenant — and by nothing else.
        Gate::before(function (User $user, string $ability): ?bool {
            if (! PermissionCatalog::has($ability)) {
                return null;
            }

            $membership = $this->app->make(TenantContext::class)->membership();

            if ($membership === null || $membership->user_id !== $user->id) {
                return false;
            }

            return $this->app->make(Authorizer::class)->allows($ability);
        });

        // Keep the permissions table in step with the catalog after every migrate.
        Event::listen(MigrationsEnded::class, function (MigrationsEnded $event): void {
            if ($event->method === 'up' && Schema::hasTable('permissions')) {
                PermissionCatalog::sync();
            }
        });

        $this->commands([SyncPermissionsCommand::class]);

        Route::middleware('web')->group(__DIR__.'/routes.php');
    }
}
