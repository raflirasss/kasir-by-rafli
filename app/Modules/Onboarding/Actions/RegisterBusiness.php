<?php

namespace App\Modules\Onboarding\Actions;

use App\Models\User;
use App\Modules\Access\Actions\ProvisionTenantRoles;
use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Actions\CreateBranch;
use App\Modules\Tenancy\Models\Tenant;
use App\Modules\Tenancy\Models\TenantUser;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * "Register a business": creates the tenant, its starting roles, the owner
 * membership and the main branch in one transaction.
 */
final class RegisterBusiness
{
    public function __construct(
        private readonly TenantContext $context,
        private readonly ProvisionTenantRoles $provisionRoles,
        private readonly CreateBranch $createBranch,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array{name: string, business_type: string, timezone?: string|null, phone?: string|null, city?: string|null, branch_name?: string|null}  $data
     */
    public function handle(User $owner, array $data): Tenant
    {
        return DB::transaction(function () use ($owner, $data): Tenant {
            // No tenant exists yet, so this insert is a system operation.
            $tenant = $this->context->runAsSystem(fn (): Tenant => Tenant::query()->create([
                'name' => $data['name'],
                'slug' => $this->uniqueSlug($data['name']),
                'business_type' => $data['business_type'],
                'timezone' => $data['timezone'] ?? 'Asia/Jakarta',
                'phone' => $data['phone'] ?? null,
                'city' => $data['city'] ?? null,
            ]));

            $this->context->runAs($tenant, function () use ($tenant, $owner, $data): void {
                $roles = $this->provisionRoles->handle($tenant);

                $membership = new TenantUser([
                    'user_id' => $owner->id,
                    'is_owner' => true,
                    'all_branches' => true,
                    'joined_at' => now(),
                ]);
                $membership->save();
                $membership->syncRoles([$roles['owner']->id]);

                $this->createBranch->handle([
                    'name' => filled($data['branch_name'] ?? null) ? $data['branch_name'] : 'Pusat',
                    'code' => 'PUSAT',
                    'phone' => $data['phone'] ?? null,
                    'city' => $data['city'] ?? null,
                ], main: true);

                $this->audit->record('tenant.created', $tenant, ['name' => $tenant->name]);
            });

            $owner->forceFill(['current_tenant_id' => $tenant->id])->save();

            return $tenant;
        });
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'bisnis';
        $slug = $base;

        while (Tenant::withTrashed()->where('slug', $slug)->exists()) {
            $slug = $base.'-'.Str::lower(Str::random(5));
        }

        return $slug;
    }
}
