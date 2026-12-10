<?php

use Illuminate\Support\Facades\DB;

/*
| Timestamps are stored and exchanged in UTC. The application writes naive
| "Y-m-d H:i:s" strings, so the PostgreSQL session time zone must be UTC too:
| otherwise a server whose default zone is e.g. Asia/Jakarta shifts every
| timestamptz value by its offset.
*/

test('the database session runs in UTC', function () {
    expect(DB::selectOne('SHOW timezone')->TimeZone)->toBe('UTC');
});

test('a stored timestamp is the same instant in the database and in the application', function () {
    $this->freezeSecond();

    $business = createBusiness('Kopi Senja');

    $stored = tenancy()->runAsSystem(fn () => DB::selectOne(
        'SELECT extract(epoch FROM created_at)::bigint AS epoch FROM tenants WHERE id = ?',
        [$business->tenant->id],
    ));

    $reloaded = tenancy()->runAsSystem(fn () => $business->tenant->fresh());

    expect((int) $stored->epoch)->toBe(now()->getTimestamp())
        ->and($reloaded->created_at->getTimestamp())->toBe(now()->getTimestamp())
        ->and($reloaded->created_at->utcOffset())->toBe(0);
});
