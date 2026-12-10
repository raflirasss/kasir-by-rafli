<?php

use App\Modules\Tenancy\Support\TenantRls;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tenants', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('business_type', 32);
            $table->string('status', 16)->default('active');
            $table->string('timezone', 64)->default('Asia/Jakarta');
            $table->char('currency', 3)->default('IDR');
            $table->string('locale', 8)->default('id');
            $table->char('country', 2)->default('ID');
            $table->string('phone', 32)->nullable();
            $table->string('email')->nullable();
            $table->text('address')->nullable();
            $table->string('city', 120)->nullable();
            $table->timestampsTz();
            $table->softDeletesTz();

            $table->index('status');
        });

        Schema::create('tenant_settings', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('key', 120);
            $table->jsonb('value')->nullable();
            $table->timestampsTz();

            $table->unique(['tenant_id', 'key']);
        });

        Schema::table('users', function (Blueprint $table) {
            // A preference only: it is re-validated against memberships on every request.
            $table->foreignUuid('current_tenant_id')->nullable()->constrained('tenants')->nullOnDelete();
        });

        TenantRls::enable('tenants', column: 'id');
        TenantRls::enable('tenant_settings');
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('current_tenant_id');
        });

        Schema::dropIfExists('tenant_settings');
        Schema::dropIfExists('tenants');
    }
};
