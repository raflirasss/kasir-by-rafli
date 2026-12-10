<?php

namespace App\Modules\Tenancy;

use App\Modules\Tenancy\Console\TenancyDoctorCommand;
use App\Modules\Tenancy\Support\RlsSession;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Database\Connection;
use Illuminate\Database\DatabaseManager;
use Illuminate\Database\Events\ConnectionEstablished;
use Illuminate\Database\Events\TransactionRolledBack;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use WeakMap;

class TenancyServiceProvider extends ServiceProvider
{
    /**
     * Connections that already carry the RLS sync hook.
     *
     * @var WeakMap<Connection, true>
     */
    private WeakMap $synced;

    public function register(): void
    {
        $this->synced = new WeakMap;

        $this->app->singleton(RlsSession::class);

        // Scoped: a fresh context per request / job, even on long-lived workers.
        $this->app->scoped(TenantContext::class, fn (Application $app): TenantContext => new TenantContext(
            $app->make(RlsSession::class),
            systemByDefault: $app->runningInConsole(),
        ));

        // Listen as early as possible: other providers may open a connection
        // while they boot.
        $this->registerRlsSync();
    }

    public function boot(): void
    {
        // A connection opened before this provider was registered never fired
        // the event for us (e.g. the database cache store resolved by a rate
        // limiter). Without the hook its session would stay "no tenant, no
        // bypass" forever, so attach it to everything that already exists.
        foreach ($this->app->make(DatabaseManager::class)->getConnections() as $connection) {
            $this->attachRlsSync($connection);
        }

        if ($this->app->runningInConsole()) {
            $this->commands([TenancyDoctorCommand::class]);
        }

        Route::middleware('web')->group(__DIR__.'/routes.php');
    }

    /**
     * Keep the PostgreSQL session variables in step with the tenant context.
     */
    private function registerRlsSync(): void
    {
        Event::listen(ConnectionEstablished::class, function (ConnectionEstablished $event): void {
            $this->attachRlsSync($event->connection);
        });

        // A rollback also reverts set_config() calls made inside the
        // transaction, so write the variables again before the next query.
        Event::listen(TransactionRolledBack::class, function (): void {
            $this->app->make(RlsSession::class)->invalidate();
        });
    }

    private function attachRlsSync(Connection $connection): void
    {
        if (isset($this->synced[$connection])) {
            return;
        }

        $this->synced[$connection] = true;

        $connection->beforeExecuting(function (string $query, array $bindings, Connection $connection): void {
            // Make sure the context exists so its defaults are pushed.
            $this->app->make(TenantContext::class);
            $this->app->make(RlsSession::class)->sync($connection);
        });
    }
}
