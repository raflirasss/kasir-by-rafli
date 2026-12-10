<?php

namespace Database\Seeders;

use App\Models\User;
use App\Modules\Access\Models\Role;
use App\Modules\Branches\Actions\CreateBranch;
use App\Modules\Catalog\Actions\SaveProduct;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Discount;
use App\Modules\Catalog\Models\ModifierGroup;
use App\Modules\Catalog\Models\TaxRate;
use App\Modules\Onboarding\Actions\RegisterBusiness;
use App\Modules\Tenancy\Models\TenantUser;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * A demo business for local development: one owner, two branches and a
 * cashier limited to the second branch.
 *
 * Accounts (password: DEMO_PASSWORD in .env, see README):
 *   demo@kasir.test    owner
 *   kasir@kasir.test   cashier, branch "Cabang Dago" only
 */
class DemoSeeder extends Seeder
{
    public const OWNER_EMAIL = 'demo@kasir.test';

    public const CASHIER_EMAIL = 'kasir@kasir.test';

    public function run(RegisterBusiness $registerBusiness, CreateBranch $createBranch, TenantContext $context): void
    {
        if (User::query()->where('email', self::OWNER_EMAIL)->exists()) {
            $this->command?->info('Demo data already present, skipping.');

            return;
        }

        $password = Hash::make((string) config('kasir.demo_password'));

        $owner = User::query()->forceCreate([
            'name' => 'Rafli Demo',
            'email' => self::OWNER_EMAIL,
            'email_verified_at' => now(),
            'password' => $password,
        ]);

        $cashier = User::query()->forceCreate([
            'name' => 'Sari Kasir',
            'email' => self::CASHIER_EMAIL,
            'email_verified_at' => now(),
            'password' => $password,
        ]);

        $tenant = $registerBusiness->handle($owner, [
            'name' => 'Kopi Senja (Demo)',
            'business_type' => 'coffee_shop',
            'timezone' => 'Asia/Jakarta',
            'phone' => '0812-0000-0000',
            'city' => 'Bandung',
            'branch_name' => 'Pusat',
        ]);

        $context->runAs($tenant, function () use ($createBranch, $cashier): void {
            $branch = $createBranch->handle([
                'name' => 'Cabang Dago',
                'code' => 'DAGO',
                'phone' => null,
                'address' => 'Jl. Ir. H. Juanda',
                'city' => 'Bandung',
                'timezone' => null,
            ]);

            $membership = new TenantUser([
                'user_id' => $cashier->id,
                'all_branches' => false,
                'joined_at' => now(),
            ]);
            $membership->save();
            $membership->syncRoles([Role::query()->where('slug', 'cashier')->firstOrFail()->id]);
            $membership->syncBranches([$branch->id]);

            $this->seedCatalog();
        });
    }

    /**
     * A small coffee-shop menu so the cashier screen has something to sell.
     */
    private function seedCatalog(): void
    {
        $pb1 = TaxRate::query()->create(['name' => 'PB1', 'rate_bp' => 1000, 'is_inclusive' => false]);

        $categories = [];

        foreach (['Kopi' => 1, 'Non-Kopi' => 2, 'Makanan' => 3] as $name => $order) {
            $categories[$name] = Category::query()->create(['name' => $name, 'sort_order' => $order])->id;
        }

        $menu = [
            ['Kopi Susu Senja', 'Kopi', [['Reguler', 22000], ['Besar', 28000]]],
            ['Americano', 'Kopi', [['Panas', 20000], ['Dingin', 22000]]],
            ['Cappuccino', 'Kopi', [[null, 27000]]],
            ['Es Kopi Aren', 'Kopi', [[null, 24000]]],
            ['Matcha Latte', 'Non-Kopi', [[null, 28000]]],
            ['Cokelat Panas', 'Non-Kopi', [[null, 25000]]],
            ['Teh Tarik', 'Non-Kopi', [[null, 18000]]],
            ['Croissant Butter', 'Makanan', [[null, 21000]]],
            ['Roti Bakar Keju', 'Makanan', [[null, 19000]]],
            ['Pisang Goreng', 'Makanan', [[null, 15000]]],
        ];

        $sugar = ModifierGroup::create(['name' => 'Gula', 'min_select' => 1, 'max_select' => 1, 'sort_order' => 0]);
        foreach (['Normal', 'Sedikit', 'Tanpa gula'] as $position => $option) {
            $sugar->options()->create(['name' => $option, 'price_delta' => 0, 'sort_order' => $position]);
        }

        $extras = ModifierGroup::create(['name' => 'Tambahan', 'min_select' => 0, 'max_select' => 2, 'sort_order' => 1]);
        $extras->options()->create(['name' => 'Extra shot', 'price_delta' => 5000, 'sort_order' => 0]);
        $extras->options()->create(['name' => 'Oat milk', 'price_delta' => 7000, 'sort_order' => 1]);

        // Only these get choices, so the other drinks stay one tap at the till.
        $withModifiers = ['Es Kopi Aren' => [$sugar->id, $extras->id], 'Cappuccino' => [$extras->id]];

        Discount::create(['name' => 'Member', 'type' => Discount::PERCENT, 'value' => 1000, 'min_subtotal' => 0, 'is_active' => true]);
        Discount::create(['name' => 'Potongan', 'type' => Discount::FIXED, 'value' => 5000, 'min_subtotal' => 50000, 'is_active' => true]);

        $save = app(SaveProduct::class);

        foreach ($menu as $index => [$name, $category, $variants]) {
            $save->handle([
                'modifier_group_ids' => $withModifiers[$name] ?? [],
                'name' => $name,
                'category_id' => $categories[$category],
                'tax_rate_id' => $pb1->id,
                'description' => null,
                'is_active' => true,
                'has_variants' => count($variants) > 1,
                'variants' => array_map(fn (array $variant, int $position): array => [
                    'id' => null,
                    'name' => $variant[0],
                    'sku' => sprintf('KS-%02d%s', $index + 1, $variant[0] === null ? '' : '-'.($position + 1)),
                    'barcode' => null,
                    'price' => $variant[1],
                    'cost' => intdiv($variant[1] * 35, 100),
                ], $variants, array_keys($variants)),
            ]);
        }
    }
}
