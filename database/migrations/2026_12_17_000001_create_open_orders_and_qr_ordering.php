<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Restaurant, part 2: orders placed now and paid later, and ordering from a
 * table's QR code.
 *
 * - `status = open`: placed, not paid. No shift, no payment, nothing paid;
 *   a shift is attached when the bill is settled.
 * - `channel = qr`: placed by a guest at a table. It waits for staff to
 *   confirm it (`confirmed_at`) before it reaches the kitchen. Every other
 *   order is confirmed when it is placed.
 * - `cashier_user_id` is whoever took the payment, so it is empty while an
 *   order is open; `placed_by_user_id` is the member who rang it up (empty
 *   for QR orders).
 * - A table's QR token is stored twice: as a SHA-256 hash to find the table
 *   from the URL, and encrypted with the app key so staff can print the
 *   same code again. Rotating replaces both and kills old codes.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->uuid('cashier_user_id')->nullable()->change();
            $table->foreignUuid('placed_by_user_id')->nullable()->constrained('users');
            $table->timestampTz('confirmed_at')->nullable();
            $table->foreignUuid('confirmed_by_user_id')->nullable()->constrained('users');
            // Opaque reference a guest uses to follow a QR order.
            $table->string('public_ref', 32)->nullable()->unique();
        });

        DB::statement('UPDATE orders SET confirmed_at = created_at, placed_by_user_id = cashier_user_id');

        DB::statement('ALTER TABLE orders DROP CONSTRAINT orders_status_valid');
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_status_valid CHECK (status IN ('open', 'completed', 'voided'))");
        DB::statement('ALTER TABLE orders DROP CONSTRAINT orders_channel_valid');
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_channel_valid CHECK (channel IN ('pos', 'pos_offline', 'qr'))");
        DB::statement(<<<'SQL'
            ALTER TABLE orders ADD CONSTRAINT orders_open_unpaid CHECK (
                status <> 'open' OR (
                    payment_status = 'unpaid' AND paid_total = 0 AND change_amount = 0
                    AND cash_session_id IS NULL AND completed_at IS NULL
                )
            )
        SQL);
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_completed_cashier CHECK (status <> 'completed' OR (cashier_user_id IS NOT NULL AND completed_at IS NOT NULL))");
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_confirmed CHECK (confirmed_at IS NOT NULL OR (channel = 'qr' AND status IN ('open', 'voided')))");
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_qr_ref CHECK ((channel = 'qr') = (public_ref IS NOT NULL))");
        DB::statement("CREATE INDEX orders_open_idx ON orders (tenant_id, branch_id) WHERE status = 'open'");

        Schema::table('branches', fn (Blueprint $table) => $table->boolean('qr_ordering_enabled')->default(false));

        Schema::table('dining_tables', function (Blueprint $table) {
            $table->string('qr_token_hash', 64)->nullable()->unique();
            $table->text('qr_token_encrypted')->nullable();
            $table->timestampTz('qr_rotated_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('dining_tables', fn (Blueprint $table) => $table->dropColumn(['qr_token_hash', 'qr_token_encrypted', 'qr_rotated_at']));
        Schema::table('branches', fn (Blueprint $table) => $table->dropColumn('qr_ordering_enabled'));
        DB::statement('DROP INDEX IF EXISTS orders_open_idx');
        foreach (['orders_qr_ref', 'orders_confirmed', 'orders_completed_cashier', 'orders_open_unpaid', 'orders_channel_valid', 'orders_status_valid'] as $constraint) {
            DB::statement("ALTER TABLE orders DROP CONSTRAINT IF EXISTS {$constraint}");
        }
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_status_valid CHECK (status IN ('completed', 'voided'))");
        DB::statement("ALTER TABLE orders ADD CONSTRAINT orders_channel_valid CHECK (channel IN ('pos', 'pos_offline'))");
        Schema::table('orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('confirmed_by_user_id');
            $table->dropConstrainedForeignId('placed_by_user_id');
            $table->dropColumn(['confirmed_at', 'public_ref']);
        });
    }
};
