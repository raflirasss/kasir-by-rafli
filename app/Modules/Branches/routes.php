<?php

use App\Modules\Branches\Http\Controllers\BranchController;
use App\Modules\Branches\Http\Controllers\SwitchBranchController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'tenant'])->group(function () {
    Route::post('branches/switch', SwitchBranchController::class)->name('branches.select');

    Route::get('branches', [BranchController::class, 'index'])->name('branches.index');
    Route::post('branches', [BranchController::class, 'store'])->name('branches.store');
    Route::patch('branches/{branch}', [BranchController::class, 'update'])->name('branches.update')->whereUuid('branch');
    Route::delete('branches/{branch}', [BranchController::class, 'destroy'])->name('branches.destroy')->whereUuid('branch');
});
