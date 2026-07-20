# AGENTS.md

## Cursor Cloud specific instructions

This is `vintive_adminweb`: a single Next.js 16 (App Router) + React 19 + TypeScript web app
(Korean-language admin/e-commerce console for Instagram live-auction sellers). Package manager is
**npm** (`package-lock.json`). Node 20+ is required; the VM uses Node 22. There is a bundled Chrome
extension in `extensions/vintive-ig-link/` (Manifest V3, no build step, loaded unpacked) — optional,
only for the Instagram-linking feature.

Standard commands live in `package.json`: `npm run dev`, `npm run build`, `npm run start`,
`npm run lint`. There is **no test framework** configured (no `npm test`).

### Supabase is required to run the app

The app boots a Supabase client at import time (`src/lib/supabase.ts`) using
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`; without them the client throws.
These live in `.env.local` (gitignored). Two ways to provide a backend:

1. Preferred: point at a real hosted Supabase project by setting the env vars (add them as secrets /
   in `.env.local`). Optional vars: `SUPABASE_SERVICE_ROLE_KEY`, `INSTAGRAM_LINK_SECRET`
   (only used by `/api/instagram/*`).
2. Local fallback (no secrets needed) — used to set up this environment:
   - Start the local stack (Docker + Supabase CLI are preinstalled on the VM):
     `supabase start` (run from repo root; takes ~1-2 min the first time; the Docker daemon must be
     running — `sudo dockerd` if `docker ps` fails, and `sudo chmod 666 /var/run/docker.sock`).
   - Apply the dev schema (idempotent): `docker exec -i supabase_db_workspace psql -U postgres -d postgres < supabase/migrations/00000000000000_init_dev_schema.sql`
     (or `supabase db reset` to recreate from migrations).
   - Create `.env.local` with the local defaults:
     ```
     NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
     NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key printed by `supabase start` / `supabase status`>
     SUPABASE_SERVICE_ROLE_KEY=<service_role key from `supabase status`>
     INSTAGRAM_LINK_SECRET=<any 32-byte hex, e.g. `openssl rand -hex 32`>
     ```
   - Supabase Studio: http://127.0.0.1:54323. Confirmation emails are disabled locally, so
     email signup returns a session immediately (auto-login).

### Notes

- The dev-only schema in `supabase/migrations/` is a minimal reconstruction (the real column set
  lives in the production Supabase project, not in this repo). It covers `profiles`, `product_slots`,
  and `orders` plus a `product-images` storage bucket and a signup trigger that seeds `profiles`.
- `npm run lint` currently reports pre-existing errors/warnings in app code (`no-explicit-any`,
  `no-img-element`); these are not from environment setup.
- After signup the app redirects to `/admin`; the customer checkout pages are `/pay/[id]` and
  `/pay/success`.
