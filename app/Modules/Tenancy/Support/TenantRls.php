<?php

namespace App\Modules\Tenancy\Support;

use Illuminate\Support\Facades\DB;

/**
 * Applies row level security to tenant-owned tables from migrations.
 *
 * Every table with a tenant_id must be passed through here; a test asserts
 * that no tenant table ships without a forced policy.
 */
final class TenantRls
{
    private const PREDICATE = '%s = (SELECT app_current_tenant_id()) OR (SELECT app_rls_bypass())';

    public static function enable(string $table, string $column = 'tenant_id'): void
    {
        if (! self::supported()) {
            return;
        }

        $predicate = sprintf(self::PREDICATE, $column);

        self::force($table);
        DB::statement("CREATE POLICY tenant_isolation ON {$table} USING ({$predicate}) WITH CHECK ({$predicate})");
    }

    /**
     * Rows can be read and inserted within the tenant, never updated or deleted.
     */
    public static function enableAppendOnly(string $table, string $column = 'tenant_id'): void
    {
        if (! self::supported()) {
            return;
        }

        $predicate = sprintf(self::PREDICATE, $column);

        self::force($table);
        DB::statement("CREATE POLICY tenant_read ON {$table} FOR SELECT USING ({$predicate})");
        DB::statement("CREATE POLICY tenant_append ON {$table} FOR INSERT WITH CHECK ({$predicate})");
    }

    /**
     * Rows can be read, inserted and updated within the tenant, never deleted.
     * For financial records whose state changes (orders, payments, shifts).
     */
    public static function enableNoDelete(string $table, string $column = 'tenant_id'): void
    {
        if (! self::supported()) {
            return;
        }

        $predicate = sprintf(self::PREDICATE, $column);
        self::force($table);
        DB::statement("CREATE POLICY tenant_read ON {$table} FOR SELECT USING ({$predicate})");
        DB::statement("CREATE POLICY tenant_insert ON {$table} FOR INSERT WITH CHECK ({$predicate})");
        DB::statement("CREATE POLICY tenant_update ON {$table} FOR UPDATE USING ({$predicate}) WITH CHECK ({$predicate})");
    }

    private static function force(string $table): void
    {
        DB::statement("ALTER TABLE {$table} ENABLE ROW LEVEL SECURITY");
        // FORCE makes the policies apply to the table owner too, which is the
        // role the application connects with.
        DB::statement("ALTER TABLE {$table} FORCE ROW LEVEL SECURITY");
    }

    private static function supported(): bool
    {
        return DB::getDriverName() === 'pgsql';
    }
}
