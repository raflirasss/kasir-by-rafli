<?php

use App\Modules\Audit\Models\AuditLog;

test('the activity page lists only the current tenant\'s events', function () {
    $ours = createBusiness('Kopi Senja');
    $theirs = createBusiness('Toko Sebelah');

    actingInBusiness($theirs->owner, $theirs)->post(route('branches.store'), ['name' => 'Rahasia', 'code' => 'RHS']);

    actingInBusiness($ours->owner, $ours)
        ->get(route('activity.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('activity/index')
            ->has('logs.data', 2)
            ->where('logs.data.0.label', 'Bisnis didaftarkan')
            ->where('logs.data.1.label', 'Cabang ditambahkan')
            ->where('logs.data.1.detail', 'Pusat'));
});

test('audit rows cannot be changed through the model', function () {
    $business = createBusiness();

    $log = tenancy()->runAs($business->tenant, fn () => AuditLog::query()->firstOrFail());
    $log->event = 'tampered';

    expect(fn () => $log->save())->toThrow(LogicException::class)
        ->and(fn () => $log->delete())->toThrow(LogicException::class);
});
