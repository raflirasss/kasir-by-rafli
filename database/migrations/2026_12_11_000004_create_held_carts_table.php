<?php

use App\Modules\Tenancy\Support\TenantRls;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Carts put aside at the till ("tahan") to be finished later, by any cashier
 * of the same branch. A held cart is not a sale: no number, no money, no
 * prices (they are recomputed when the cart is paid), so it is deleted when
 * resumed or discarded.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('held_carts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('branch_id');
            $table->string('label', 60)->nullable();
            // [{variant_id, quantity, note}]
            $table->jsonb('items');
            $table->foreignUuid('held_by_user_id')->constrained('users');
            $table->timestampsTz();

            $table->index(['tenant_id', 'branch_id', 'created_at']);
        });
        DB::statement('ALTER TABLE held_carts ADD CONSTRAINT held_carts_branch_fk FOREIGN KEY (tenant_id, branch_id) REFERENCES branches (tenant_id, id)');
        DB::statement("ALTER TABLE held_carts ADD CONSTRAINT held_carts_items_array CHECK (jsonb_typeof(items) = 'array' AND jsonb_array_length(items) > 0)");
        TenantRls::enable('held_carts');
    }

    public function down(): void
    {
        Schema::dropIfExists('held_carts');
    }
};
