<?php

use App\Modules\Restaurant\Http\Controllers\GuestOrderController;
use App\Modules\Restaurant\Http\Controllers\KitchenController;
use App\Modules\Restaurant\Http\Controllers\QueueDisplayController;
use App\Modules\Restaurant\Http\Controllers\RestaurantController;
use App\Modules\Restaurant\Http\Middleware\ResolveGuestTable;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'tenant'])->group(function () {
    Route::prefix('restaurant')->name('restaurant.')->group(function () {
        Route::get('/', [RestaurantController::class, 'index'])->name('index');
        Route::put('settings', [RestaurantController::class, 'settings'])->name('settings');
        Route::post('tables', [RestaurantController::class, 'storeTable'])->name('tables.store');
        Route::patch('tables/{table}', [RestaurantController::class, 'updateTable'])->name('tables.update')->whereUuid('table');
        Route::delete('tables/{table}', [RestaurantController::class, 'destroyTable'])->name('tables.destroy')->whereUuid('table');
        Route::get('qr', [RestaurantController::class, 'qr'])->name('qr');
        Route::post('queue-display/rotate', [QueueDisplayController::class, 'rotate'])->name('queue-display.rotate');
        Route::post('tables/{table}/rotate-qr', [RestaurantController::class, 'rotateQr'])->name('tables.rotate')->whereUuid('table');
    });

    Route::get('kitchen', [KitchenController::class, 'index'])->name('kitchen.index');
    Route::post('kitchen/tickets/{ticket}/advance', [KitchenController::class, 'advance'])->name('kitchen.advance')->whereUuid('ticket');
});

// Public: ordering from a table's QR code. No account; the token decides
// the tenant, branch and table.
Route::prefix('t/{token}')->name('guest.')->middleware(['throttle:guest-view', ResolveGuestTable::class])->where(['token' => '[A-Za-z0-9]{40}'])->group(function () {
    Route::get('/', [GuestOrderController::class, 'menu'])->name('menu');
    Route::post('orders', [GuestOrderController::class, 'store'])->name('orders.store')->middleware('throttle:guest-order');
    Route::get('orders/{ref}', [GuestOrderController::class, 'show'])->name('order')->where('ref', '[A-Za-z0-9]{24}');
});

// Public: the queue screen facing customers, opened with the branch's secret link.
Route::get('queue/{token}', [QueueDisplayController::class, 'show'])
    ->name('queue-display.show')
    ->where('token', '[A-Za-z0-9]{40}')
    ->middleware('throttle:guest-view');
