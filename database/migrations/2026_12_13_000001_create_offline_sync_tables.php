<?php

use App\Modules\Tenancy\Support\TenantRls;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Offline sales.
 *
 * A sale made while the till had no connection is queued on the device and
 * replayed later through the sync endpoint, with the same `client_uuid`
 * (idempotent). The server re-prices it like any sale. When it cannot be
 * applied as is (price changed, product archived, shift already closed...),
 * nothing is guessed: an `offline_sale_conflicts` row keeps the device's
 * payload for a manager to accept or reject.
 *
 * An accepted conflict becomes an order whose lines are priced by the server
 * and whose total is what the customer actually paid on the device; the
 * difference is stored openly in `orders.adjustment_total`.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->uuid('device_id')->nullable();
            // Device clock at the time of sale (untrusted; clamped to the shift).
            $table->timestampTz('offline_sold_at')->nullable();
            $table->timestampTz('synced_at')->nullable();
            // Device total − server total, for accepted offline conflicts.
            $table->bigInteger('adjustment_total')->default(0);
        });
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_channel_valid CHECK (channel IN ('pos', 'pos_offline'))");
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_adjustment_offline CHECK (adjustment_total = 0 OR channel = 'pos_offline')");

        Schema::create('offline_sale_conflicts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('branch_id');
            $table->uuid('cash_session_id');
            $table->foreignUuid('cashier_user_id')->constrained('users');
            $table->uuid('device_id')->nullable();
            $table->uuid('client_uuid');
            $table->jsonb('payload');
            $table->string('reason', 32);
            $table->string('message', 255);
            $table->bigInteger('device_total');
            $table->bigInteger('server_total')->nullable();
            $table->timestampTz('sold_at');
            $table->string('status', 16)->default('pending');
            $table->foreignUuid('resolved_by_user_id')->nullable()->constrained('users');
            $table->timestampTz('resolved_at')->nullable();
            $table->string('resolution_note', 500)->nullable();
            $table->uuid('order_id')->nullable();
            $table->timestampsTz();

            $table->unique(['tenant_id', 'client_uuid']);
            $table->index(['tenant_id', 'status', 'created_at']);
        });
        DB::statement('ALTER TABLE offline_sale_conflicts ADD CONSTRAINT osc_branch_fk FOREIGN KEY (tenant_id, branch_id) REFERENCES branches (tenant_id, id)');
        DB::statement('ALTER TABLE offline_sale_conflicts ADD CONSTRAINT osc_session_fk FOREIGN KEY (tenant_id, cash_session_id) REFERENCES cash_sessions (tenant_id, id)');
        DB::statement('ALTER TABLE offline_sale_conflicts ADD CONSTRAINT osc_order_fk FOREIGN KEY (tenant_id, order_id) REFERENCES orders (tenant_id, id)');
        DB::statement("ALTER TABLE offline_sale_conflicts ADD CONSTRAINT osc_reason_valid CHECK (reason IN ('price_changed', 'unavailable', 'discount', 'shift_closed', 'invalid'))");
        DB::statement("ALTER TABLE offline_sale_conflicts ADD CONSTRAINT osc_status_valid CHECK (status IN ('pending', 'accepted', 'rejected'))");
        DB::statement(<<<'SQL'
            ALTER TABLE offline_sale_conflicts ADD CONSTRAINT osc_resolution_consistent CHECK (
                (status = 'pending' AND resolved_at IS NULL AND order_id IS NULL)
                OR (status = 'accepted' AND resolved_at IS NOT NULL AND order_id IS NOT NULL)
                OR (status = 'rejected' AND resolved_at IS NOT NULL AND order_id IS NULL AND resolution_note IS NOT NULL)
            )
        SQL);
        TenantRls::enableNoDelete('offline_sale_conflicts');
    }

    public function down(): void
    {
        Schema::dropIfExists('offline_sale_conflicts');
        DB::statement('ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_adjustment_offline');
        DB::statement('ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_channel_valid');
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn(['device_id', 'offline_sold_at', 'synced_at', 'adjustment_total']));
    }
};
