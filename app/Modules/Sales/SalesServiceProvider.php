<?php

namespace App\Modules\Sales;

use App\Modules\Sales\Models\CashSession;
use App\Modules\Sales\Models\Order;
use App\Modules\Sales\Policies\CashSessionPolicy;
use App\Modules\Sales\Policies\OrderPolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

/**
 * Cashier shifts, the cash ledger, checkout, orders and receipts.
 */
class SalesServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Gate::policy(Order::class, OrderPolicy::class);
        Gate::policy(CashSession::class, CashSessionPolicy::class);

        Route::bind('session', fn (string $value): CashSession => CashSession::query()->findOrFail($value));

        Route::middleware('web')->group(__DIR__.'/routes.php');
    }
}
