<?php

use App\Modules\Customers\Http\Controllers\CustomerController;
use App\Modules\Customers\Http\Controllers\PosCustomerController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'tenant'])->group(function () {
    // At the till (pos.use): exact phone or a few name matches; registration with consent.
    Route::get('pos/customers', [PosCustomerController::class, 'search'])->name('pos.customers.search')->middleware('throttle:60,1');
    Route::post('pos/customers', [PosCustomerController::class, 'store'])->name('pos.customers.store')->middleware('throttle:20,1');

    // Back office (customer.manage).
    Route::get('customers', [CustomerController::class, 'index'])->name('customers.index');
    Route::put('customers/program', [CustomerController::class, 'program'])->name('customers.program');
    Route::get('customers/{customer}', [CustomerController::class, 'show'])->name('customers.show')->whereUuid('customer');
    Route::patch('customers/{customer}', [CustomerController::class, 'update'])->name('customers.update')->whereUuid('customer');
    Route::post('customers/{customer}/points', [CustomerController::class, 'adjust'])->name('customers.points')->whereUuid('customer');
    Route::get('customers/{customer}/export', [CustomerController::class, 'export'])->name('customers.export')->whereUuid('customer')->middleware('throttle:10,1');
    Route::post('customers/{customer}/erase', [CustomerController::class, 'erase'])->name('customers.erase')->whereUuid('customer');
});
