<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * On Supabase, the Data API (PostgREST) connects as `anon`, `authenticated`
 * or `service_role`. This application never uses it: Laravel is the only
 * way in. These roles get no privileges on the application's tables, now or
 * for tables created later by the application's role, so the project's
 * public API key cannot read or change data even if the Data API is left
 * on. `tenancy:doctor` checks it.
 *
 * Elsewhere (local PostgreSQL) the roles do not exist and nothing happens.
 */
return new class extends Migration
{
    private const API_ROLES = ['anon', 'authenticated', 'service_role'];

    public function up(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        $roles = array_values(array_filter(
            self::API_ROLES,
            fn (string $role): bool => (bool) DB::scalar('SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = ?)', [$role]),
        ));

        if ($roles === []) {
            return;
        }

        $list = implode(', ', $roles);
        DB::statement("REVOKE ALL ON ALL TABLES IN SCHEMA public FROM {$list}");
        DB::statement("REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM {$list}");
        DB::statement("REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM {$list}");
        DB::statement("ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM {$list}");
        DB::statement("ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM {$list}");
        DB::statement("ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM {$list}");
    }

    public function down(): void
    {
        // Deliberately nothing: the Data API stays closed.
    }
};
