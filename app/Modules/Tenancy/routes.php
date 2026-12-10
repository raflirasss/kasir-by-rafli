<?php

use App\Modules\Tenancy\Http\Controllers\BusinessSettingsController;
use App\Modules\Tenancy\Http\Controllers\SwitchTenantController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::post('tenants/switch', SwitchTenantController::class)->name('tenants.select');
});

Route::middleware(['auth', 'verified', 'tenant'])->group(function () {
    Route::get('settings/business', [BusinessSettingsController::class, 'edit'])->name('business.edit');
    Route::patch('settings/business', [BusinessSettingsController::class, 'update'])->name('business.update');
});
