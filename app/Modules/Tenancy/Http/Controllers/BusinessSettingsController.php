<?php

namespace App\Modules\Tenancy\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Tenancy\Actions\UpdateTenantProfile;
use App\Modules\Tenancy\Enums\BusinessType;
use App\Modules\Tenancy\Http\Requests\UpdateBusinessRequest;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class BusinessSettingsController extends Controller
{
    public function edit(TenantContext $context): Response
    {
        Gate::authorize('tenant.update');

        $tenant = $context->requireTenant();

        return Inertia::render('business/edit', [
            'business' => [
                'name' => $tenant->name,
                'business_type' => $tenant->business_type->value,
                'timezone' => $tenant->timezone,
                'phone' => $tenant->phone,
                'email' => $tenant->email,
                'address' => $tenant->address,
                'city' => $tenant->city,
                'currency' => $tenant->currency,
            ],
            'businessTypes' => BusinessType::options(),
            'timezones' => UpdateBusinessRequest::TIMEZONES,
        ]);
    }

    public function update(UpdateBusinessRequest $request, UpdateTenantProfile $updateTenantProfile, TenantContext $context): RedirectResponse
    {
        $updateTenantProfile->handle($context->requireTenant(), $request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Profil bisnis diperbarui.']);

        return to_route('business.edit');
    }
}
