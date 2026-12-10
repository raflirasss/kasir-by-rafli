<?php

namespace App\Modules\Customers;

use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

/**
 * Customers and loyalty points.
 */
class CustomersServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Route::middleware('web')->group(__DIR__.'/routes.php');
    }
}
