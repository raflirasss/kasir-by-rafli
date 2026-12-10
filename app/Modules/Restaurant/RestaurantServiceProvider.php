<?php

namespace App\Modules\Restaurant;

use App\Modules\Restaurant\Models\KitchenTicket;
use App\Modules\Sales\Models\Order;
use App\Support\Realtime;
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
    public function register(): void
    {
        $this->app->scoped(Realtime::class);
    }

    public function boot(): void
    {
        // Guests are anonymous: limit by address and by table code.
        RateLimiter::for('guest-view', fn (Request $request) => Limit::perMinute(120)->by('gv:'.$request->ip()));
        RateLimiter::for('guest-order', fn (Request $request) => [
            Limit::perMinute(6)->by('go:ip:'.$request->ip()),
            Limit::perMinute(10)->by('go:t:'.sha1((string) $request->route('token'))),
        ]);

        Route::middleware('web')->group(__DIR__.'/routes.php');

        // Screens that show tickets, bills or a guest's order are told to
        // look again whenever one changes, whichever action changed it.
        KitchenTicket::saved(function (KitchenTicket $ticket): void {
            $realtime = app(Realtime::class);
            $realtime->branchChanged($ticket->tenant_id, $ticket->branch_id, [Realtime::KITCHEN]);
            $ref = Order::query()->whereKey($ticket->order_id)->value('public_ref');

            if (is_string($ref)) {
                $realtime->guestOrderChanged($ref);
            }
        });

        Order::saved(function (Order $order): void {
            $wasOpen = $order->getOriginal('status') === Order::STATUS_OPEN;

            if ($order->status === Order::STATUS_OPEN || $wasOpen) {
                app(Realtime::class)->branchChanged($order->tenant_id, $order->branch_id, [Realtime::ORDERS]);
            }

            if ($order->public_ref !== null) {
                app(Realtime::class)->guestOrderChanged($order->public_ref);
            }
        });
    }
}
