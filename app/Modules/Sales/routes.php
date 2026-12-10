<?php

use App\Modules\Sales\Http\Controllers\HeldCartController;
use App\Modules\Sales\Http\Controllers\OfflineSyncController;
use App\Modules\Sales\Http\Controllers\OpenOrderController;
use App\Modules\Sales\Http\Controllers\OrderController;
use App\Modules\Sales\Http\Controllers\PosController;
use App\Modules\Sales\Http\Controllers\ShiftController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'tenant'])->group(function () {
    Route::get('pos', [PosController::class, 'show'])->name('pos');
    Route::post('pos/checkout', [PosController::class, 'checkout'])->name('pos.checkout')->middleware('throttle:60,1');
    Route::post('pos/sync', [OfflineSyncController::class, 'sync'])->name('pos.sync')->middleware('throttle:30,1');
    Route::get('pos/offline-conflicts', [OfflineSyncController::class, 'index'])->name('offline-conflicts.index');
    Route::post('pos/offline-conflicts/{conflict}/accept', [OfflineSyncController::class, 'accept'])->name('offline-conflicts.accept')->whereUuid('conflict');
    Route::post('pos/offline-conflicts/{conflict}/reject', [OfflineSyncController::class, 'reject'])->name('offline-conflicts.reject')->whereUuid('conflict');
    Route::post('pos/held', [HeldCartController::class, 'store'])->name('pos.held.store');
    Route::post('pos/held/{heldCart}/resume', [HeldCartController::class, 'resume'])->name('pos.held.resume')->whereUuid('heldCart');
    Route::delete('pos/held/{heldCart}', [HeldCartController::class, 'destroy'])->name('pos.held.destroy')->whereUuid('heldCart');

    Route::get('shifts', [ShiftController::class, 'index'])->name('shifts.index');
    Route::post('shifts', [ShiftController::class, 'store'])->name('shifts.store');
    Route::get('shifts/{session}', [ShiftController::class, 'show'])->name('shifts.show')->whereUuid('session');
    Route::post('shifts/{session}/movements', [ShiftController::class, 'movement'])->name('shifts.movements.store')->whereUuid('session');
    Route::post('shifts/{session}/close', [ShiftController::class, 'close'])->name('shifts.close')->whereUuid('session');

    Route::get('orders', [OrderController::class, 'index'])->name('orders.index');
    Route::get('orders/{order}', [OrderController::class, 'show'])->name('orders.show')->whereUuid('order');
    Route::get('orders/{order}/receipt', [OrderController::class, 'receipt'])->name('orders.receipt')->whereUuid('order');
    Route::post('orders/{order}/void', [OrderController::class, 'void'])->name('orders.void')->whereUuid('order');
    Route::post('orders/{order}/refund', [OrderController::class, 'refund'])->name('orders.refund')->whereUuid('order');
});

Route::middleware(['auth', 'verified', 'tenant'])->group(function () {
    Route::get('open-orders', [OpenOrderController::class, 'index'])->name('open-orders.index');
    Route::post('pos/bills', [OpenOrderController::class, 'store'])->name('pos.bills.store')->middleware('throttle:60,1');
    Route::post('open-orders/{order}/settle', [OpenOrderController::class, 'settle'])->name('open-orders.settle')->whereUuid('order');
    Route::post('open-orders/{order}/confirm', [OpenOrderController::class, 'confirm'])->name('open-orders.confirm')->whereUuid('order');
    Route::post('open-orders/{order}/cancel', [OpenOrderController::class, 'cancel'])->name('open-orders.cancel')->whereUuid('order');
});
