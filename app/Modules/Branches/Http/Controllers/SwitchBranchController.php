<?php

namespace App\Modules\Branches\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Branches\Support\BranchAccess;
use App\Modules\Branches\Support\BranchContext;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class SwitchBranchController extends Controller
{
    public function __invoke(Request $request, BranchAccess $access): RedirectResponse
    {
        $validated = $request->validate([
            'branch_id' => ['required', 'uuid'],
        ]);

        abort_unless($access->active()->contains('id', $validated['branch_id']), 403);

        $request->session()->put(BranchContext::SESSION_KEY, $validated['branch_id']);

        return back();
    }
}
