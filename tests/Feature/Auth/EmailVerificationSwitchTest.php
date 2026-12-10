<?php

use App\Models\User;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;

test('with verification switched off, an unverified account is let through', function () {
    config(['kasir.email_verification' => false]);
    $user = User::factory()->unverified()->create();

    $this->actingAs($user)->get(route('appearance.edit'))->assertOk();
});

test('with verification switched off, sign-up sends no verification email', function () {
    config(['kasir.email_verification' => false]);
    Notification::fake();

    $this->post(route('register.store'), [
        'name' => 'Dewi',
        'email' => 'dewi@contoh.test',
        'password' => 'rahasia-123',
        'password_confirmation' => 'rahasia-123',
    ])->assertRedirect();

    Notification::assertNothingSent();
});

test('verification stays required by default', function () {
    $user = User::factory()->unverified()->create();

    $this->actingAs($user)->get(route('appearance.edit'))->assertRedirect(route('verification.notice'));
});

test('the reset link is hidden when mail is switched off', function () {
    config(['kasir.mail_enabled' => false]);

    $this->get(route('login'))->assertInertia(fn (Assert $page) => $page->where('canResetPassword', false));
});
