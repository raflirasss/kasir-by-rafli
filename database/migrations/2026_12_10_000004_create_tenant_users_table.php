<?php

use App\Modules\Tenancy\Support\TenantRls;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tenant_users', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('user_id')->constrained()->cascadeOnDelete();
            $table->boolean('is_owner')->default(false);
            $table->boolean('all_branches')->default(false);
            $table->string('status', 16)->default('active');
            $table->timestampTz('joined_at');
            $table->timestampsTz();

            $table->unique(['tenant_id', 'user_id']);
            $table->unique(['tenant_id', 'id']);
            $table->index('user_id');
        });

        Schema::create('branch_tenant_user', function (Blueprint $table) {
            $table->uuid('tenant_id');
            $table->uuid('tenant_user_id');
            $table->uuid('branch_id');

            $table->primary(['tenant_user_id', 'branch_id']);
            $table->index('branch_id');

            $table->foreign(['tenant_id', 'tenant_user_id'])
                ->references(['tenant_id', 'id'])->on('tenant_users')->cascadeOnDelete();
            $table->foreign(['tenant_id', 'branch_id'])
                ->references(['tenant_id', 'id'])->on('branches')->cascadeOnDelete();
        });

        TenantRls::enable('tenant_users');
        TenantRls::enable('branch_tenant_user');
    }

    public function down(): void
    {
        Schema::dropIfExists('branch_tenant_user');
        Schema::dropIfExists('tenant_users');
    }
};
