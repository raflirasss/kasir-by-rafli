<?php

namespace App\Modules\Team;

use App\Modules\Access\Events\RoleDeleting;
use App\Modules\Team\Models\Invitation;
use App\Modules\Team\Policies\InvitationPolicy;
use App\Modules\Team\Policies\MemberPolicy;
use App\Modules\Tenancy\Models\TenantUser;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\ValidationException;

class TeamServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Gate::policy(TenantUser::class, MemberPolicy::class);
        Gate::policy(Invitation::class, InvitationPolicy::class);

        // {member} is a membership (tenant-scoped), not a user.
        Route::model('member', TenantUser::class);

        // A role that a still-open invitation hands out must not disappear.
        Event::listen(RoleDeleting::class, function (RoleDeleting $event): void {
            if (Invitation::query()->open()->where('role_id', $event->role->id)->exists()) {
                throw ValidationException::withMessages([
                    'role' => 'Peran masih dipakai undangan yang belum diterima.',
                ]);
            }
        });

        Route::middleware('web')->group(__DIR__.'/routes.php');
    }
}
