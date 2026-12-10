<?php

use App\Modules\Tenancy\Support\TenantRls;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Modifiers: choices added to a product at the till ("Gula: sedikit",
 * "Tambahan: extra shot +5.000"). A group has a min/max number of choices;
 * groups are shared and attached to products.
 *
 * Sold modifiers are snapshotted per order line; the line's unit price
 * already includes them (`modifiers_amount` per unit records how much).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('modifier_groups', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name', 60);
            $table->unsignedSmallInteger('min_select')->default(0);
            $table->unsignedSmallInteger('max_select')->default(1);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestampsTz();
            $table->softDeletesTz();

            $table->unique(['tenant_id', 'id']);
        });
        DB::statement('ALTER TABLE modifier_groups ADD CONSTRAINT modifier_groups_range CHECK (max_select >= 1 AND min_select <= max_select)');
        DB::statement('CREATE UNIQUE INDEX modifier_groups_tenant_name_unique ON modifier_groups (tenant_id, lower(name)) WHERE deleted_at IS NULL');
        TenantRls::enable('modifier_groups');

        Schema::create('modifier_options', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('modifier_group_id');
            $table->string('name', 60);
            $table->bigInteger('price_delta')->default(0);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestampsTz();
            $table->softDeletesTz();

            $table->unique(['tenant_id', 'id']);
            $table->index(['tenant_id', 'modifier_group_id']);
        });
        DB::statement('ALTER TABLE modifier_options ADD CONSTRAINT modifier_options_group_fk FOREIGN KEY (tenant_id, modifier_group_id) REFERENCES modifier_groups (tenant_id, id)');
        DB::statement('ALTER TABLE modifier_options ADD CONSTRAINT modifier_options_price CHECK (price_delta >= 0)');
        TenantRls::enable('modifier_options');

        Schema::create('product_modifier_groups', function (Blueprint $table) {
            $table->uuid('tenant_id');
            $table->uuid('product_id');
            $table->uuid('modifier_group_id');
            $table->unsignedInteger('sort_order')->default(0);

            $table->primary(['product_id', 'modifier_group_id']);
        });
        DB::statement('ALTER TABLE product_modifier_groups ADD CONSTRAINT pmg_tenant_fk FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE CASCADE');
        DB::statement('ALTER TABLE product_modifier_groups ADD CONSTRAINT pmg_product_fk FOREIGN KEY (tenant_id, product_id) REFERENCES products (tenant_id, id) ON DELETE CASCADE');
        DB::statement('ALTER TABLE product_modifier_groups ADD CONSTRAINT pmg_group_fk FOREIGN KEY (tenant_id, modifier_group_id) REFERENCES modifier_groups (tenant_id, id) ON DELETE CASCADE');
        TenantRls::enable('product_modifier_groups');

        Schema::table('order_items', function (Blueprint $table) {
            // Per unit, already included in unit_price.
            $table->bigInteger('modifiers_amount')->default(0);
        });

        Schema::create('order_item_modifiers', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('order_item_id');
            $table->uuid('modifier_option_id');
            $table->string('group_name', 60);
            $table->string('option_name', 60);
            $table->bigInteger('price_delta');
            $table->timestampTz('created_at');

            $table->index(['tenant_id', 'order_item_id']);
        });
        DB::statement('ALTER TABLE order_items ADD CONSTRAINT order_items_tenant_id_id_unique UNIQUE (tenant_id, id)');
        DB::statement('ALTER TABLE order_item_modifiers ADD CONSTRAINT oim_item_fk FOREIGN KEY (tenant_id, order_item_id) REFERENCES order_items (tenant_id, id)');
        DB::statement('ALTER TABLE order_item_modifiers ADD CONSTRAINT oim_option_fk FOREIGN KEY (tenant_id, modifier_option_id) REFERENCES modifier_options (tenant_id, id)');
        TenantRls::enableAppendOnly('order_item_modifiers');
    }

    public function down(): void
    {
        Schema::dropIfExists('order_item_modifiers');
        DB::statement('ALTER TABLE order_items DROP CONSTRAINT IF EXISTS order_items_tenant_id_id_unique');
        Schema::table('order_items', fn (Blueprint $table) => $table->dropColumn('modifiers_amount'));
        Schema::dropIfExists('product_modifier_groups');
        Schema::dropIfExists('modifier_options');
        Schema::dropIfExists('modifier_groups');
    }
};
