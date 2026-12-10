<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Helper functions read by every tenant row-level-security policy.
     *
     * The application sets `app.tenant_id` and `app.rls_bypass` on its
     * connection (see App\Modules\Tenancy\Support\RlsSession).
     */
    public function up(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION app_current_tenant_id() RETURNS uuid
            LANGUAGE sql STABLE
            AS $$ SELECT nullif(current_setting('app.tenant_id', true), '')::uuid $$;

            CREATE OR REPLACE FUNCTION app_rls_bypass() RETURNS boolean
            LANGUAGE sql STABLE
            AS $$ SELECT coalesce(current_setting('app.rls_bypass', true), 'off') = 'on' $$;
        SQL);
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::unprepared('DROP FUNCTION IF EXISTS app_rls_bypass(); DROP FUNCTION IF EXISTS app_current_tenant_id();');
    }
};
