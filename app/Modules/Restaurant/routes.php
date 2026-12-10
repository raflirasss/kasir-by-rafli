<?php

use App\Modules\Restaurant\Http\Controllers\KitchenController;
use App\Modules\Restaurant\Http\Controllers\RestaurantController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'tenant'])->group(function () {
    Route::prefix('restaurant')->name('restaurant.')->group(function () {
        Route::get('/', [RestaurantController::class, 'index'])->name('index');
        Route::put('settings', [RestaurantController::class, 'settings'])->name('settings');
        Route::post('tables', [RestaurantController::class, 'storeTable'])->name('tables.store');
        Route::patch('tables/{table}', [RestaurantController::class, 'updateTable'])->name('tables.update')->whereUuid('table');
        Route::delete('tables/{table}', [RestaurantController::class, 'destroyTable'])->name('tables.destroy')->whereUuid('table');
    });

    Route::get('kitchen', [KitchenController::class, 'index'])->name('kitchen.index');
    Route::post('kitchen/tickets/{ticket}/advance', [KitchenController::class, 'advance'])->name('kitchen.advance')->whereUuid('ticket');
});
