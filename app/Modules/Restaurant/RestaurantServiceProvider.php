<?php

namespace App\Modules\Restaurant;

use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

/**
 * Restaurant: tables, dine in / takeaway, queue numbers, kitchen display.
 */
class RestaurantServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Route::middleware('web')->group(__DIR__.'/routes.php');
    }
}
