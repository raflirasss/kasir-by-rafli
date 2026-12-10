<?php

use App\Modules\Tenancy\Support\TenantRls;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Purchasing and transfers, both feeding the stock ledger.
 *
 * - A purchase order is a promise; stock only moves when goods are received.
 *   Each receipt is an append-only record whose lines post `purchase`
 *   movements carrying their cost, which moves the average.
 * - A transfer leaves the sending branch at once (`transfer_out`, valued at
 *   that branch's average), is in transit, and arrives when the receiving
 *   branch confirms (`transfer_in` with the same value). Cancelling while in
 *   transit returns it to the sender the same way.
 *
 * Orders and transfers change status but are never deleted; lines keep the
 * item name and unit as they were.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('suppliers', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('contact_name', 120)->nullable();
            $table->string('phone', 32)->nullable();
            $table->string('email', 160)->nullable();
            $table->string('address', 500)->nullable();
            $table->string('note', 500)->nullable();
            $table->timestampsTz();
            $table->softDeletesTz();

            $table->unique(['tenant_id', 'id']);
        });
        DB::statement('CREATE UNIQUE INDEX suppliers_name_unique ON suppliers (tenant_id, lower(name)) WHERE deleted_at IS NULL');
        TenantRls::enable('suppliers');

        // Running numbers for documents, per business, kind and month.
        Schema::create('document_sequences', function (Blueprint $table) {
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('kind', 8);
            $table->string('period', 4);
            $table->unsignedInteger('last_value');

            $table->primary(['tenant_id', 'kind', 'period']);
        });
        TenantRls::enable('document_sequences');

        Schema::create('purchase_orders', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('number', 24);
            $table->uuid('branch_id');
            $table->uuid('supplier_id');
            $table->string('status', 16);
            $table->bigInteger('total');
            $table->string('note', 500)->nullable();
            $table->foreignUuid('created_by')->constrained('users');
            $table->timestampTz('ordered_at');
            $table->timestampTz('completed_at')->nullable();
            $table->timestampTz('cancelled_at')->nullable();
            $table->string('cancel_reason', 255)->nullable();
            $table->timestampsTz();

            $table->unique(['tenant_id', 'id']);
            $table->unique(['tenant_id', 'number']);
            $table->index(['tenant_id', 'branch_id', 'ordered_at']);
        });
        DB::statement('ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_branch_fk FOREIGN KEY (tenant_id, branch_id) REFERENCES branches (tenant_id, id)');
        DB::statement('ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_supplier_fk FOREIGN KEY (tenant_id, supplier_id) REFERENCES suppliers (tenant_id, id)');
        DB::statement("ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_status_valid CHECK (status IN ('ordered', 'partial', 'received', 'closed', 'cancelled'))");
        DB::statement('ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_total CHECK (total >= 0)');
        DB::statement("ALTER TABLE purchase_orders ADD CONSTRAINT purchase_orders_cancelled CHECK ((status = 'cancelled') = (cancelled_at IS NOT NULL))");
        TenantRls::enableNoDelete('purchase_orders');

        Schema::create('purchase_order_lines', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('purchase_order_id');
            $table->uuid('inventory_item_id');
            $table->string('item_name', 120);
            $table->string('unit', 8);
            $table->decimal('quantity', 14, 3);
            // Price of the whole line in rupiah; per-unit prices of grams are fractions.
            $table->bigInteger('total_cost');
            $table->decimal('received_quantity', 14, 3)->default(0);
            $table->bigInteger('received_cost')->default(0);
            $table->timestampsTz();

            $table->unique(['tenant_id', 'id']);
            $table->unique(['tenant_id', 'purchase_order_id', 'inventory_item_id']);
        });
        DB::statement('ALTER TABLE purchase_order_lines ADD CONSTRAINT purchase_order_lines_order_fk FOREIGN KEY (tenant_id, purchase_order_id) REFERENCES purchase_orders (tenant_id, id)');
        DB::statement('ALTER TABLE purchase_order_lines ADD CONSTRAINT purchase_order_lines_item_fk FOREIGN KEY (tenant_id, inventory_item_id) REFERENCES inventory_items (tenant_id, id)');
        DB::statement(<<<'SQL'
            ALTER TABLE purchase_order_lines ADD CONSTRAINT purchase_order_lines_amounts CHECK (
                quantity > 0 AND total_cost >= 0
                AND received_quantity >= 0 AND received_quantity <= quantity
                AND received_cost >= 0 AND received_cost <= total_cost
            )
        SQL);
        TenantRls::enableNoDelete('purchase_order_lines');

        Schema::create('goods_receipts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('purchase_order_id');
            $table->uuid('branch_id');
            $table->foreignUuid('user_id')->constrained('users');
            $table->string('note', 500)->nullable();
            $table->timestampTz('created_at');

            $table->unique(['tenant_id', 'id']);
        });
        DB::statement('ALTER TABLE goods_receipts ADD CONSTRAINT goods_receipts_order_fk FOREIGN KEY (tenant_id, purchase_order_id) REFERENCES purchase_orders (tenant_id, id)');
        DB::statement('ALTER TABLE goods_receipts ADD CONSTRAINT goods_receipts_branch_fk FOREIGN KEY (tenant_id, branch_id) REFERENCES branches (tenant_id, id)');
        TenantRls::enableAppendOnly('goods_receipts');

        Schema::create('goods_receipt_lines', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('goods_receipt_id');
            $table->uuid('purchase_order_line_id');
            $table->uuid('inventory_item_id');
            $table->decimal('quantity', 14, 3);
            $table->bigInteger('cost_total');
            $table->timestampTz('created_at');
        });
        DB::statement('ALTER TABLE goods_receipt_lines ADD CONSTRAINT goods_receipt_lines_receipt_fk FOREIGN KEY (tenant_id, goods_receipt_id) REFERENCES goods_receipts (tenant_id, id)');
        DB::statement('ALTER TABLE goods_receipt_lines ADD CONSTRAINT goods_receipt_lines_order_line_fk FOREIGN KEY (tenant_id, purchase_order_line_id) REFERENCES purchase_order_lines (tenant_id, id)');
        DB::statement('ALTER TABLE goods_receipt_lines ADD CONSTRAINT goods_receipt_lines_item_fk FOREIGN KEY (tenant_id, inventory_item_id) REFERENCES inventory_items (tenant_id, id)');
        DB::statement('ALTER TABLE goods_receipt_lines ADD CONSTRAINT goods_receipt_lines_amounts CHECK (quantity > 0 AND cost_total >= 0)');
        TenantRls::enableAppendOnly('goods_receipt_lines');

        Schema::create('stock_transfers', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('number', 24);
            $table->uuid('from_branch_id');
            $table->uuid('to_branch_id');
            $table->string('status', 16);
            $table->string('note', 500)->nullable();
            $table->foreignUuid('sent_by')->constrained('users');
            $table->timestampTz('sent_at');
            $table->foreignUuid('received_by')->nullable()->constrained('users');
            $table->timestampTz('received_at')->nullable();
            $table->foreignUuid('cancelled_by')->nullable()->constrained('users');
            $table->timestampTz('cancelled_at')->nullable();
            $table->string('cancel_reason', 255)->nullable();
            $table->timestampsTz();

            $table->unique(['tenant_id', 'id']);
            $table->unique(['tenant_id', 'number']);
            $table->index(['tenant_id', 'from_branch_id', 'sent_at']);
            $table->index(['tenant_id', 'to_branch_id', 'sent_at']);
        });
        DB::statement('ALTER TABLE stock_transfers ADD CONSTRAINT stock_transfers_from_fk FOREIGN KEY (tenant_id, from_branch_id) REFERENCES branches (tenant_id, id)');
        DB::statement('ALTER TABLE stock_transfers ADD CONSTRAINT stock_transfers_to_fk FOREIGN KEY (tenant_id, to_branch_id) REFERENCES branches (tenant_id, id)');
        DB::statement('ALTER TABLE stock_transfers ADD CONSTRAINT stock_transfers_branches CHECK (from_branch_id <> to_branch_id)');
        DB::statement(<<<'SQL'
            ALTER TABLE stock_transfers ADD CONSTRAINT stock_transfers_status_valid CHECK (
                (status = 'in_transit' AND received_at IS NULL AND cancelled_at IS NULL)
                OR (status = 'received' AND received_at IS NOT NULL AND cancelled_at IS NULL)
                OR (status = 'cancelled' AND cancelled_at IS NOT NULL AND received_at IS NULL)
            )
        SQL);
        TenantRls::enableNoDelete('stock_transfers');

        Schema::create('stock_transfer_lines', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->uuid('stock_transfer_id');
            $table->uuid('inventory_item_id');
            $table->string('item_name', 120);
            $table->string('unit', 8);
            $table->decimal('quantity', 14, 3);
            // Value as it left the sender, carried to the receiver.
            $table->bigInteger('cost_total');
            $table->timestampTz('created_at');

            $table->unique(['tenant_id', 'stock_transfer_id', 'inventory_item_id']);
        });
        DB::statement('ALTER TABLE stock_transfer_lines ADD CONSTRAINT stock_transfer_lines_transfer_fk FOREIGN KEY (tenant_id, stock_transfer_id) REFERENCES stock_transfers (tenant_id, id)');
        DB::statement('ALTER TABLE stock_transfer_lines ADD CONSTRAINT stock_transfer_lines_item_fk FOREIGN KEY (tenant_id, inventory_item_id) REFERENCES inventory_items (tenant_id, id)');
        DB::statement('ALTER TABLE stock_transfer_lines ADD CONSTRAINT stock_transfer_lines_amounts CHECK (quantity > 0 AND cost_total >= 0)');
        TenantRls::enableAppendOnly('stock_transfer_lines');
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_transfer_lines');
        Schema::dropIfExists('stock_transfers');
        Schema::dropIfExists('goods_receipt_lines');
        Schema::dropIfExists('goods_receipts');
        Schema::dropIfExists('purchase_order_lines');
        Schema::dropIfExists('purchase_orders');
        Schema::dropIfExists('document_sequences');
        Schema::dropIfExists('suppliers');
    }
};
