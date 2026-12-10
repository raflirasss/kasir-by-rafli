# "Lanjutkan dengan Google"

Sign-in with Google uses OAuth 2.0 with OpenID Connect scopes (`openid`,
`email`, `profile`) through Laravel Socialite. Laravel stays the
authentication layer: Google only proves who the person is. No Google
tokens are stored, only the Google account id.

Until `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set, the button is
hidden and the routes answer 404.

## 1. Create the OAuth client

1. <https://console.cloud.google.com/> → create or pick a project.
2. **APIs & Services → OAuth consent screen** (Google Auth Platform →
   Branding): app name "Kasir by Rafli", your support email. Audience
   **External**. While the app is in **Testing**, add the Google accounts
   that may sign in as **test users**; publish it to let anyone in. The
   basic scopes need no Google verification.
3. **Clients → Create client** → type **Web application**.
    - Authorised JavaScript origins: `http://localhost:8000` (and your
      production address, e.g. `https://kasir.example.com`).
    - Authorised redirect URIs: `http://localhost:8000/auth/google/callback`
      (and `https://kasir.example.com/auth/google/callback`).
4. Copy the client id and secret.

## 2. Configure Laravel

In `.env` (never in code or in the frontend):

```dotenv
GOOGLE_CLIENT_ID=<client id>
GOOGLE_CLIENT_SECRET=<client secret>
# Optional; defaults to APP_URL + /auth/google/callback
GOOGLE_REDIRECT_URI=
```

Then `php artisan config:clear`. `APP_URL` must match the address in the
browser exactly (scheme, host and port), or Google refuses the redirect.

## How accounts are matched

- A Google account already linked → signed in.
- Otherwise an account with the same email (Google must say the address is
  verified) → linked. If that account had never verified its email, what
  its registrant set up is removed first (password, two-factor, passkeys,
  sessions), so nobody can claim an address in advance.
- Otherwise a new account is created, verified, without a password; the
  person then creates or joins a business as usual.
- An address already linked to another Google account is refused.
- Two-factor authentication still asks for the code.
- Accounts without a password confirm sensitive pages with Google and can
  create a password in **Pengaturan → Keamanan**.
