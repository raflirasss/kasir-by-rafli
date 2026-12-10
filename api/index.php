<?php

/*
 * Vercel entry point (vercel-php runtime). Every request that is not a
 * static file in public/ comes here (see vercel.json).
 *
 * The deployed files are read-only: Laravel writes only under /tmp
 * (compiled views, package manifests, framework cache). Sessions and the
 * application cache live in the database, logs go to stderr.
 */

$tmp = '/tmp/laravel';

foreach (['storage/framework/cache/data', 'storage/framework/sessions', 'storage/framework/views', 'storage/logs', 'bootstrap'] as $dir) {
    if (! is_dir($tmp.'/'.$dir)) {
        mkdir($tmp.'/'.$dir, 0755, true);
    }
}

$writable = [
    'LARAVEL_STORAGE_PATH' => $tmp.'/storage',
    'VIEW_COMPILED_PATH' => $tmp.'/storage/framework/views',
    'APP_SERVICES_CACHE' => $tmp.'/bootstrap/services.php',
    'APP_PACKAGES_CACHE' => $tmp.'/bootstrap/packages.php',
    'APP_CONFIG_CACHE' => $tmp.'/bootstrap/config.php',
    'APP_ROUTES_CACHE' => $tmp.'/bootstrap/routes.php',
    'APP_EVENTS_CACHE' => $tmp.'/bootstrap/events.php',
];

foreach ($writable as $key => $value) {
    $_ENV[$key] = $_SERVER[$key] = $value;
    putenv("{$key}={$value}");
}

require __DIR__.'/../public/index.php';
