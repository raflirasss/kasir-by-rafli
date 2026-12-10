<?php

namespace Database\Seeders;

use App\Models\User;
use App\Modules\Access\Models\Role;
use App\Modules\Branches\Actions\CreateBranch;
use App\Modules\Branches\Models\Branch;
use App\Modules\Catalog\Actions\SaveProduct;
use App\Modules\Catalog\Models\Category;
use App\Modules\Catalog\Models\Discount;
use App\Modules\Catalog\Models\ModifierGroup;
use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Catalog\Models\TaxRate;
use App\Modules\Inventory\Actions\SaveRecipe;
use App\Modules\Inventory\Models\InventoryItem;
use App\Modules\Inventory\Models\Supplier;
use App\Modules\Inventory\Support\StockLedger;
use App\Modules\Onboarding\Actions\RegisterBusiness;
use App\Modules\Restaurant\Models\DiningTable;
use App\Modules\Restaurant\Support\TableQr;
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
            $this->seedInventory();
            $this->seedRestaurant();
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

    /**
     * Ingredients with recipes for the coffees, croissants counted per piece,
     * and opening stock in both branches.
     */
    private function seedInventory(): void
    {
        $ingredients = [
            // name, unit, minimum, opening per branch, cost per unit
            'Biji kopi' => ['g', '500', '3000', 250],
            'Susu segar' => ['ml', '2000', '10000', 22],
            'Gula aren' => ['g', '300', '2000', 40],
        ];
        foreach ($ingredients as $name => [$unit, $minimum]) {
            $item = new InventoryItem;
            $item->name = $name;
            $item->unit = $unit;
            $item->min_stock = $minimum;
            $item->save();
        }

        $find = fn (string $name): InventoryItem => InventoryItem::query()->where('name', $name)->firstOrFail();

        $croissant = ProductVariant::query()->where('sku', 'KS-08')->firstOrFail();
        $tracked = new InventoryItem;
        $tracked->name = 'Croissant Butter';
        $tracked->unit = 'pcs';
        $tracked->product_variant_id = $croissant->id;
        $tracked->min_stock = '5';
        $tracked->save();

        $recipes = [
            'KS-01-1' => ['Biji kopi' => '18', 'Susu segar' => '150', 'Gula aren' => '20'],
            'KS-01-2' => ['Biji kopi' => '18', 'Susu segar' => '220', 'Gula aren' => '30'],
            'KS-02-1' => ['Biji kopi' => '18'],
            'KS-02-2' => ['Biji kopi' => '18'],
            'KS-03' => ['Biji kopi' => '18', 'Susu segar' => '180'],
            'KS-04' => ['Biji kopi' => '18', 'Susu segar' => '150', 'Gula aren' => '25'],
        ];
        $save = app(SaveRecipe::class);

        foreach ($recipes as $sku => $lines) {
            $variant = ProductVariant::query()->where('sku', $sku)->firstOrFail();
            $save->handle($variant, array_map(
                fn (string $name, string $quantity): array => ['inventory_item_id' => $find($name)->id, 'quantity' => $quantity],
                array_keys($lines),
                array_values($lines),
            ));
        }

        $ledger = app(StockLedger::class);

        foreach (Branch::query()->get() as $branch) {
            foreach ($ingredients as $name => [, , $opening, $cost]) {
                $ledger->post($branch->id, $find($name)->id, 'adjustment', $opening, ['cost_total' => (int) $opening * $cost, 'reason' => 'Stok awal']);
            }

            $ledger->post($branch->id, $tracked->id, 'adjustment', '20', ['cost_total' => 20 * 9000, 'reason' => 'Stok awal']);
        }

        $suppliers = [
            ['CV Biji Nusantara', 'Pak Dimas', '0812-1111-2222', 'Kirim tiap Senin'],
            ['Susu Segar Lembang', 'Bu Rina', '0813-3333-4444', null],
            ['Roti Pagi Bakery', null, '022-555-6666', 'Croissant titip harian'],
        ];

        foreach ($suppliers as [$name, $contact, $phone, $note]) {
            $supplier = new Supplier;
            $supplier->name = $name;
            $supplier->contact_name = $contact;
            $supplier->phone = $phone;
            $supplier->note = $note;
            $supplier->save();
        }
    }

    /**
     * The main branch runs as a café with tables, a kitchen display and
     * queue numbers; Dago stays a simple counter.
     */
    private function seedRestaurant(): void
    {
        $main = Branch::query()->where('is_main', true)->firstOrFail();
        $main->kitchen_enabled = true;
        $main->queue_enabled = true;
        $main->qr_ordering_enabled = true;
        $main->save();

        $tables = [['A1', 'Dalam', 2], ['A2', 'Dalam', 2], ['A3', 'Dalam', 4], ['A4', 'Dalam', 4], ['T1', 'Teras', 4], ['T2', 'Teras', 6]];

        foreach ($tables as $position => [$name, $area, $seats]) {
            $table = new DiningTable;
            $table->branch_id = $main->id;
            $table->name = $name;
            $table->area = $area;
            $table->seats = $seats;
            $table->sort_order = $position;
            app(TableQr::class)->rotate($table);
            $table->save();
        }

        // Ready-made: handed over from the display case, not cooked.
        Product::query()->where('name', 'Croissant Butter')->update(['sends_to_kitchen' => false]);
    }
}
