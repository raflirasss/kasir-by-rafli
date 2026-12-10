<?php

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as GoogleUser;

/*
 * "Lanjutkan dengan Google". Google itself is faked: these tests cover what
 * the app does with the answer (sign in, link, create, refuse), not the
 * OAuth handshake, which Socialite performs.
 */

beforeEach(function () {
    config([
        'services.google.client_id' => 'test-client-id',
        'services.google.client_secret' => 'test-client-secret',
    ]);
});

function googleAnswer(array $attributes = []): GoogleUser
{
    $attributes += ['id' => '1122334455', 'name' => 'Dewi Lestari', 'email' => 'dewi@contoh.test', 'email_verified' => true];

    return GoogleUser::fake($attributes);
}

test('the button and routes exist only when a Google client is configured', function () {
    $this->get(route('login'))->assertInertia(fn (AssertableInertia $page) => $page->where('googleLogin', true));
    $this->get(route('auth.google.redirect'))->assertRedirect();

    config(['services.google.client_id' => null]);
    $this->get(route('login'))->assertInertia(fn (AssertableInertia $page) => $page->where('googleLogin', false));
    $this->get(route('auth.google.redirect'))->assertNotFound();
    $this->get(route('auth.google.callback'))->assertNotFound();
});

test('a new person gets a verified account without a password and is signed in', function () {
    Socialite::fake('google', googleAnswer());

    $this->get(route('auth.google.callback'))->assertRedirect(route('dashboard'));

    $user = User::query()->where('email', 'dewi@contoh.test')->sole();
    expect($user->google_id)->toBe('1122334455')
        ->and($user->password)->toBeNull()
        ->and($user->email_verified_at)->not->toBeNull()
        ->and($user->name)->toBe('Dewi Lestari');
    $this->assertAuthenticatedAs($user);

    // Without a password, the email form cannot be used to sign in.
    auth()->logout();
    $this->post(route('login.store'), ['email' => 'dewi@contoh.test', 'password' => ''])->assertSessionHasErrors();
    $this->assertGuest();
});

test('a verified account with the same address is linked and keeps its password', function () {
    $user = User::factory()->create(['email' => 'Dewi@Contoh.test', 'password' => Hash::make('rahasia-lama-123')]);
    Socialite::fake('google', googleAnswer());

    $this->get(route('auth.google.callback'))->assertRedirect(route('dashboard'));

    $user->refresh();
    expect($user->google_id)->toBe('1122334455')
        ->and(Hash::check('rahasia-lama-123', (string) $user->password))->toBeTrue()
        ->and(User::query()->count())->toBe(1);
    $this->assertAuthenticatedAs($user);

    // Next time the Google account id alone finds them, even if the address changed at Google.
    auth()->logout();
    Socialite::fake('google', googleAnswer(['email' => 'dewi.baru@contoh.test']));
    $this->get(route('auth.google.callback'));
    $this->assertAuthenticatedAs($user);
});

test('an address registered but never verified loses what the earlier registrant set up', function () {
    // Someone registered Dewi's address before she did and never verified it.
    $squatter = User::factory()->unverified()->create([
        'email' => 'dewi@contoh.test',
        'password' => Hash::make('punya-penyerobot'),
        'two_factor_secret' => encrypt('SECRET'),
        'two_factor_confirmed_at' => now(),
    ]);
    DB::table('sessions')->insert(['id' => 'old-session', 'user_id' => $squatter->id, 'payload' => '', 'last_activity' => time()]);
    Socialite::fake('google', googleAnswer());

    $this->get(route('auth.google.callback'))->assertRedirect(route('dashboard'));

    $squatter->refresh();
    expect($squatter->password)->toBeNull()
        ->and($squatter->two_factor_secret)->toBeNull()
        ->and($squatter->two_factor_confirmed_at)->toBeNull()
        ->and($squatter->email_verified_at)->not->toBeNull()
        ->and($squatter->google_id)->toBe('1122334455')
        ->and(DB::table('sessions')->where('id', 'old-session')->exists())->toBeFalse();
});

test('Google accounts without a verified address, or an address linked to another Google account, are refused', function () {
    Socialite::fake('google', googleAnswer(['email_verified' => false]));
    $this->get(route('auth.google.callback'))->assertRedirect(route('login'))->assertSessionHasErrors('email');
    $this->assertGuest();
    expect(User::query()->count())->toBe(0);

    User::factory()->create(['email' => 'dewi@contoh.test', 'google_id' => '9999999999']);
    Socialite::fake('google', googleAnswer());
    $this->get(route('auth.google.callback'))->assertRedirect(route('login'))->assertSessionHasErrors('email');
    $this->assertGuest();

    // Cancelled at Google.
    $this->get(route('auth.google.callback', ['error' => 'access_denied']))->assertRedirect(route('login'))->assertSessionHasErrors('email');
});

test('an account with two-factor authentication still needs its code', function () {
    $user = User::factory()->create([
        'email' => 'dewi@contoh.test',
        'google_id' => '1122334455',
        'two_factor_secret' => encrypt('SECRET'),
        'two_factor_recovery_codes' => encrypt(json_encode(['a'])),
        'two_factor_confirmed_at' => now(),
    ]);
    Socialite::fake('google', googleAnswer());

    $this->get(route('auth.google.callback'))
        ->assertRedirect(route('two-factor.login'))
        ->assertSessionHas('login.id', $user->id);
    $this->assertGuest();
});

test('a Google account without a password confirms with Google, then sets its first password', function () {
    $user = User::factory()->create(['email' => 'dewi@contoh.test', 'google_id' => '1122334455', 'password' => null]);

    // The security page asks for confirmation; the page offers Google, not a password.
    $this->actingAs($user)->get(route('security.edit'))->assertRedirect(route('password.confirm'));
    $this->actingAs($user)->get(route('password.confirm'))->assertInertia(fn (AssertableInertia $page) => $page
        ->where('hasPassword', false)->where('googleConfirm', true));

    // Without a fresh confirmation a first password cannot be set.
    $this->actingAs($user)->put(route('user-password.update'), ['password' => 'Kata-Sandi-Baru-123', 'password_confirmation' => 'Kata-Sandi-Baru-123'])
        ->assertSessionHasErrors('current_password');

    // Another Google account does not confirm this one.
    Socialite::fake('google', googleAnswer(['id' => '5555555555']));
    $this->actingAs($user)->withSession(['google_auth.intent' => 'confirm'])->get(route('auth.google.callback'))
        ->assertRedirect(route('password.confirm'))->assertSessionHasErrors('google');

    Socialite::fake('google', googleAnswer());
    $this->actingAs($user)->withSession(['google_auth.intent' => 'confirm'])->get(route('auth.google.callback'))
        ->assertRedirect(route('security.edit'));
    $this->actingAs($user)->get(route('security.edit'))->assertOk()
        ->assertInertia(fn (AssertableInertia $page) => $page->where('hasPassword', false));

    $this->actingAs($user)->put(route('user-password.update'), ['password' => 'Kata-Sandi-Baru-123', 'password_confirmation' => 'Kata-Sandi-Baru-123'])
        ->assertSessionHasNoErrors();
    expect(Hash::check('Kata-Sandi-Baru-123', (string) $user->fresh()->password))->toBeTrue();
});
