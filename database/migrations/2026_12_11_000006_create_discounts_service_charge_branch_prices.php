<?php

use App\Modules\Tenancy\Support\TenantRls;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Discounts (predefined, optionally scheduled, applied to a whole order),
 * a per-branch service charge, and per-branch variant prices.
 *
 * Order-level amounts are snapshotted on the order; the discount is also
 * allocated to the lines so tax is computed on what was actually charged.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('discounts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name', 60);
            $table->string('type', 10);
            // Basis points for `percent`, whole rupiah for `fixed`.
            $table->bigInteger('value');
            $table->bigInteger('min_subtotal')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestampTz('starts_at')->nullable();
            $table->timestampTz('ends_at')->nullable();
            $table->timestampsTz();
            $table->softDeletesTz();

            $table->unique(['tenant_id', 'id']);
        });
        DB::statement("ALTER TABLE discounts ADD CONSTRAINT discounts_type_valid CHECK (type IN ('percent', 'fixed'))");
        DB::statement("ALTER TABLE discounts ADD CONSTRAINT discounts_value_range CHECK (value > 0 AND (type <> 'percent' OR value <= 10000) AND min_subtotal >= 0)");
        DB::statement('ALTER TABLE discounts ADD CONSTRAINT discounts_window CHECK (starts_at IS NULL OR ends_at IS NULL OR starts_at < ends_at)');
        DB::statement('CREATE UNIQUE INDEX discounts_tenant_name_unique ON discounts (tenant_id, lower(name)) WHERE deleted_at IS NULL');
        TenantRls::enable('discounts');

        Schema::table('branches', function (Blueprint $table) {
            $table->unsignedInteger('service_charge_bp')->default(0);
        });
        DB::statement('ALTER TABLE branches ADD CONSTRAINT branches_service_charge_range CHECK (service_charge_bp <= 10000)');

        Schema::create('branch_variant_prices', function (Blueprint $table) {
            $table->uuid('tenant_id');
            $table->uuid('branch_id');
            $table->uuid('product_variant_id');
            $table->bigInteger('price');
            $table->timestampsTz();

            $table->primary(['branch_id', 'product_variant_id']);
        });
        DB::statement('ALTER TABLE branch_variant_prices ADD CONSTRAINT bvp_tenant_fk FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE CASCADE');
        DB::statement('ALTER TABLE branch_variant_prices ADD CONSTRAINT bvp_branch_fk FOREIGN KEY (tenant_id, branch_id) REFERENCES branches (tenant_id, id) ON DELETE CASCADE');
        DB::statement('ALTER TABLE branch_variant_prices ADD CONSTRAINT bvp_variant_fk FOREIGN KEY (tenant_id, product_variant_id) REFERENCES product_variants (tenant_id, id) ON DELETE CASCADE');
        DB::statement('ALTER TABLE branch_variant_prices ADD CONSTRAINT bvp_price CHECK (price >= 0)');
        TenantRls::enable('branch_variant_prices');

        Schema::table('orders', function (Blueprint $table) {
            $table->bigInteger('discount_total')->default(0);
            $table->bigInteger('service_charge_total')->default(0);
            $table->unsignedInteger('service_charge_bp')->default(0);
            $table->uuid('discount_id')->nullable();
            $table->string('discount_name', 60)->nullable();
            $table->string('discount_type', 10)->nullable();
            $table->bigInteger('discount_value')->nullable();
        });
        DB::statement('ALTER TABLE orders ADD CONSTRAINT orders_discount_fk FOREIGN KEY (tenant_id, discount_id) REFERENCES discounts (tenant_id, id)');
        DB::statement('ALTER TABLE orders ADD CONSTRAINT orders_adjustments CHECK (discount_total >= 0 AND discount_total <= subtotal AND service_charge_total >= 0)');

        Schema::table('order_items', function (Blueprint $table) {
            // Share of the order discount allocated to this line.
            $table->bigInteger('discount_amount')->default(0);
        });
        DB::statement('ALTER TABLE order_items ADD CONSTRAINT order_items_discount_range CHECK (discount_amount >= 0 AND discount_amount <= line_subtotal)');
    }

    public function down(): void
    {
        Schema::table('order_items', fn (Blueprint $table) => $table->dropColumn('discount_amount'));
        DB::statement('ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_adjustments');
        DB::statement('ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_discount_fk');
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn([
            'discount_total', 'service_charge_total', 'service_charge_bp', 'discount_id', 'discount_name', 'discount_type', 'discount_value',
        ]));
        Schema::dropIfExists('branch_variant_prices');
        DB::statement('ALTER TABLE branches DROP CONSTRAINT IF EXISTS branches_service_charge_range');
        Schema::table('branches', fn (Blueprint $table) => $table->dropColumn('service_charge_bp'));
        Schema::dropIfExists('discounts');
    }
};
