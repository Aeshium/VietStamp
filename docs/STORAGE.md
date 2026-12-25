# Supabase Storage foundation

## Current scope

The backend has a server-only Supabase client, upload validation, metadata persistence, access checks, and signed-read URL helpers. There is no upload route or community upload workflow yet. No Supabase credentials are configured, no bucket has been created, and this code has not connected to Supabase.

The proposed bucket names follow `Prompt2.md`. Create each bucket as **private** when Storage is explicitly configured. Never enable public bucket access for pending content or documents. The service-role key is used only by backend code; never expose it through Vite or send it to the browser.

| Bucket | Accepted content | Initial visibility | Maximum size |
| --- | --- | --- | --- |
| `avatars` | JPEG, PNG, WebP | `pending` | 5 MiB |
| `post-images` | JPEG, PNG, WebP | `pending` | 10 MiB |
| `destination-images` | JPEG, PNG, WebP | `pending` | 10 MiB |
| `documents` | PDF | `private` | 20 MiB |
| `editorial-images` | JPEG, PNG, WebP | `pending` | 10 MiB |

These are conservative application defaults, not settings already applied to a Supabase bucket. Configure the Supabase bucket MIME and size limits to match before enabling uploads.

## Validation and access

The backend detects the file signature from the bytes, compares it with the supplied MIME type, enforces the bucket allowlist and size cap, and generates an owner-scoped UUID object path. The original filename is sanitized and stored only as metadata; it is not used as an object path.

All bucket objects remain private. `storage_assets.visibility` controls application access:

- `private`: owner only; documents remain private and cannot be made public.
- `pending`: owner or a server-authorized moderator.
- `public`: only allowed for non-document buckets after explicit review; the backend issues a time-limited signed URL rather than exposing a public bucket URL.

The authorization helper accepts moderator status only as a server-side decision. There is no moderator role or upload endpoint yet; a future route must derive ownership from the Express session and moderator permission from trusted backend authorization, never from request fields.

The storage service uploads first, then persists metadata in PostgreSQL. If metadata persistence fails, it removes the uploaded object; cleanup failures are surfaced as an `AggregateError`. Account deletion must remove associated Storage objects before deleting their metadata/user.

## Environment and migration

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are optional until the Storage service is used. They are server-only; the service-role key is a secret. The client is created on demand, so the app can continue to start locally without Storage credentials.

The additive `storage_assets` migrations `0001` and `0002` have been applied on local PostgreSQL. Storage service behavior is covered by the test suite, but no real Supabase connection or upload was attempted. The migrations have **not** been applied to Supabase. Review backup and rollback plans and verify the local schema before any Production change; Preview and Production share the same Supabase database. Do not run migrations automatically during deployment.
