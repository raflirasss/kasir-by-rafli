<?php

use Illuminate\Contracts\Process\ProcessResult;
use Illuminate\Support\Facades\Process;

/*
| Regression: with CACHE_STORE=database another provider (Fortify's rate
| limiter) opens the database connection while the application boots, before
| the tenancy provider could hook into it. The session variables were then
| never written, so row level security hid every row outside the test suite
| (which uses the array cache store). These tests boot a real, separate
| process with the production-like cache store.
*/

function runArtisan(array $arguments, array $env = []): ProcessResult
{
    return Process::path(base_path())
        ->env(['CACHE_STORE' => 'database', ...$env])
        ->timeout(60)
        ->run([PHP_BINARY, 'artisan', ...$arguments, '--no-ansi']);
}

test('tenant isolation is in force when the cache store opens the connection during boot', function () {
    $result = runArtisan(['tenancy:doctor']);

    expect($result->output())
        ->toContain('System context enables the bypass in the database session')
        ->not->toContain('FAIL')
        ->and($result->exitCode())->toBe(0);
});

test('the doctor rejects a default connection that is not PostgreSQL', function () {
    $result = runArtisan(['tenancy:doctor'], ['DB_CONNECTION' => 'sqlite', 'DB_DATABASE' => ':memory:']);

    expect($result->exitCode())->toBe(1)
        ->and($result->output())->toContain('not PostgreSQL');
});
