<?php

use App\Modules\Tenancy\Support\TenantRls;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Inventory, ledger first.
 *
 * `stock_movements` is the record: append-only, one row per change, signed
 * quantity. `stock_balances` is a projection kept by a trigger on every
 * movement insert, in the same transaction, under a row lock — so a balance
 * is always the sum of its movements and concurrent sales queue on the lock
 * instead of overwriting each other. The application cannot write balances
 * itself: their insert/update policy only passes inside the trigger.
 *
 * Valuation is moving average: incoming stock with a cost moves the average;
 * outgoing stock is costed at the average by the trigger (`cost_total`).
 *
 * Stock lives per branch. Quantities are numeric(14,3) so ingredients can be
 * counted in grams or millilitres.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('inventory_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('unit', 8);
            // Set when the item is a sellable variant counted directly.
            $table->uuid('product_variant_id')->nullable();
            $table->decimal('min_stock', 14, 3)->default(0);
            $table->timestampsTz();
            $table->softDeletesTz();

            $table->unique(['tenant_id', 'id']);
        });
        DB::statement('ALTER TABLE inventory_items ADD CONSTRAINT inventory_items_variant_fk FOREIGN KEY (tenant_id, product_variant_id) REFERENCES product_variants (tenant_id, id)');
        DB::statement("ALTER TABLE inventory_items ADD CONSTRAINT inventory_items_unit_valid CHECK (unit IN ('pcs', 'g', 'kg', 'ml', 'l'))");
        DB::statement('ALTER TABLE inventory_items ADD CONSTRAINT inventory_items_min_stock CHECK (min_stock >= 0)');
        DB::statement('CREATE UNIQUE INDEX inventory_items_variant_unique ON inventory_items (tenant_id, product_variant_id) WHERE product_variant_id IS NOT NULL AND deleted_at IS NULL');
        DB::statement('CREATE UNIQUE INDEX inventory_items_name_unique ON inventory_items (tenant_id, lower(name)) WHERE deleted_at IS NULL');
        TenantRls::enable('inventory_items');

        // What one sold unit of a variant uses up.
        Schema::create('recipe_lines', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('product_variant_id');
            $table->uuid('inventory_item_id');
            $table->decimal('quantity', 12, 3);
            $table->timestampsTz();

            $table->unique(['tenant_id', 'product_variant_id', 'inventory_item_id']);
        });
        DB::statement('ALTER TABLE recipe_lines ADD CONSTRAINT recipe_lines_variant_fk FOREIGN KEY (tenant_id, product_variant_id) REFERENCES product_variants (tenant_id, id)');
        DB::statement('ALTER TABLE recipe_lines ADD CONSTRAINT recipe_lines_item_fk FOREIGN KEY (tenant_id, inventory_item_id) REFERENCES inventory_items (tenant_id, id)');
        DB::statement('ALTER TABLE recipe_lines ADD CONSTRAINT recipe_lines_quantity_positive CHECK (quantity > 0)');
        TenantRls::enable('recipe_lines');

        Schema::create('stock_balances', function (Blueprint $table) {
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('branch_id');
            $table->uuid('inventory_item_id');
            $table->decimal('quantity', 14, 3)->default(0);
            // Rupiah per unit; fractional because a gram can cost Rp 0,15.
            $table->decimal('avg_cost', 18, 4)->default(0);
            $table->timestampTz('updated_at')->nullable();

            $table->primary(['tenant_id', 'branch_id', 'inventory_item_id']);
        });
        DB::statement('ALTER TABLE stock_balances ADD CONSTRAINT stock_balances_branch_fk FOREIGN KEY (tenant_id, branch_id) REFERENCES branches (tenant_id, id)');
        DB::statement('ALTER TABLE stock_balances ADD CONSTRAINT stock_balances_item_fk FOREIGN KEY (tenant_id, inventory_item_id) REFERENCES inventory_items (tenant_id, id)');

        Schema::create('stock_movements', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('branch_id');
            $table->uuid('inventory_item_id');
            $table->string('type', 16);
            $table->decimal('quantity', 14, 3);
            // Value of the movement in rupiah. Given for incoming stock with a
            // known cost; computed by the trigger otherwise.
            $table->bigInteger('cost_total')->nullable();
            $table->decimal('balance_after', 14, 3)->nullable();
            $table->uuid('order_id')->nullable();
            $table->uuid('order_item_id')->nullable();
            $table->string('source_type', 24)->nullable();
            $table->uuid('source_id')->nullable();
            $table->string('reason', 255)->nullable();
            $table->foreignUuid('user_id')->nullable()->constrained('users');
            $table->timestampTz('created_at');

            $table->index(['tenant_id', 'branch_id', 'inventory_item_id', 'created_at']);
            $table->index(['tenant_id', 'order_id']);
        });
        DB::statement('ALTER TABLE stock_movements ADD CONSTRAINT stock_movements_branch_fk FOREIGN KEY (tenant_id, branch_id) REFERENCES branches (tenant_id, id)');
        DB::statement('ALTER TABLE stock_movements ADD CONSTRAINT stock_movements_item_fk FOREIGN KEY (tenant_id, inventory_item_id) REFERENCES inventory_items (tenant_id, id)');
        DB::statement('ALTER TABLE stock_movements ADD CONSTRAINT stock_movements_order_fk FOREIGN KEY (tenant_id, order_id) REFERENCES orders (tenant_id, id)');
        DB::statement(<<<'SQL'
            ALTER TABLE stock_movements ADD CONSTRAINT stock_movements_type_sign CHECK (
                quantity <> 0 AND (cost_total IS NULL OR cost_total >= 0) AND (
                    (type IN ('sale', 'wastage', 'transfer_out') AND quantity < 0)
                    OR (type IN ('void', 'refund', 'purchase', 'transfer_in') AND quantity > 0)
                    OR type IN ('adjustment', 'opname')
                )
            )
        SQL);
        TenantRls::enableAppendOnly('stock_movements');

        // Balances: readable (and lockable with FOR UPDATE, which applies the
        // update policy's USING clause) within the tenant; the new row must
        // pass the writer check, so any write outside the trigger fails.
        DB::statement('ALTER TABLE stock_balances ENABLE ROW LEVEL SECURITY');
        DB::statement('ALTER TABLE stock_balances FORCE ROW LEVEL SECURITY');
        $tenant = 'tenant_id = (SELECT app_current_tenant_id()) OR (SELECT app_rls_bypass())';
        $writer = "current_setting('app.stock_writer', true) = 'on'";
        DB::statement("CREATE POLICY tenant_read ON stock_balances FOR SELECT USING ({$tenant})");
        DB::statement("CREATE POLICY ledger_insert ON stock_balances FOR INSERT WITH CHECK (({$tenant}) AND {$writer})");
        DB::statement("CREATE POLICY ledger_update ON stock_balances FOR UPDATE USING ({$tenant}) WITH CHECK (({$tenant}) AND {$writer})");

        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION stock_movement_apply() RETURNS trigger LANGUAGE plpgsql AS $$
            DECLARE
                current_qty numeric;
                current_avg numeric;
                base numeric;
            BEGIN
                PERFORM set_config('app.stock_writer', 'on', true);

                INSERT INTO stock_balances (tenant_id, branch_id, inventory_item_id, quantity, avg_cost, updated_at)
                VALUES (NEW.tenant_id, NEW.branch_id, NEW.inventory_item_id, 0, 0, now())
                ON CONFLICT (tenant_id, branch_id, inventory_item_id) DO NOTHING;

                SELECT quantity, avg_cost INTO current_qty, current_avg
                FROM stock_balances
                WHERE tenant_id = NEW.tenant_id AND branch_id = NEW.branch_id AND inventory_item_id = NEW.inventory_item_id
                FOR UPDATE;

                IF NEW.quantity < 0 THEN
                    -- Outgoing: valued at the moving average.
                    NEW.cost_total := round(-NEW.quantity * current_avg);
                ELSIF NEW.cost_total IS NULL THEN
                    -- Incoming without a known cost: at the average; average unchanged.
                    NEW.cost_total := round(NEW.quantity * current_avg);
                ELSE
                    base := greatest(current_qty, 0);
                    current_avg := (base * current_avg + NEW.cost_total) / (base + NEW.quantity);
                END IF;

                NEW.balance_after := current_qty + NEW.quantity;

                UPDATE stock_balances
                SET quantity = NEW.balance_after, avg_cost = current_avg, updated_at = now()
                WHERE tenant_id = NEW.tenant_id AND branch_id = NEW.branch_id AND inventory_item_id = NEW.inventory_item_id;

                PERFORM set_config('app.stock_writer', 'off', true);

                RETURN NEW;
            END;
            $$;

            CREATE TRIGGER stock_movements_apply BEFORE INSERT ON stock_movements
            FOR EACH ROW EXECUTE FUNCTION stock_movement_apply();
        SQL);

        // A stock count: what the system said, what was counted.
        Schema::create('stock_opnames', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('branch_id');
            $table->foreignUuid('user_id')->constrained('users');
            $table->string('note', 500)->nullable();
            $table->timestampTz('created_at');

            $table->unique(['tenant_id', 'id']);
        });
        DB::statement('ALTER TABLE stock_opnames ADD CONSTRAINT stock_opnames_branch_fk FOREIGN KEY (tenant_id, branch_id) REFERENCES branches (tenant_id, id)');
        TenantRls::enableAppendOnly('stock_opnames');

        Schema::create('stock_opname_lines', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('stock_opname_id');
            $table->uuid('inventory_item_id');
            $table->decimal('system_quantity', 14, 3);
            $table->decimal('counted_quantity', 14, 3);
            $table->decimal('difference', 14, 3);
            $table->timestampTz('created_at');
        });
        DB::statement('ALTER TABLE stock_opname_lines ADD CONSTRAINT stock_opname_lines_opname_fk FOREIGN KEY (tenant_id, stock_opname_id) REFERENCES stock_opnames (tenant_id, id)');
        DB::statement('ALTER TABLE stock_opname_lines ADD CONSTRAINT stock_opname_lines_item_fk FOREIGN KEY (tenant_id, inventory_item_id) REFERENCES inventory_items (tenant_id, id)');
        DB::statement('ALTER TABLE stock_opname_lines ADD CONSTRAINT stock_opname_lines_counted CHECK (counted_quantity >= 0 AND difference = counted_quantity - system_quantity)');
        TenantRls::enableAppendOnly('stock_opname_lines');

        // Cost of goods for each sold line, from the movements it caused.
        Schema::table('order_items', fn (Blueprint $table) => $table->bigInteger('cost_amount')->nullable());
        Schema::table('refunds', fn (Blueprint $table) => $table->boolean('restocked')->default(false));
    }

    public function down(): void
    {
        Schema::table('refunds', fn (Blueprint $table) => $table->dropColumn('restocked'));
        Schema::table('order_items', fn (Blueprint $table) => $table->dropColumn('cost_amount'));
        Schema::dropIfExists('stock_opname_lines');
        Schema::dropIfExists('stock_opnames');
        DB::unprepared('DROP TRIGGER IF EXISTS stock_movements_apply ON stock_movements; DROP FUNCTION IF EXISTS stock_movement_apply();');
        Schema::dropIfExists('stock_movements');
        Schema::dropIfExists('stock_balances');
        Schema::dropIfExists('recipe_lines');
        Schema::dropIfExists('inventory_items');
    }
};
