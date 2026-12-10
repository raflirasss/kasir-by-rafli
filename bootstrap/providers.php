<?php

use App\Modules\Access\AccessServiceProvider;
use App\Modules\Audit\AuditServiceProvider;
use App\Modules\Branches\BranchesServiceProvider;
use App\Modules\Catalog\CatalogServiceProvider;
use App\Modules\Customers\CustomersServiceProvider;
use App\Modules\Inventory\InventoryServiceProvider;
use App\Modules\Onboarding\OnboardingServiceProvider;
use App\Modules\Reports\ReportsServiceProvider;
use App\Modules\Restaurant\RestaurantServiceProvider;
use App\Modules\Sales\SalesServiceProvider;
use App\Modules\Team\TeamServiceProvider;
use App\Modules\Tenancy\TenancyServiceProvider;
use App\Providers\AppServiceProvider;
use App\Providers\FortifyServiceProvider;

return [
    AppServiceProvider::class,
    FortifyServiceProvider::class,

    // Business modules, in dependency order.
    TenancyServiceProvider::class,
    AccessServiceProvider::class,
    BranchesServiceProvider::class,
    TeamServiceProvider::class,
    OnboardingServiceProvider::class,
    AuditServiceProvider::class,
    CatalogServiceProvider::class,
    SalesServiceProvider::class,
    InventoryServiceProvider::class,
    RestaurantServiceProvider::class,
    CustomersServiceProvider::class,
    ReportsServiceProvider::class,
];
