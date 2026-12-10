<?php

use App\Modules\Team\Http\Controllers\AcceptInvitationController;
use App\Modules\Team\Http\Controllers\InvitationController;
use App\Modules\Team\Http\Controllers\TeamController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'tenant'])->group(function () {
    Route::get('team', [TeamController::class, 'index'])->name('team.index');
    Route::patch('team/members/{member}', [TeamController::class, 'update'])->name('team.members.update')->whereUuid('member');
    Route::delete('team/members/{member}', [TeamController::class, 'destroy'])->name('team.members.destroy')->whereUuid('member');

    Route::post('team/invitations', [InvitationController::class, 'store'])
        ->middleware('throttle:20,1')
        ->name('team.invitations.store');
    Route::delete('team/invitations/{invitation}', [InvitationController::class, 'destroy'])
        ->name('team.invitations.destroy')
        ->whereUuid('invitation');
});

// The invitee is not a member yet, so these run without a tenant.
Route::get('invitations/{token}', [AcceptInvitationController::class, 'show'])
    ->middleware('throttle:30,1')
    ->name('invitations.show');

Route::post('invitations/{token}/accept', [AcceptInvitationController::class, 'accept'])
    ->middleware(['auth', 'verified', 'throttle:10,1'])
    ->name('invitations.accept');
