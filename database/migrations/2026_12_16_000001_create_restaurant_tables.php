<?php

use App\Modules\Tenancy\Support\TenantRls;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Restaurant, part 1: tables, dine-in or takeaway orders, queue numbers and
 * kitchen tickets.
 *
 * - A branch opts in to the kitchen display and to queue numbers; queue
 *   numbers restart every business day or every shift.
 * - An order records how it is served (takeaway / dine in), at which table
 *   (name kept as it was), the queue number and the name to call.
 * - Each order with something for the kitchen gets one ticket whose status
 *   moves new → preparing → ready → served (or cancelled on a void). Which
 *   lines go to the kitchen is decided at the sale and kept on the line.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('branches', function (Blueprint $table) {
            $table->boolean('kitchen_enabled')->default(false);
            $table->boolean('queue_enabled')->default(false);
            $table->string('queue_reset', 8)->default('daily');
        });
        DB::statement("ALTER TABLE branches ADD CONSTRAINT branches_queue_reset_valid CHECK (queue_reset IN ('daily', 'shift'))");

        Schema::table('products', fn (Blueprint $table) => $table->boolean('sends_to_kitchen')->default(true));
        Schema::table('order_items', fn (Blueprint $table) => $table->boolean('to_kitchen')->default(false));

        Schema::create('dining_tables', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('branch_id');
            $table->string('name', 32);
            $table->string('area', 48)->nullable();
            $table->unsignedSmallInteger('seats')->default(2);
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestampsTz();
            $table->softDeletesTz();

            $table->unique(['tenant_id', 'id']);
            $table->unique(['tenant_id', 'branch_id', 'id']);
        });
        DB::statement('ALTER TABLE dining_tables ADD CONSTRAINT dining_tables_branch_fk FOREIGN KEY (tenant_id, branch_id) REFERENCES branches (tenant_id, id)');
        DB::statement('ALTER TABLE dining_tables ADD CONSTRAINT dining_tables_seats CHECK (seats BETWEEN 1 AND 99)');
        DB::statement('CREATE UNIQUE INDEX dining_tables_name_unique ON dining_tables (tenant_id, branch_id, lower(name)) WHERE deleted_at IS NULL');
        TenantRls::enable('dining_tables');

        Schema::table('orders', function (Blueprint $table) {
            $table->string('service_type', 12)->default('takeaway');
            $table->uuid('dining_table_id')->nullable();
            $table->string('table_name', 32)->nullable();
            $table->unsignedInteger('queue_number')->nullable();
            $table->string('customer_name', 60)->nullable();
        });
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_service_type_valid CHECK (service_type IN ('takeaway', 'dine_in'))");
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_table_dine_in CHECK (dining_table_id IS NULL OR service_type = 'dine_in')");
        DB::statement('ALTER TABLE orders ADD CONSTRAINT orders_table_fk FOREIGN KEY (tenant_id, branch_id, dining_table_id) REFERENCES dining_tables (tenant_id, branch_id, id)');

        // Queue counters per branch and scope (`d:2026-12-10` or `s:{shift id}`).
        Schema::create('queue_sequences', function (Blueprint $table) {
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('branch_id');
            $table->string('scope', 48);
            $table->unsignedInteger('last_value');

            $table->primary(['tenant_id', 'branch_id', 'scope']);
        });
        DB::statement('ALTER TABLE queue_sequences ADD CONSTRAINT queue_sequences_branch_fk FOREIGN KEY (tenant_id, branch_id) REFERENCES branches (tenant_id, id)');
        TenantRls::enable('queue_sequences');

        Schema::create('kitchen_tickets', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('branch_id');
            $table->uuid('order_id');
            $table->string('status', 12);
            $table->timestampTz('started_at')->nullable();
            $table->timestampTz('ready_at')->nullable();
            $table->timestampTz('served_at')->nullable();
            $table->timestampTz('cancelled_at')->nullable();
            $table->timestampsTz();

            $table->unique(['tenant_id', 'order_id']);
            $table->index(['tenant_id', 'branch_id', 'status']);
        });
        DB::statement('ALTER TABLE kitchen_tickets ADD CONSTRAINT kitchen_tickets_branch_fk FOREIGN KEY (tenant_id, branch_id) REFERENCES branches (tenant_id, id)');
        DB::statement('ALTER TABLE kitchen_tickets ADD CONSTRAINT kitchen_tickets_order_fk FOREIGN KEY (tenant_id, order_id) REFERENCES orders (tenant_id, id)');
        DB::statement(<<<'SQL'
            ALTER TABLE kitchen_tickets ADD CONSTRAINT kitchen_tickets_status_valid CHECK (
                status IN ('new', 'preparing', 'ready', 'served', 'cancelled')
                AND (status <> 'cancelled' OR cancelled_at IS NOT NULL)
                AND (status NOT IN ('ready', 'served') OR ready_at IS NOT NULL)
                AND (status <> 'served' OR served_at IS NOT NULL)
            )
        SQL);
        TenantRls::enableNoDelete('kitchen_tickets');
    }

    public function down(): void
    {
        Schema::dropIfExists('kitchen_tickets');
        Schema::dropIfExists('queue_sequences');
        DB::statement('ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_table_fk');
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn(['service_type', 'dining_table_id', 'table_name', 'queue_number', 'customer_name']));
        Schema::dropIfExists('dining_tables');
        Schema::table('order_items', fn (Blueprint $table) => $table->dropColumn('to_kitchen'));
        Schema::table('products', fn (Blueprint $table) => $table->dropColumn('sends_to_kitchen'));
        Schema::table('branches', fn (Blueprint $table) => $table->dropColumn(['kitchen_enabled', 'queue_enabled', 'queue_reset']));
    }
};
