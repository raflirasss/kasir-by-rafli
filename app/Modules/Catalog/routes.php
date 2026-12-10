<?php

use App\Modules\Catalog\Http\Controllers\CatalogSettingsController;
use App\Modules\Catalog\Http\Controllers\ProductController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'tenant'])->prefix('catalog')->name('catalog.')->group(function () {
    Route::get('products', [ProductController::class, 'index'])->name('products.index');
    Route::get('products/create', [ProductController::class, 'create'])->name('products.create');
    Route::post('products', [ProductController::class, 'store'])->name('products.store');
    Route::get('products/{product}/edit', [ProductController::class, 'edit'])->name('products.edit')->whereUuid('product');
    Route::put('products/{product}', [ProductController::class, 'update'])->name('products.update')->whereUuid('product');
    Route::delete('products/{product}', [ProductController::class, 'destroy'])->name('products.destroy')->whereUuid('product');

    Route::get('settings', [CatalogSettingsController::class, 'index'])->name('settings');
    Route::post('categories', [CatalogSettingsController::class, 'storeCategory'])->name('categories.store');
    Route::patch('categories/{category}', [CatalogSettingsController::class, 'updateCategory'])->name('categories.update')->whereUuid('category');
    Route::delete('categories/{category}', [CatalogSettingsController::class, 'destroyCategory'])->name('categories.destroy')->whereUuid('category');
    Route::post('tax-rates', [CatalogSettingsController::class, 'storeTaxRate'])->name('tax-rates.store');
    Route::patch('tax-rates/{taxRate}', [CatalogSettingsController::class, 'updateTaxRate'])->name('tax-rates.update')->whereUuid('taxRate');
    Route::delete('tax-rates/{taxRate}', [CatalogSettingsController::class, 'destroyTaxRate'])->name('tax-rates.destroy')->whereUuid('taxRate');
});
