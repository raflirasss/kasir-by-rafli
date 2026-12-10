<?php

namespace App\Support;

use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Tells open screens that something changed, through Laravel Reverb.
 *
 * Messages carry no data, only "look again": each screen reloads what it
 * shows through its normal, authorised page request. So a message on the
 * wrong screen would leak nothing, and screens keep a slow poll as a safety
 * net when the realtime server is down.
 *
 * Sent after the database transaction commits (never for a rolled-back
 * change), at most once per channel per request, and a failure is logged,
 * never thrown: a sale must not fail because the realtime server is down.
 *
 * Channels:
 * - private `tenant.{tenant}.branch.{branch}.kitchen` (kitchen.use)
 * - private `tenant.{tenant}.branch.{branch}.orders` (pos.use)
 * - public `queue.{key}` and `guest-order.{key}`, keys derived from the app
 *   key, so they cannot be guessed from ids.
 */
class Realtime
{
    public const KITCHEN = 'kitchen';

    public const ORDERS = 'orders';

    /** @var array<string, true> */
    private array $pending = [];

    /**
     * @param  list<'kitchen'|'orders'>  $what
     */
    public function branchChanged(string $tenantId, string $branchId, array $what): void
    {
        foreach ($what as $kind) {
            $this->send("private:tenant.{$tenantId}.branch.{$branchId}.{$kind}", "{$kind}.changed");
        }

        if (in_array(self::KITCHEN, $what, true)) {
            $this->send('public:queue.'.self::queueKey($branchId), 'queue.changed');
        }
    }

    public function guestOrderChanged(string $publicRef): void
    {
        $this->send('public:guest-order.'.self::guestOrderKey($publicRef), 'order.changed');
    }

    public static function queueKey(string $branchId): string
    {
        return self::key('queue|'.$branchId);
    }

    public static function guestOrderKey(string $publicRef): string
    {
        return self::key('guest-order|'.$publicRef);
    }

    private static function key(string $value): string
    {
        return substr(hash_hmac('sha256', $value, (string) config('app.key')), 0, 32);
    }

    private function send(string $channel, string $event): void
    {
        if (isset($this->pending[$channel])) {
            return;
        }

        $this->pending[$channel] = true;

        DB::afterCommit(function () use ($channel, $event): void {
            unset($this->pending[$channel]);
            $this->deliver($channel, $event);
        });
    }

    /**
     * The actual broadcast. Separate so tests can record it.
     */
    protected function deliver(string $channel, string $event): void
    {
        [$type, $name] = explode(':', $channel, 2);

        try {
            ($type === 'private' ? Broadcast::private($name) : Broadcast::on($name))
                ->as($event)
                ->with([])
                ->sendNow();
        } catch (Throwable $exception) {
            Log::warning('Realtime message not sent', ['channel' => $name, 'error' => $exception->getMessage()]);
        }
    }
}
