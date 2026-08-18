# Auth setup

This app uses **Better Auth** (not Supabase - Supabase only hosts the Postgres
database) with email/password authentication. That's it: no email
verification step and no OAuth provider are configured, on purpose - see
"Postponed features" below.

A visitor can sign up and immediately use the app with nothing beyond the
environment variables below already set.

## Required environment variables

Add these to `.env.local` for local development, and to your Vercel project's
Environment Variables (Settings → Environment Variables) for production.

| Variable | Notes |
|---|---|
| `DATABASE_URL` | Postgres connection string used by Prisma |
| `DIRECT_URL` | Direct (non-pooled) Postgres connection, used by Prisma migrations |
| `BETTER_AUTH_SECRET` | Random secret Better Auth uses to sign sessions |
| `BETTER_AUTH_URL` | The app's own origin, e.g. `http://localhost:3000` locally, `https://your-app.vercel.app` in production. **Never hardcode a domain in code** - this is what this var is for |
| `TWITCH_CLIENT_ID` / `TWITCH_CLIENT_SECRET` | IGDB game search runs through Twitch's API - unrelated to auth, but required for the app to function |

Nothing else is required. `RESEND_API_KEY`, `EMAIL_FROM`, `GOOGLE_CLIENT_ID`,
and `GOOGLE_CLIENT_SECRET` are **not** read by the app anymore - you can
remove them from your environment if they're set from an earlier pass.

## How signup/sign-in works

- `src/lib/auth.ts` configures `emailAndPassword` with `minPasswordLength: 12`
  and no verification requirement. Since there's no `requireEmailVerification`
  or `emailVerification` block, Better Auth's default `autoSignIn: true`
  applies - signing up immediately creates a session, same as signing in.
- Passwords must be at least 12 characters (enforced identically on the
  client, in the server action, and in Better Auth's own config) and are
  checked against a short common-password blocklist in
  `src/app/actions/auth.ts`. No character-class rules (uppercase/number/
  symbol) are enforced - length and a common-password check are what actually
  matter for a passphrase.
- `src/proxy.ts` protects `/library`, `/lists`, `/profile`, redirecting to
  `/sign-in?next=<path>` and back after a successful sign-in
  (`src/lib/safeRedirect.ts` guards against an open redirect via that param).

## Postponed features (intentionally not implemented)

These need infrastructure this project doesn't have configured yet, and a
half-working version of any of them would be worse than not having it:

- **Email verification** - would need a real email-sending domain. The
  verification-specific UI (check-email screen, confirmation screen, resend
  action) from an earlier pass was removed rather than left half-wired and
  unreachable. The generic email sender (`src/lib/email.ts` - a small
  Resend-via-HTTP helper with a console-log fallback when no API key is set)
  was left in place since it isn't verification-specific and is exactly what
  a future "forgot password" flow would also need; it currently isn't called
  from anywhere, so it has no effect and needs no environment variables.
- **Google (or any) OAuth** - would need a Google Cloud OAuth client. Adding
  it back is a `socialProviders: { google: { clientId, clientSecret } }` block
  in `src/lib/auth.ts` plus a "Continue with Google" button using
  `authClient.signIn.social(...)` - Better Auth handles the callback via the
  existing catch-all route at `src/app/api/auth/[...all]/route.ts`, no new
  route needed.
- **Forgot password** - a secure reset flow requires emailing a private,
  single-use link, which needs the same email delivery this project doesn't
  have yet. There is intentionally no "Forgot password?" link in the UI.
- **Forgot email / account lookup** - not implemented, since any way to check
  "does an account exist for this email/name" is itself a privacy leak, and
  there's no secondary identifier (verified phone, unique username) to
  recover an account with anyway.
