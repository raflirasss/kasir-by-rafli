<?php

namespace App\Modules\Restaurant;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

/**
 * Restaurant: tables, dine in / takeaway, queue numbers, kitchen display.
 */
class RestaurantServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        // Guests are anonymous: limit by address and by table code.
        RateLimiter::for('guest-view', fn (Request $request) => Limit::perMinute(120)->by('gv:'.$request->ip()));
        RateLimiter::for('guest-order', fn (Request $request) => [
            Limit::perMinute(6)->by('go:ip:'.$request->ip()),
            Limit::perMinute(10)->by('go:t:'.sha1((string) $request->route('token'))),
        ]);

        Route::middleware('web')->group(__DIR__.'/routes.php');
    }
}
