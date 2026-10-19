# Operating Sada

## Commands

```
pnpm install          # pnpm is the package manager (see "packageManager" in package.json)
pnpm dev              # http://localhost:3000
pnpm typecheck
pnpm test             # unit + API + SQL tests (no network, no real database)
pnpm build
```

CI (`.github/workflows/ci.yml`) runs typecheck, tests and build on every push and pull request.

## Database

Run `supabase/schema.sql` in the Supabase SQL editor. It is idempotent: re-run it after pulling changes.
It creates the tables, owner-only row-level security, and the functions behind the shared usage limits.
Until the functions exist the app still works but falls back to per-process limits and logs a warning
(`scope: "limits"`).

## Email (sign-up confirmation and password reset)

Sign-up uses Supabase's own email confirmation, so a new account cannot be used until its owner clicks the link.

In the Supabase dashboard:

1. **Authentication → Providers → Email**: "Confirm email" must be ON (the app checks nothing else; this is the gate).
2. **Authentication → URL Configuration**: add `https://<your-domain>/auth/callback` and
   `http://localhost:3000/auth/callback` to *Redirect URLs*, and set *Site URL* to your real domain.
3. **Authentication → SMTP Settings**: configure a real SMTP provider (Resend, Postmark, SES...). Supabase's built-in
   mailer allows only a few emails per hour and is meant for testing; at that limit new users simply never receive
   their link.

## The shared IFM key and daily capacity

One IFM API key serves every user, and IFM allows **10,000,000 tokens per key per day**, after which it answers
HTTP 429 to everyone until 00:00 UTC. Reasoning models spend a lot of tokens per answer, so this is the capacity
ceiling for the whole app.

What the app does about it:

| Control | Default | Env var |
| --- | --- | --- |
| Tokens one user may use per UTC day | 400,000 | `USER_DAILY_TOKEN_LIMIT` |
| Tokens all users may use per UTC day (stops new work before IFM's hard cap) | 8,000,000 | `GLOBAL_DAILY_TOKEN_BUDGET` |
| Chat requests per user per minute | 20 | `RATE_LIMIT_PER_MINUTE` |
| Chats one user may have answering at once | 3 | `MAX_ACTIVE_RUNS` |

Usage is counted from the token totals IFM reports for each answer and for transcript summaries, and stored in
Postgres (`usage_daily`), so it is correct across several server instances and restarts. A user over their allowance,
or everyone once the global budget is reached, gets a clear message instead of a failed request.

Rough planning: at the default per-user limit, 8M tokens supports about 20 users using their full allowance each day.
To serve more people you have three levers: lower `USER_DAILY_TOKEN_LIMIT`, ask IFM for a higher cap or additional
keys, or move light questions to the cheaper Jais-3 model. Check usage any time with:

```sql
select day, count(*) as users, sum(tokens) as tokens from usage_daily group by day order by day desc limit 7;
```

## Error reporting

Errors are logged as one JSON line each (`level`, `scope`, `message`, `stack`), which any log platform can index.
To also send them to Sentry, set `SENTRY_DSN` (server) and `NEXT_PUBLIC_SENTRY_DSN` (browser) and redeploy. With no DSN
nothing leaves the server. When enabled, only the error message, stack trace and route are sent: cookies, headers, request
bodies, query strings, database values, AI inputs/outputs and local variables are switched off (`src/lib/sentry-options.ts`),
because Sentry's defaults would otherwise include them and this app handles private transcripts.

Pages that crash show a friendly screen with a reference code; the same code is in the server log.

## Chat history

Both sides of every chat turn are saved by the server while it answers, not by the browser, so a closed tab or a dropped
connection cannot lose a message. If the user presses Stop (or closes the tab mid-answer) the partial answer is saved
and marked "stopped".
