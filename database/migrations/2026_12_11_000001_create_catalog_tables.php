<?php

use App\Modules\Tenancy\Support\TenantRls;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Catalog: tax rates, categories, products and their sellable variants.
 *
 * Master data is soft-deleted (archived), never hard-deleted, because order
 * lines keep pointing at it. Money is bigint whole rupiah; rates are basis
 * points (1100 = 11.00%).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tax_rates', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name', 60);
            $table->unsignedInteger('rate_bp');
            $table->boolean('is_inclusive')->default(false);
            $table->timestampsTz();
            $table->softDeletesTz();

            $table->unique(['tenant_id', 'id']);
        });
        DB::statement('ALTER TABLE tax_rates ADD CONSTRAINT tax_rates_rate_range CHECK (rate_bp BETWEEN 0 AND 10000)');
        DB::statement('CREATE UNIQUE INDEX tax_rates_tenant_name_unique ON tax_rates (tenant_id, lower(name)) WHERE deleted_at IS NULL');
        TenantRls::enable('tax_rates');

        Schema::create('categories', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name', 80);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestampsTz();
            $table->softDeletesTz();

            $table->unique(['tenant_id', 'id']);
        });
        DB::statement('CREATE UNIQUE INDEX categories_tenant_name_unique ON categories (tenant_id, lower(name)) WHERE deleted_at IS NULL');
        TenantRls::enable('categories');

        Schema::create('products', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('category_id')->nullable();
            $table->uuid('tax_rate_id')->nullable();
            $table->string('name', 120);
            $table->text('description')->nullable();
            $table->boolean('has_variants')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestampsTz();
            $table->softDeletesTz();

            $table->unique(['tenant_id', 'id']);
            $table->index(['tenant_id', 'category_id']);
        });
        // Composite keys: a product can only use its own tenant's category/tax.
        DB::statement('ALTER TABLE products ADD CONSTRAINT products_category_fk FOREIGN KEY (tenant_id, category_id) REFERENCES categories (tenant_id, id)');
        DB::statement('ALTER TABLE products ADD CONSTRAINT products_tax_rate_fk FOREIGN KEY (tenant_id, tax_rate_id) REFERENCES tax_rates (tenant_id, id)');
        TenantRls::enable('products');

        Schema::create('product_variants', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('product_id');
            // Null for the single implicit variant of a product without variants.
            $table->string('name', 80)->nullable();
            $table->string('sku', 64)->nullable();
            $table->string('barcode', 64)->nullable();
            $table->bigInteger('price');
            $table->bigInteger('cost')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestampsTz();
            $table->softDeletesTz();

            $table->unique(['tenant_id', 'id']);
            $table->index(['tenant_id', 'product_id']);
        });
        DB::statement('ALTER TABLE product_variants ADD CONSTRAINT product_variants_product_fk FOREIGN KEY (tenant_id, product_id) REFERENCES products (tenant_id, id)');
        DB::statement('ALTER TABLE product_variants ADD CONSTRAINT product_variants_price_positive CHECK (price >= 0 AND (cost IS NULL OR cost >= 0))');
        DB::statement('CREATE UNIQUE INDEX product_variants_sku_unique ON product_variants (tenant_id, lower(sku)) WHERE sku IS NOT NULL AND deleted_at IS NULL');
        DB::statement('CREATE UNIQUE INDEX product_variants_barcode_unique ON product_variants (tenant_id, barcode) WHERE barcode IS NOT NULL AND deleted_at IS NULL');
        TenantRls::enable('product_variants');
    }

    public function down(): void
    {
        Schema::dropIfExists('product_variants');
        Schema::dropIfExists('products');
        Schema::dropIfExists('categories');
        Schema::dropIfExists('tax_rates');
    }
};
