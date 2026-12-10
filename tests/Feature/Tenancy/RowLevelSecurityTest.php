<?php

use App\Modules\Audit\Models\AuditLog;
use App\Modules\Branches\Models\Branch;
use App\Modules\Tenancy\Exceptions\TenantContextException;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

/*
| These tests talk to PostgreSQL the way the application does and prove that
| the database itself enforces isolation, even when the Eloquent tenant scope
| is removed or raw queries are used.
*/

beforeEach(function () {
    $this->ours = createBusiness('Kopi Senja');
    $this->theirs = createBusiness('Toko Sebelah');
});

test('the application database role cannot bypass row level security', function () {
    $role = DB::selectOne('SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user');

    expect($role->rolsuper)->toBeFalse()
        ->and($role->rolbypassrls)->toBeFalse();
});

test('every table with a tenant_id has forced row level security', function () {
    $unprotected = DB::select(<<<'SQL'
        SELECT c.relname
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
        JOIN information_schema.columns col
          ON col.table_schema = 'public' AND col.table_name = c.relname AND col.column_name = 'tenant_id'
        WHERE c.relkind = 'r' AND NOT (c.relrowsecurity AND c.relforcerowsecurity)
    SQL);

    expect($unprotected)->toBeEmpty();

    $tenants = DB::selectOne("SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = 'tenants'");

    expect($tenants->relrowsecurity)->toBeTrue()
        ->and($tenants->relforcerowsecurity)->toBeTrue();
});

test('the database hides other tenants even without the eloquent scope', function () {
    tenancy()->runAs($this->ours->tenant, function () {
        expect(Branch::withoutGlobalScopes()->pluck('tenant_id')->unique()->all())
            ->toBe([$this->ours->tenant->id])
            ->and(DB::table('branches')->count())->toBe(1)
            ->and(DB::table('tenants')->pluck('id')->all())->toBe([$this->ours->tenant->id])
            ->and(DB::table('roles')->where('tenant_id', $this->theirs->tenant->id)->count())->toBe(0)
            ->and(DB::table('tenant_users')->count())->toBe(1);
    });
});

test('without a tenant and without bypass nothing is visible', function () {
    tenancy()->enterRequest();

    expect(DB::table('branches')->count())->toBe(0)
        ->and(DB::table('tenants')->count())->toBe(0)
        ->and(DB::table('roles')->count())->toBe(0)
        ->and(Branch::query()->count())->toBe(0);

    tenancy()->clear();

    expect(DB::table('branches')->count())->toBe(2);
});

test('the database rejects writing a row for another tenant', function () {
    tenancy()->runAs($this->ours->tenant, function () {
        expect(fn () => DB::table('branches')->insert([
            'id' => (string) Str::uuid7(),
            'tenant_id' => $this->theirs->tenant->id,
            'name' => 'Selundupan',
            'code' => 'SLD',
            'created_at' => now(),
            'updated_at' => now(),
        ]))->toThrow(QueryException::class, 'row-level security');
    });
});

test('the database rejects updates that reach into another tenant', function () {
    $foreign = $this->theirs->mainBranch();

    tenancy()->runAs($this->ours->tenant, function () use ($foreign) {
        $affected = DB::table('branches')->where('id', $foreign->id)->update(['name' => 'Diambil alih']);

        expect($affected)->toBe(0);
    });

    expect($foreign->fresh()->name)->toBe('Pusat');
});

test('a member cannot be given a role of another tenant', function () {
    $ourMembership = $this->ours->membershipOf($this->ours->owner);
    $theirRole = $this->theirs->role('admin');

    // Even in system mode the composite foreign key refuses the mix.
    expect(fn () => DB::table('tenant_user_roles')->insert([
        'tenant_id' => $this->ours->tenant->id,
        'tenant_user_id' => $ourMembership->id,
        'role_id' => $theirRole->id,
    ]))->toThrow(QueryException::class);
});

test('a model cannot be created for a tenant other than the current one', function () {
    tenancy()->runAs($this->ours->tenant, function () {
        $branch = new Branch(['name' => 'Salah Alamat', 'code' => 'SLH']);
        $branch->tenant_id = $this->theirs->tenant->id;

        expect(fn () => $branch->save())->toThrow(TenantContextException::class);
    });
});

test('a model cannot be created without any tenant', function () {
    tenancy()->enterRequest();

    expect(fn () => Branch::query()->create(['name' => 'Tanpa Tuan', 'code' => 'TTN']))
        ->toThrow(TenantContextException::class);

    tenancy()->clear();
});

test('a record cannot be moved to another tenant', function () {
    $branch = $this->ours->mainBranch();
    $branch->tenant_id = $this->theirs->tenant->id;

    expect(fn () => $branch->save())->toThrow(TenantContextException::class);
});

test('audit logs are append-only at the database level', function () {
    $log = tenancy()->runAs($this->ours->tenant, fn () => AuditLog::query()->firstOrFail());

    // System mode is the most privileged the application can get.
    $updated = DB::table('audit_logs')->where('id', $log->id)->update(['event' => 'tampered']);
    $deleted = DB::table('audit_logs')->where('id', $log->id)->delete();

    expect($updated)->toBe(0)
        ->and($deleted)->toBe(0)
        ->and(DB::table('audit_logs')->where('id', $log->id)->value('event'))->toBe($log->event);
});

test('the context is restored after a system or tenant block, even on failure', function () {
    tenancy()->set($this->ours->tenant);

    try {
        tenancy()->runAsSystem(function () {
            expect(tenancy()->isSystem())->toBeTrue()
                ->and(DB::table('tenants')->count())->toBe(2);

            throw new RuntimeException('boom');
        });
    } catch (RuntimeException) {
        // expected
    }

    expect(tenancy()->isSystem())->toBeFalse()
        ->and(tenancy()->tenantId())->toBe($this->ours->tenant->id)
        ->and(DB::table('tenants')->count())->toBe(1);

    tenancy()->runAs($this->theirs->tenant, fn () => expect(DB::table('tenants')->value('id'))->toBe($this->theirs->tenant->id));

    expect(DB::table('tenants')->value('id'))->toBe($this->ours->tenant->id);

    tenancy()->clear();
});
