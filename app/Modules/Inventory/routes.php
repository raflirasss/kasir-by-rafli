<?php

use App\Modules\Inventory\Http\Controllers\InventoryController;
use App\Modules\Inventory\Http\Controllers\PurchaseOrderController;
use App\Modules\Inventory\Http\Controllers\RecipeController;
use App\Modules\Inventory\Http\Controllers\StockMovementController;
use App\Modules\Inventory\Http\Controllers\StockOpnameController;
use App\Modules\Inventory\Http\Controllers\StockTransferController;
use App\Modules\Inventory\Http\Controllers\SupplierController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'tenant'])->prefix('inventory')->name('inventory.')->group(function () {
    Route::get('/', [InventoryController::class, 'index'])->name('index');
    Route::post('items', [InventoryController::class, 'store'])->name('items.store');
    Route::patch('items/{item}', [InventoryController::class, 'update'])->name('items.update')->whereUuid('item');
    Route::delete('items/{item}', [InventoryController::class, 'destroy'])->name('items.destroy')->whereUuid('item');
    Route::post('items/{item}/adjust', [InventoryController::class, 'adjust'])->name('items.adjust')->whereUuid('item');
    Route::get('movements', [StockMovementController::class, 'index'])->name('movements');
    Route::get('opname', [StockOpnameController::class, 'create'])->name('opname.create');
    Route::post('opname', [StockOpnameController::class, 'store'])->name('opname.store');
    Route::get('recipes', [RecipeController::class, 'index'])->name('recipes');
    Route::put('recipes/{variant}', [RecipeController::class, 'update'])->name('recipes.update')->whereUuid('variant');

    Route::get('suppliers', [SupplierController::class, 'index'])->name('suppliers.index');
    Route::post('suppliers', [SupplierController::class, 'store'])->name('suppliers.store');
    Route::patch('suppliers/{supplier}', [SupplierController::class, 'update'])->name('suppliers.update')->whereUuid('supplier');
    Route::delete('suppliers/{supplier}', [SupplierController::class, 'destroy'])->name('suppliers.destroy')->whereUuid('supplier');

    Route::get('purchases', [PurchaseOrderController::class, 'index'])->name('purchases.index');
    Route::get('purchases/create', [PurchaseOrderController::class, 'create'])->name('purchases.create');
    Route::post('purchases', [PurchaseOrderController::class, 'store'])->name('purchases.store');
    Route::get('purchases/{order}', [PurchaseOrderController::class, 'show'])->name('purchases.show')->whereUuid('order');
    Route::post('purchases/{order}/receive', [PurchaseOrderController::class, 'receive'])->name('purchases.receive')->whereUuid('order');
    Route::post('purchases/{order}/end', [PurchaseOrderController::class, 'end'])->name('purchases.end')->whereUuid('order');

    Route::get('transfers', [StockTransferController::class, 'index'])->name('transfers.index');
    Route::get('transfers/create', [StockTransferController::class, 'create'])->name('transfers.create');
    Route::post('transfers', [StockTransferController::class, 'store'])->name('transfers.store');
    Route::get('transfers/{transfer}', [StockTransferController::class, 'show'])->name('transfers.show')->whereUuid('transfer');
    Route::post('transfers/{transfer}/receive', [StockTransferController::class, 'receive'])->name('transfers.receive')->whereUuid('transfer');
    Route::post('transfers/{transfer}/cancel', [StockTransferController::class, 'cancel'])->name('transfers.cancel')->whereUuid('transfer');
});
