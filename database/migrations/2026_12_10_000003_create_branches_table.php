<?php

use App\Modules\Tenancy\Support\TenantRls;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('branches', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('code', 16);
            $table->string('phone', 32)->nullable();
            $table->text('address')->nullable();
            $table->string('city', 120)->nullable();
            $table->string('timezone', 64)->nullable();
            $table->boolean('is_main')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestampsTz();
            $table->softDeletesTz();

            // Target for composite foreign keys: a child row can only point at
            // a branch of its own tenant.
            $table->unique(['tenant_id', 'id']);
        });

        // Soft-deleted branches must not block reuse of a code, and a tenant
        // has exactly one main branch.
        DB::statement('CREATE UNIQUE INDEX branches_tenant_code_unique ON branches (tenant_id, code) WHERE deleted_at IS NULL');
        DB::statement('CREATE UNIQUE INDEX branches_one_main_per_tenant ON branches (tenant_id) WHERE is_main AND deleted_at IS NULL');

        TenantRls::enable('branches');
    }

    public function down(): void
    {
        Schema::dropIfExists('branches');
    }
};
