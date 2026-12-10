<?php

use App\Modules\Tenancy\Support\TenantRls;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Card payments on a standalone EDC terminal, and refunds.
 *
 * An EDC payment is not an integration: the terminal is not connected to
 * this system. The cashier records the approval code printed on the
 * terminal's slip, and the payment is stored with `confirmed_via =
 * 'edc_slip'` so reports can always tell it apart from a provider-confirmed
 * payment. No card number (PAN) or CVV is stored, by design there is no
 * column for it.
 *
 * Refunds are full refunds of a completed order whose shift is closed (a sale
 * in an open shift is voided instead). Cash is paid out of the refunding
 * cashier's open shift; card refunds are done on the terminal and recorded
 * with its reference.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            // Approval / trace code from the EDC slip.
            $table->string('reference', 40)->nullable();
        });
        DB::statement('ALTER TABLE payments DROP CONSTRAINT payments_method_valid');
        DB::statement("ALTER TABLE payments ADD CONSTRAINT payments_method_valid CHECK (method IN ('cash', 'card'))");
        DB::statement('ALTER TABLE payments DROP CONSTRAINT payments_confirmed_via_valid');
        DB::statement(<<<'SQL'
            ALTER TABLE payments ADD CONSTRAINT payments_confirmed_via_valid CHECK (
                (method = 'cash' AND confirmed_via = 'cashier')
                OR (method = 'card' AND confirmed_via = 'edc_slip' AND reference IS NOT NULL AND tendered IS NULL AND change_amount = 0)
            )
        SQL);

        Schema::create('refunds', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('order_id');
            $table->uuid('branch_id');
            // The shift whose drawer paid out the cash part, if any.
            $table->uuid('cash_session_id')->nullable();
            $table->bigInteger('amount');
            $table->bigInteger('cash_amount');
            $table->bigInteger('card_amount');
            $table->string('card_reference', 40)->nullable();
            $table->string('reason', 200);
            $table->foreignUuid('refunded_by_user_id')->constrained('users');
            $table->timestampTz('created_at');

            // Full refunds only: one per order.
            $table->unique(['tenant_id', 'order_id']);
            $table->index(['tenant_id', 'branch_id', 'created_at']);
        });
        DB::statement('ALTER TABLE refunds ADD CONSTRAINT refunds_order_fk FOREIGN KEY (tenant_id, order_id) REFERENCES orders (tenant_id, id)');
        DB::statement('ALTER TABLE refunds ADD CONSTRAINT refunds_branch_fk FOREIGN KEY (tenant_id, branch_id) REFERENCES branches (tenant_id, id)');
        DB::statement('ALTER TABLE refunds ADD CONSTRAINT refunds_session_fk FOREIGN KEY (tenant_id, cash_session_id) REFERENCES cash_sessions (tenant_id, id)');
        DB::statement(<<<'SQL'
            ALTER TABLE refunds ADD CONSTRAINT refunds_amounts CHECK (
                cash_amount >= 0 AND card_amount >= 0 AND amount = cash_amount + card_amount AND amount > 0
                AND (cash_amount = 0 OR cash_session_id IS NOT NULL)
                AND (card_amount = 0 OR card_reference IS NOT NULL)
            )
        SQL);
        TenantRls::enableAppendOnly('refunds');

        DB::statement('ALTER TABLE cash_movements DROP CONSTRAINT cash_movements_type_valid');
        DB::statement("ALTER TABLE cash_movements ADD CONSTRAINT cash_movements_type_valid CHECK (type IN ('sale', 'void', 'refund', 'cash_in', 'cash_out'))");
        DB::statement('ALTER TABLE cash_movements DROP CONSTRAINT cash_movements_sign');
        DB::statement(<<<'SQL'
            ALTER TABLE cash_movements ADD CONSTRAINT cash_movements_sign CHECK (
                (type IN ('sale', 'cash_in') AND amount > 0) OR (type IN ('void', 'refund', 'cash_out') AND amount < 0)
            )
        SQL);

        Schema::table('cash_sessions', function (Blueprint $table) {
            // Card total the cashier read from the terminal's settlement.
            $table->bigInteger('card_settlement_amount')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('cash_sessions', fn (Blueprint $table) => $table->dropColumn('card_settlement_amount'));
        DB::statement('ALTER TABLE cash_movements DROP CONSTRAINT cash_movements_sign');
        DB::statement("ALTER TABLE cash_movements ADD CONSTRAINT cash_movements_sign CHECK ((type IN ('sale', 'cash_in') AND amount > 0) OR (type IN ('void', 'cash_out') AND amount < 0))");
        DB::statement('ALTER TABLE cash_movements DROP CONSTRAINT cash_movements_type_valid');
        DB::statement("ALTER TABLE cash_movements ADD CONSTRAINT cash_movements_type_valid CHECK (type IN ('sale', 'void', 'cash_in', 'cash_out'))");
        Schema::dropIfExists('refunds');
        DB::statement('ALTER TABLE payments DROP CONSTRAINT payments_confirmed_via_valid');
        DB::statement("ALTER TABLE payments ADD CONSTRAINT payments_confirmed_via_valid CHECK (confirmed_via IN ('cashier'))");
        DB::statement('ALTER TABLE payments DROP CONSTRAINT payments_method_valid');
        DB::statement("ALTER TABLE payments ADD CONSTRAINT payments_method_valid CHECK (method IN ('cash'))");
        Schema::table('payments', fn (Blueprint $table) => $table->dropColumn('reference'));
    }
};
