<?php

namespace App\Modules\Inventory;

use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

/**
 * Stock: items and ingredients, recipes, the movement ledger, adjustments
 * and stock counts.
 */
class InventoryServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Route::middleware('web')->group(__DIR__.'/routes.php');
    }
}
