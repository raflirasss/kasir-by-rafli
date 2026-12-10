<?php

use App\Modules\Catalog\Http\Controllers\CatalogSettingsController;
use App\Modules\Catalog\Http\Controllers\DiscountController;
use App\Modules\Catalog\Http\Controllers\ModifierGroupController;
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
    Route::post('modifier-groups', [ModifierGroupController::class, 'store'])->name('modifier-groups.store');
    Route::put('modifier-groups/{modifierGroup}', [ModifierGroupController::class, 'update'])->name('modifier-groups.update')->whereUuid('modifierGroup');
    Route::delete('modifier-groups/{modifierGroup}', [ModifierGroupController::class, 'destroy'])->name('modifier-groups.destroy')->whereUuid('modifierGroup');
    Route::post('discounts', [DiscountController::class, 'store'])->name('discounts.store');
    Route::put('discounts/{discount}', [DiscountController::class, 'update'])->name('discounts.update')->whereUuid('discount');
    Route::delete('discounts/{discount}', [DiscountController::class, 'destroy'])->name('discounts.destroy')->whereUuid('discount');
});
