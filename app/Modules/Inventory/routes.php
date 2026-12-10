<?php

use App\Modules\Inventory\Http\Controllers\InventoryController;
use App\Modules\Inventory\Http\Controllers\RecipeController;
use App\Modules\Inventory\Http\Controllers\StockMovementController;
use App\Modules\Inventory\Http\Controllers\StockOpnameController;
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
});
