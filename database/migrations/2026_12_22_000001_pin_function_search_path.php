<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Pins the search_path of the database functions (Supabase security
 * advisor 0011). Without it a role that can create objects earlier in the
 * search path could shadow what the functions call: the RLS helpers decide
 * tenant isolation, the stock trigger writes balances.
 *
 * The RLS helpers only call built-ins, so they get an empty path. The
 * trigger reads stock_balances in public; pg_temp comes last so a
 * temporary table cannot shadow it.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::unprepared(<<<'SQL'
            ALTER FUNCTION app_current_tenant_id() SET search_path = '';
            ALTER FUNCTION app_rls_bypass() SET search_path = '';
            ALTER FUNCTION stock_movement_apply() SET search_path = public, pg_temp;
        SQL);
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::unprepared(<<<'SQL'
            ALTER FUNCTION app_current_tenant_id() RESET search_path;
            ALTER FUNCTION app_rls_bypass() RESET search_path;
            ALTER FUNCTION stock_movement_apply() RESET search_path;
        SQL);
    }
};
