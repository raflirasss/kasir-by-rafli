<?php

namespace App\Modules\Catalog;

use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

/**
 * Products, variants, categories and tax rates. Tenant-wide master data;
 * per-branch prices arrive in a later phase.
 */
class CatalogServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Route::middleware('web')->group(__DIR__.'/routes.php');
    }
}
