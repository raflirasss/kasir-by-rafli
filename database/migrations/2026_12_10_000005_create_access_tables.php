<?php

use App\Modules\Tenancy\Support\TenantRls;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Global catalog, mirrored from App\Modules\Access\Support\PermissionCatalog.
        Schema::create('permissions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('key', 80)->unique();
            $table->string('group', 40);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestampsTz();
        });

        Schema::create('roles', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name', 80);
            $table->string('slug', 80);
            $table->string('description')->nullable();
            $table->boolean('is_system')->default(false);
            $table->boolean('grants_all')->default(false);
            $table->timestampsTz();

            $table->unique(['tenant_id', 'slug']);
            $table->unique(['tenant_id', 'id']);
        });

        Schema::create('role_permissions', function (Blueprint $table) {
            $table->uuid('tenant_id');
            $table->uuid('role_id');
            $table->foreignUuid('permission_id')->constrained()->cascadeOnDelete();

            $table->primary(['role_id', 'permission_id']);

            $table->foreign(['tenant_id', 'role_id'])
                ->references(['tenant_id', 'id'])->on('roles')->cascadeOnDelete();
        });

        Schema::create('tenant_user_roles', function (Blueprint $table) {
            $table->uuid('tenant_id');
            $table->uuid('tenant_user_id');
            $table->uuid('role_id');

            $table->primary(['tenant_user_id', 'role_id']);
            $table->index('role_id');

            $table->foreign(['tenant_id', 'tenant_user_id'])
                ->references(['tenant_id', 'id'])->on('tenant_users')->cascadeOnDelete();
            // Restrict: a role that is still assigned cannot be deleted.
            $table->foreign(['tenant_id', 'role_id'])
                ->references(['tenant_id', 'id'])->on('roles')->restrictOnDelete();
        });

        TenantRls::enable('roles');
        TenantRls::enable('role_permissions');
        TenantRls::enable('tenant_user_roles');
    }

    public function down(): void
    {
        Schema::dropIfExists('tenant_user_roles');
        Schema::dropIfExists('role_permissions');
        Schema::dropIfExists('roles');
        Schema::dropIfExists('permissions');
    }
};
