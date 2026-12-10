<?php

namespace App\Modules\Access\Console;

use App\Modules\Access\Support\PermissionCatalog;
use Illuminate\Console\Command;

class SyncPermissionsCommand extends Command
{
    protected $signature = 'permissions:sync';

    protected $description = 'Mirror the code permission catalog into the permissions table';

    public function handle(): int
    {
        PermissionCatalog::sync();

        $this->components->info(sprintf('%d permissions synced.', count(PermissionCatalog::keys())));

        return self::SUCCESS;
    }
}
