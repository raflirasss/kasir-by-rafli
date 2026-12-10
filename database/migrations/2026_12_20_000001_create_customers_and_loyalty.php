<?php

use App\Modules\Tenancy\Support\TenantRls;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Customers and loyalty points.
 *
 * - A customer belongs to the business (all branches). Personal data is kept
 *   only with the customer's agreement (`consented_at`, UU PDP No. 27/2022),
 *   minimal (name, phone, optional email), and can be erased on request by
 *   anonymising the row: sales history stays, the person cannot be found.
 *   Rows are never deleted.
 * - Points move only through `loyalty_entries` (append-only); the balance on
 *   the customer is kept with it in the same transaction and may never go
 *   below zero.
 * - Paying with points is a payment method (`points`, confirmed by the
 *   loyalty ledger), so a sale's payments still add up to its total.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tenants', function (Blueprint $table) {
            $table->boolean('loyalty_enabled')->default(false);
            // Earn 1 point per this many rupiah spent (excluding tax).
            $table->unsignedInteger('loyalty_spend_per_point')->default(10_000);
            // A point is worth this many rupiah when paying with it.
            $table->unsignedInteger('loyalty_point_value')->default(100);
        });
        DB::statement('ALTER TABLE tenants ADD CONSTRAINT tenants_loyalty_values CHECK (loyalty_spend_per_point BETWEEN 100 AND 10000000 AND loyalty_point_value BETWEEN 1 AND 1000000)');

        Schema::create('customers', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name', 80)->nullable();
            // Indonesian mobile number as 62…, digits only.
            $table->string('phone', 16)->nullable();
            $table->string('email', 120)->nullable();
            $table->bigInteger('points_balance')->default(0);
            $table->timestampTz('consented_at')->nullable();
            $table->boolean('marketing_consent')->default(false);
            $table->foreignUuid('created_by_user_id')->nullable()->constrained('users');
            $table->timestampTz('anonymized_at')->nullable();
            $table->timestampsTz();

            $table->unique(['tenant_id', 'id']);
        });
        DB::statement('CREATE UNIQUE INDEX customers_phone_unique ON customers (tenant_id, phone) WHERE phone IS NOT NULL');
        DB::statement('ALTER TABLE customers ADD CONSTRAINT customers_points CHECK (points_balance >= 0)');
        DB::statement(<<<'SQL'
            ALTER TABLE customers ADD CONSTRAINT customers_identity CHECK (
                (anonymized_at IS NULL AND name IS NOT NULL AND phone IS NOT NULL AND consented_at IS NOT NULL)
                OR (anonymized_at IS NOT NULL AND name IS NULL AND phone IS NULL AND email IS NULL AND marketing_consent = false)
            )
        SQL);
        TenantRls::enableNoDelete('customers');

        Schema::create('loyalty_entries', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('customer_id');
            $table->uuid('order_id')->nullable();
            $table->string('type', 20);
            $table->bigInteger('points');
            $table->bigInteger('balance_after');
            $table->string('note', 200)->nullable();
            $table->foreignUuid('user_id')->nullable()->constrained('users');
            $table->timestampTz('created_at');

            $table->index(['tenant_id', 'customer_id', 'created_at']);
            $table->index(['tenant_id', 'order_id']);
        });
        DB::statement('ALTER TABLE loyalty_entries ADD CONSTRAINT loyalty_entries_customer_fk FOREIGN KEY (tenant_id, customer_id) REFERENCES customers (tenant_id, id)');
        DB::statement('ALTER TABLE loyalty_entries ADD CONSTRAINT loyalty_entries_order_fk FOREIGN KEY (tenant_id, order_id) REFERENCES orders (tenant_id, id)');
        DB::statement(<<<'SQL'
            ALTER TABLE loyalty_entries ADD CONSTRAINT loyalty_entries_valid CHECK (
                balance_after >= 0 AND points <> 0
                AND (
                    (type IN ('earn', 'redeem_returned') AND points > 0 AND order_id IS NOT NULL)
                    OR (type IN ('redeem', 'earn_reversed') AND points < 0 AND order_id IS NOT NULL)
                    OR (type = 'adjust' AND note IS NOT NULL)
                )
            )
        SQL);
        TenantRls::enableAppendOnly('loyalty_entries');

        Schema::table('orders', function (Blueprint $table) {
            $table->uuid('customer_id')->nullable();
            $table->unsignedInteger('points_earned')->default(0);
            $table->unsignedInteger('points_redeemed')->default(0);
            $table->index(['tenant_id', 'customer_id']);
        });
        DB::statement('ALTER TABLE orders ADD CONSTRAINT orders_customer_fk FOREIGN KEY (tenant_id, customer_id) REFERENCES customers (tenant_id, id)');
        DB::statement('ALTER TABLE orders ADD CONSTRAINT orders_points_need_customer CHECK (customer_id IS NOT NULL OR (points_earned = 0 AND points_redeemed = 0))');

        Schema::table('payments', fn (Blueprint $table) => $table->unsignedInteger('points')->nullable());
        DB::statement('ALTER TABLE payments DROP CONSTRAINT payments_method_valid');
        DB::statement("ALTER TABLE payments ADD CONSTRAINT payments_method_valid CHECK (method IN ('cash', 'card', 'points'))");
        DB::statement('ALTER TABLE payments DROP CONSTRAINT payments_confirmed_via_valid');
        DB::statement(<<<'SQL'
            ALTER TABLE payments ADD CONSTRAINT payments_confirmed_via_valid CHECK (
                (method = 'cash' AND confirmed_via = 'cashier' AND points IS NULL)
                OR (method = 'card' AND confirmed_via = 'edc_slip' AND reference IS NOT NULL AND tendered IS NULL AND change_amount = 0 AND points IS NULL)
                OR (method = 'points' AND confirmed_via = 'loyalty' AND points > 0 AND tendered IS NULL AND change_amount = 0)
            )
        SQL);

        Schema::table('refunds', fn (Blueprint $table) => $table->bigInteger('points_amount')->default(0));
        DB::statement('ALTER TABLE refunds DROP CONSTRAINT refunds_amounts');
        DB::statement(<<<'SQL'
            ALTER TABLE refunds ADD CONSTRAINT refunds_amounts CHECK (
                cash_amount >= 0 AND card_amount >= 0 AND points_amount >= 0
                AND amount = cash_amount + card_amount + points_amount AND amount > 0
                AND (cash_amount = 0 OR cash_session_id IS NOT NULL)
                AND (card_amount = 0 OR card_reference IS NOT NULL)
            )
        SQL);
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE refunds DROP CONSTRAINT refunds_amounts');
        DB::statement(<<<'SQL'
            ALTER TABLE refunds ADD CONSTRAINT refunds_amounts CHECK (
                cash_amount >= 0 AND card_amount >= 0 AND amount = cash_amount + card_amount AND amount > 0
                AND (cash_amount = 0 OR cash_session_id IS NOT NULL)
                AND (card_amount = 0 OR card_reference IS NOT NULL)
            )
        SQL);
        Schema::table('refunds', fn (Blueprint $table) => $table->dropColumn('points_amount'));
        DB::statement('ALTER TABLE payments DROP CONSTRAINT payments_confirmed_via_valid');
        DB::statement(<<<'SQL'
            ALTER TABLE payments ADD CONSTRAINT payments_confirmed_via_valid CHECK (
                (method = 'cash' AND confirmed_via = 'cashier')
                OR (method = 'card' AND confirmed_via = 'edc_slip' AND reference IS NOT NULL AND tendered IS NULL AND change_amount = 0)
            )
        SQL);
        DB::statement('ALTER TABLE payments DROP CONSTRAINT payments_method_valid');
        DB::statement("ALTER TABLE payments ADD CONSTRAINT payments_method_valid CHECK (method IN ('cash', 'card'))");
        Schema::table('payments', fn (Blueprint $table) => $table->dropColumn('points'));
        DB::statement('ALTER TABLE orders DROP CONSTRAINT orders_points_need_customer');
        DB::statement('ALTER TABLE orders DROP CONSTRAINT orders_customer_fk');
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn(['customer_id', 'points_earned', 'points_redeemed']));
        Schema::dropIfExists('loyalty_entries');
        Schema::dropIfExists('customers');
        DB::statement('ALTER TABLE tenants DROP CONSTRAINT tenants_loyalty_values');
        Schema::table('tenants', fn (Blueprint $table) => $table->dropColumn(['loyalty_enabled', 'loyalty_spend_per_point', 'loyalty_point_value']));
    }
};
