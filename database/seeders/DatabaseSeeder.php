<?php

namespace Database\Seeders;

use App\Modules\Access\Support\PermissionCatalog;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Idempotent; also runs after every migration.
        PermissionCatalog::sync();

        // Demo accounts use a known password: never outside local development.
        if (app()->environment('local')) {
            $this->call(DemoSeeder::class);
        }
    }
}
