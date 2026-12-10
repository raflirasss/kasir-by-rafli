<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Demo accounts
    |--------------------------------------------------------------------------
    |
    | Password of the accounts created by Database\Seeders\DemoSeeder. The
    | seeder only runs in the "local" environment.
    |
    */

    'demo_password' => env('DEMO_PASSWORD', 'password'),

    /*
    |--------------------------------------------------------------------------
    | Email
    |--------------------------------------------------------------------------
    |
    | email_verification: when false, new accounts are treated as verified
    | and no verification email is sent. For a deployment that cannot send
    | email (the portfolio site); anyone can then sign up with any address.
    |
    | mail_enabled: when false, links that rely on an email being received
    | ("Lupa kata sandi?") are hidden.
    |
    */

    'email_verification' => (bool) env('EMAIL_VERIFICATION', true),

    'mail_enabled' => (bool) env('MAIL_ENABLED', true),

];
