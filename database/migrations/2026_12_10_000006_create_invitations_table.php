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
        Schema::create('invitations', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('email');
            $table->uuid('role_id')->nullable();
            $table->boolean('all_branches')->default(false);
            $table->jsonb('branch_ids')->default('[]');
            // Only the SHA-256 of the token is stored; the raw token exists
            // solely in the invitation link.
            $table->char('token_hash', 64)->unique();
            $table->foreignUuid('invited_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignUuid('accepted_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestampTz('expires_at');
            $table->timestampTz('accepted_at')->nullable();
            $table->timestampTz('revoked_at')->nullable();
            $table->timestampsTz();
        });

        // Same-tenant role only. Deleting a role keeps settled invitations as
        // history and just clears their role reference (PostgreSQL 15+ syntax).
        DB::statement('ALTER TABLE invitations ADD CONSTRAINT invitations_tenant_role_foreign FOREIGN KEY (tenant_id, role_id) REFERENCES roles (tenant_id, id) ON DELETE SET NULL (role_id)');

        DB::statement('CREATE UNIQUE INDEX invitations_one_pending_per_email ON invitations (tenant_id, lower(email)) WHERE accepted_at IS NULL AND revoked_at IS NULL');

        TenantRls::enable('invitations');
    }

    public function down(): void
    {
        Schema::dropIfExists('invitations');
    }
};
