<?php

use App\Models\User;
use App\Modules\Access\Models\Role;
use App\Modules\Branches\Models\Branch;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Catalog\Models\TaxRate;
use App\Modules\Onboarding\Actions\RegisterBusiness;
use App\Modules\Tenancy\Models\Tenant;
use App\Modules\Tenancy\Models\TenantUser;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');

/*
|--------------------------------------------------------------------------
| Tenancy helpers
|--------------------------------------------------------------------------
|
| Tests run as a console process, so outside of an HTTP request the tenant
| context is in system mode and fixtures for several tenants can be created
| freely. Inside a request (get/post/…) the context behaves exactly as it does
| in production: no tenant and no RLS bypass until the middleware resolves one.
|
*/

function tenancy(): TenantContext
{
    return app(TenantContext::class);
}

/**
 * Register a business through the real onboarding action.
 */
function createBusiness(string $name = 'Kopi Senja', ?User $owner = null): Business
{
    $owner ??= User::factory()->create();

    $tenant = app(RegisterBusiness::class)->handle($owner, [
        'name' => $name,
        'business_type' => 'coffee_shop',
        'timezone' => 'Asia/Jakarta',
    ]);

    return new Business($tenant, $owner);
}

final class Business
{
    public function __construct(public Tenant $tenant, public User $owner) {}

    public function role(string $slug): Role
    {
        return tenancy()->runAs($this->tenant, fn () => Role::query()->where('slug', $slug)->firstOrFail());
    }

    public function mainBranch(): Branch
    {
        return tenancy()->runAs($this->tenant, fn () => Branch::query()->where('is_main', true)->firstOrFail());
    }

    public function addBranch(string $name, string $code): Branch
    {
        return Branch::factory()->create(['tenant_id' => $this->tenant->id, 'name' => $name, 'code' => $code]);
    }

    public function membershipOf(User $user): TenantUser
    {
        return tenancy()->runAs($this->tenant, fn () => TenantUser::query()->where('user_id', $user->id)->firstOrFail());
    }

    /**
     * Add a member holding the given role. Pass branches to limit their
     * access; otherwise they can use every branch.
     *
     * @param  list<Branch>  $branches
     */
    public function addMember(string $roleSlug, array $branches = [], ?User $user = null): User
    {
        $user ??= User::factory()->create();

        tenancy()->runAs($this->tenant, function () use ($user, $roleSlug, $branches): void {
            $membership = new TenantUser([
                'user_id' => $user->id,
                'all_branches' => $branches === [],
                'joined_at' => now(),
            ]);
            $membership->save();
            $membership->syncRoles([Role::query()->where('slug', $roleSlug)->firstOrFail()->id]);
            $membership->syncBranches(array_map(fn (Branch $branch): string => $branch->id, $branches));
        });

        return $user;
    }

    /**
     * A custom role with exactly the given permissions.
     *
     * @param  list<string>  $permissions
     */
    public function addRole(string $name, array $permissions): Role
    {
        return tenancy()->runAs($this->tenant, function () use ($name, $permissions): Role {
            $role = new Role(['name' => $name, 'slug' => Str::slug($name)]);
            $role->save();
            $role->syncPermissionKeys($permissions);

            return $role;
        });
    }
}

/**
 * Act as a user inside a specific business (the session carries the tenant,
 * exactly like after a tenant switch).
 */
function actingInBusiness(User $user, Business|Tenant $business): TestCase
{
    $tenant = $business instanceof Business ? $business->tenant : $business;

    return test()->actingAs($user)->withSession(['current_tenant_id' => $tenant->id]);
}

/*
|--------------------------------------------------------------------------
| Catalog and sales helpers
|--------------------------------------------------------------------------
*/

/**
 * A sellable variant (product without variants) in the given business.
 */
function sellable(Business $business, string $name, int $price, ?int $taxBp = null, bool $inclusive = false): ProductVariant
{
    return tenancy()->runAs($business->tenant, function () use ($name, $price, $taxBp, $inclusive): ProductVariant {
        $tax = $taxBp === null ? null : TaxRate::query()->create([
            'name' => 'Pajak '.Str::random(6),
            'rate_bp' => $taxBp,
            'is_inclusive' => $inclusive,
        ]);

        $product = Product::query()->create(['name' => $name, 'tax_rate_id' => $tax?->id]);

        $variant = new ProductVariant(['price' => $price]);
        $variant->product_id = $product->id;
        $variant->save();

        return $variant;
    });
}

/**
 * @param  list<array{0: ProductVariant, 1: int}>  $lines
 * @return array<string, mixed>
 */
function cart(array $lines, int $expectedTotal, ?int $tendered = null, ?string $clientUuid = null): array
{
    return [
        'client_uuid' => $clientUuid ?? (string) Str::uuid(),
        'items' => array_map(fn (array $line): array => ['variant_id' => $line[0]->id, 'quantity' => $line[1], 'note' => null], $lines),
        'expected_total' => $expectedTotal,
        'tendered' => $tendered ?? $expectedTotal,
    ];
}

/**
 * Open a shift for the user in their current branch, through the real route.
 */
function openShift(User $user, Business $business, int $opening = 100_000): void
{
    actingInBusiness($user, $business)
        ->post(route('shifts.store'), ['opening_amount' => $opening])
        ->assertRedirect(route('pos'))
        ->assertSessionHasNoErrors();
}
