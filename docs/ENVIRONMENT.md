# Environment variables

## Local development

Copy `server/.env.example` to `server/.env`, then fill in local PostgreSQL credentials and a random session secret. Do not commit `.env` files. The root `npm run dev` starts the frontend and API; local API requests default to `http://localhost:3000/api`.

| Variable | Local value/purpose |
| --- | --- |
| `NODE_ENV` | `development`; Vercel sets its own runtime value. |
| `PORT` | Local Express listener port; Vercel Functions do not use this listener. |
| `DATABASE_URL` | Local PostgreSQL connection string. |
| `DATABASE_POOL_MAX` | Optional local pool size; default is 10, valid range 1–20. |
| `SESSION_SECRET` | Random secret, at least 32 characters. |
| `SESSION_COOKIE_NAME` | Session cookie name; defaults to `vietstamp.sid`. |
| `RESEND_API_KEY` | Server-only Resend API key; required for account email. |
| `EMAIL_FROM` | Sender address verified with Resend. |
| `APP_URL` | Public frontend origin used to create verification and reset links. |

Storage is optional until configured. `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are used only by the backend Storage client; the service-role key must never use a `VITE_` prefix or be sent to the browser. The client is created on demand, so these values are not needed for local startup or current API features.

Password recovery and email verification send through Resend's server-side API. Set the three email variables above in local, Preview, and Production environments; never use a `VITE_` prefix for the API key. The API reports whether Resend accepted the request, not whether the recipient's mailbox ultimately delivered it. Email requests are limited to 5 per 15 minutes per running server instance.

## Vercel Preview and Production

Enable Vercel system environment variables so the runtime provides `VERCEL=1`. Set the following separately in both **Preview** and **Production** scopes:

- `DATABASE_URL`: use the same **Transaction pooler** connection string in both scopes, copied from the single Supabase project's **Connect** dialog. Supabase recommends transaction mode for serverless functions; it normally uses port `6543`. Keep this value server-side only.
- `DATABASE_POOL_MAX=1`: one client connection per warm Function instance. This is a conservative per-instance cap, not a global cap; Vercel can run multiple instances, so Supabase's pooler and project connection limits still matter.
- `SESSION_SECRET`: a separately generated random value of at least 32 characters for each Vercel environment.
- `SESSION_COOKIE_NAME`: optional; otherwise the application uses `vietstamp.sid`.

Preview and Production intentionally use the **same Supabase Production database**. Preview writes are Production writes. Do not use Preview for destructive testing, schema changes, or seed data. Do not set a `VITE_` prefix on database credentials or session secrets; Vite exposes `VITE_` variables to browser code. `VITE_API_URL` is not required when the API is served on the same Vercel origin.

In deployment, session cookies are `Secure`, `HttpOnly`, and `SameSite=Lax`. The API uses same-origin requests and does not enable cross-origin CORS. Unsafe methods (`POST`, `PUT`, `PATCH`, and `DELETE`) require an `Origin` matching the request origin. Local development additionally allows the Vite origin `http://localhost:5173`. Browser clients meet this requirement automatically; scripts and other non-browser clients must send an explicit trusted `Origin`.

Login and registration are limited to 30 requests per 15 minutes per running server instance. Email requests are limited to 5 per 15 minutes. These limiters use in-memory storage, so they are basic per-instance controls, not globally coordinated Vercel rate limits.

The installed `pg`/Drizzle node-postgres path issues unnamed queries by default, and the repository has no explicit Drizzle `.prepare()` calls. This fits the transaction pooler's prepared-statement limitation as currently used; do not add named prepared queries without re-evaluating the connection mode. This is a source-level assessment only, not a successful Supabase connection test.

The repository does not store or pull Vercel environment values. On 2026-12-25, the shared Supabase Production database was connected for an approved schema and seed operation. Vercel environment values remain managed in the dashboard; the Vercel runtime has not been independently verified. GitHub currently reports a GitHub Pages deployment for `main`.

Do not configure Storage credentials or enable Storage uploads yet: no buckets have been created or verified. See [STORAGE.md](STORAGE.md) for the private-bucket plan.

## Database changes

Deployments build the frontend only; they do not run Drizzle migrations, `db:push`, or seed scripts. Automatic session-table creation is enabled only outside deployment/production; migration `0005_session_store.sql` provisions the `session` table required for Vercel authentication. Migrations `0000`–`0005` were applied to a fresh local test database and the empty Supabase Production database after backup confirmation. The official seed was then imported transactionally: 4 moods, 8 destinations, 8 destination-mood links, 8 quizzes, 80 questions, 320 options, 5 achievements, and 6 community categories. No users, sessions, test/community records, or Storage objects were imported.

Before any Production migration, test the generated migration on local PostgreSQL, verify a current backup and rollback plan, and obtain explicit approval to apply it. Do not point a local migration command at the shared Production URL unless executing that approved procedure.
