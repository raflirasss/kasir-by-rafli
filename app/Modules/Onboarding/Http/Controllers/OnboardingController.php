<?php

namespace App\Modules\Onboarding\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Onboarding\Actions\RegisterBusiness;
use App\Modules\Onboarding\Http\Requests\RegisterBusinessRequest;
use App\Modules\Tenancy\Enums\BusinessType;
use App\Modules\Tenancy\Http\Middleware\ResolveTenant;
use App\Modules\Tenancy\Http\Requests\UpdateBusinessRequest;
use App\Modules\Tenancy\Support\MembershipResolver;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OnboardingController extends Controller
{
    public function create(Request $request, MembershipResolver $memberships): Response
    {
        return Inertia::render('onboarding/create', [
            'businessTypes' => BusinessType::options(),
            'timezones' => UpdateBusinessRequest::TIMEZONES,
            'hasBusiness' => $memberships->activeFor($request->user())->isNotEmpty(),
        ]);
    }

    public function store(RegisterBusinessRequest $request, RegisterBusiness $registerBusiness): RedirectResponse
    {
        $tenant = $registerBusiness->handle($request->user(), $request->payload());

        $request->session()->put(ResolveTenant::SESSION_KEY, $tenant->id);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$tenant->name} siap digunakan."]);

        return to_route('dashboard');
    }
}
