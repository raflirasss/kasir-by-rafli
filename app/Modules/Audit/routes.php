<?php

use App\Modules\Audit\Http\Controllers\ActivityController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'tenant'])->group(function () {
    Route::get('activity', ActivityController::class)->name('activity.index');
});
