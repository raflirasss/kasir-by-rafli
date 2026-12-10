<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\GoogleProvider;
use Laravel\Socialite\Two\InvalidStateException;
use Laravel\Socialite\Two\User as GoogleUser;
use LogicException;
use Symfony\Component\HttpFoundation\RedirectResponse as SymfonyRedirect;
use Throwable;

/**
 * "Lanjutkan dengan Google" (OAuth 2.0 authorisation code flow with
 * OpenID Connect scopes, through Laravel Socialite). Laravel stays the
 * authentication layer: Google only proves who the person is.
 *
 * - Signs in a linked account, links an existing account with the same
 *   address when Google says the address is verified, or creates one.
 * - Linking to an account whose address was never verified first removes
 *   whatever the earlier registrant set up (password, two-factor, passkeys,
 *   sessions): otherwise someone could register another person's address in
 *   advance and keep a way in after the owner signs in with Google.
 * - Accounts with two-factor authentication still go through the code page.
 * - Signed-in users without a password confirm sensitive actions here
 *   (`intent=confirm`): Google re-authenticates them, then the usual
 *   password-confirmed mark is set.
 *
 * No Google tokens are stored; only the account id (`sub`).
 */
class GoogleAuthController extends Controller
{
    public static function enabled(): bool
    {
        return filled(config('services.google.client_id')) && filled(config('services.google.client_secret'));
    }

    public function redirect(Request $request): SymfonyRedirect
    {
        abort_unless(self::enabled(), 404);

        $user = $request->user();
        $request->session()->put('google_auth.intent', $user !== null ? 'confirm' : 'login');

        $provider = $this->google()->scopes(['openid', 'email', 'profile']);

        return $provider->with($user !== null
            // Fresh sign-in at Google, as the same account.
            ? ['prompt' => 'login', 'login_hint' => $user->email]
            : ['prompt' => 'select_account'])->redirect();
    }

    public function callback(Request $request): RedirectResponse
    {
        abort_unless(self::enabled(), 404);

        $intent = $request->session()->pull('google_auth.intent', 'login');

        if ($request->filled('error')) {
            // The person cancelled at Google.
            return $this->back($request, $intent, 'Masuk dengan Google dibatalkan.');
        }

        try {
            $google = Socialite::driver('google')->user();
        } catch (InvalidStateException) {
            return $this->back($request, $intent, 'Sesi masuk dengan Google kedaluwarsa. Coba lagi.');
        } catch (Throwable $exception) {
            report($exception);

            return $this->back($request, $intent, 'Google tidak bisa dihubungi. Coba lagi.');
        }

        if (! $google instanceof GoogleUser) {
            throw new LogicException('The Google driver returned an unexpected user type.');
        }

        $googleId = (string) $google->getId();
        $email = strtolower(trim((string) $google->getEmail()));
        $verified = ($google->user['email_verified'] ?? false) === true || ($google->user['email_verified'] ?? null) === 'true';

        if ($googleId === '' || $email === '' || ! $verified) {
            return $this->back($request, $intent, 'Akun Google ini belum memiliki email terverifikasi.');
        }

        if ($intent === 'confirm' && $request->user() !== null) {
            return $this->confirm($request, $googleId);
        }

        $user = $this->findOrLink($googleId, $email, (string) ($google->getName() ?: $email));

        if ($user === null) {
            return $this->back($request, $intent, 'Email ini sudah tertaut ke akun Google lain. Masuk dengan kata sandi atau akun Google tersebut.');
        }

        if ($user->hasEnabledTwoFactorAuthentication()) {
            // Same hand-off Fortify makes after a correct password.
            $request->session()->put(['login.id' => $user->getKey(), 'login.remember' => false]);

            return to_route('two-factor.login');
        }

        Auth::login($user);
        $request->session()->regenerate();
        $request->session()->passwordConfirmed();

        return redirect()->intended(route('dashboard'));
    }

    private function confirm(Request $request, string $googleId): RedirectResponse
    {
        $user = $request->user();

        if (! $user instanceof User || $user->google_id !== $googleId) {
            return $this->back($request, 'confirm', 'Gunakan akun Google yang tertaut ke akun ini.');
        }

        $request->session()->passwordConfirmed();

        return redirect()->intended(route('security.edit'));
    }

    private function findOrLink(string $googleId, string $email, string $name): ?User
    {
        return DB::transaction(function () use ($googleId, $email, $name): ?User {
            $user = User::query()->where('google_id', $googleId)->lockForUpdate()->first();

            if ($user !== null) {
                return $user;
            }

            $user = User::query()->whereRaw('lower(email) = ?', [$email])->lockForUpdate()->first();

            if ($user === null) {
                $user = new User;
                $user->name = mb_substr(trim($name), 0, 255);
                $user->email = $email;
                $user->password = null;
                $user->google_id = $googleId;
                $user->email_verified_at = now();
                $user->save();

                event(new Registered($user));

                return $user;
            }

            if ($user->google_id !== null) {
                // The address is linked to another Google account already.
                return null;
            }

            if ($user->email_verified_at === null) {
                // Never proven by the person who registered it: nothing they
                // set up survives the real owner signing in.
                $user->password = null;
                $user->two_factor_secret = null;
                $user->two_factor_recovery_codes = null;
                $user->two_factor_confirmed_at = null;
                $user->remember_token = null;
                $user->email_verified_at = now();
                $user->passkeys()->delete();
                DB::table('sessions')->where('user_id', $user->id)->delete();
            }

            $user->google_id = $googleId;
            $user->save();

            return $user;
        });
    }

    private function back(Request $request, string $intent, string $message): RedirectResponse
    {
        if ($intent === 'confirm' && $request->user() !== null) {
            return to_route('password.confirm')->withErrors(['google' => $message]);
        }

        return to_route('login')->withErrors(['email' => $message]);
    }

    /** The Google driver, for the Google-specific options of the redirect. */
    private function google(): GoogleProvider
    {
        $provider = Socialite::driver('google');

        if (! $provider instanceof GoogleProvider) {
            throw new LogicException('The "google" Socialite driver is not the Google provider.');
        }

        return $provider;
    }
}
