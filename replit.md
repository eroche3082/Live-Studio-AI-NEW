# Live Studio AI

A 24/7 AI-powered broadcasting SaaS built with React + Express + Drizzle ORM.

## Architecture

- **Frontend**: React + Vite, served by Express in development (port 5000)
- **Backend**: Express (Node.js), TypeScript via `tsx`
- **Database**: PostgreSQL via Drizzle ORM (node-postgres driver)
- **Auth**: Replit OIDC Auth (replaced Firebase)
- **Sessions**: express-session backed by PostgreSQL (falls back to in-memory store if DB unavailable)

## Key Files

| File | Purpose |
|------|---------|
| `server/index.ts` | Express entry point, startup sequence |
| `server/replitAuth.ts` | Replit OIDC login/callback/logout/session |
| `server/middleware/auth.ts` | `requireAuth` middleware for protected routes |
| `server/db.ts` | Database connection (pg Pool + Drizzle) |
| `server/storage.ts` | Storage abstraction (DatabaseStorage or MemStorage fallback) |
| `server/routes.ts` | All API routes |
| `shared/schema.ts` | Drizzle schema (users, avatars, shows, streams, clips, analytics) |
| `client/src/hooks/useAuth.ts` | `useCurrentUser`, `useRequireAuth` hooks |
| `client/src/pages/Auth.tsx` | Login page (redirects to Replit OIDC) |

## Auth Flow

1. User clicks "Log in" → redirected to `/api/auth/login`
2. Server initiates PKCE flow with Replit OIDC (`https://replit.com/oidc`)
3. Replit redirects back to `/api/auth/callback`
4. Server exchanges code for tokens, upserts user in DB, sets session cookie
5. Client queries `/api/auth/me` to get current user

## Database

- Uses Replit-provisioned PostgreSQL (PG* env vars preferred over DATABASE_URL)
- If DB is unavailable, falls back to in-memory MemStorage (data resets on restart)
- Run `npm run db:push` to push schema changes
- `runMigrations()` runs automatically on startup

## Environment Variables / Secrets

### Set by Replit (auto-managed)
- `DATABASE_URL`, `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`
- `REPL_ID`, `REPLIT_DOMAINS`, `REPLIT_DEV_DOMAIN`
- `SESSION_SECRET`

### Optional (enable features)
- `STRIPE_SECRET_KEY` — payment processing
- `STRIPE_WEBHOOK_SECRET` — Stripe webhook verification
- `VITE_STRIPE_PUBLIC_KEY` — client-side Stripe (already set)
- `MUX_TOKEN_ID` + `MUX_TOKEN_SECRET` — video streaming
- `ELEVEN_LABS_API_KEY` — voice synthesis (already set as `ELEVEN_LABS_API_KEY`)
- `DID_API_KEY` — AI avatar video
- `GOOGLE_CREDENTIALS` — Google Cloud services

## Development

```bash
npm run dev       # Start dev server on port 5000
npm run build     # Build for production
npm run start     # Run production build
npm run db:push   # Push schema changes to DB
```

## Recent Changes (2026-05-02)

- **Phase 2 — Firebase removal**: Deleted `client/src/lib/firebase.ts`, removed all Firebase imports/refs from `useAuth`, schema, storage, and routes. Uninstalled `firebase` and `firebase-admin`. Migration drops legacy `firebase_uid` column.
- **Phase 3 — Verification system rewritten with real data**: Deleted mock files (`mock-verification-reports.ts`, `verification-report.tsx`, `verification-reports-display.tsx`). Rewrote `/api/health` to ping the DB live and return per-service status (`{id, label, ok, required, hint}`). Rewrote `/verification` page to fetch and display real status, with auto-refresh every 30s.
- **Phase 4-6 — Removed hardcoded data**:
  - `Streaming.tsx`: Quick stats now derived from real stream data (total time, peak/avg viewers). Platform list shows `Active`/`Available` based on `stream.platforms` and `stream.rtmpUrl` instead of fake "connected" flags.
  - `Monetization.tsx`: Plans now fetched from new `GET /api/stripe/plans` endpoint (single source of truth, plan IDs match `users.membership` enum). "Add Payment Method" button wired to `POST /api/stripe/portal`. Banner shown when Stripe is not configured.
- **Public routes**: `GET /api/health` and `GET /api/stripe/plans` are public so the UI can render before login and during degraded mode.
- **Stripe price configuration**: New optional env vars `STRIPE_PRICE_CREATOR_BASIC`, `STRIPE_PRICE_PRO_STREAMER`, `STRIPE_PRICE_BROADCAST_EMPIRE` map plan IDs to live Stripe price IDs.

## Known Issues / Notes

- The Vite HMR WebSocket shows a console warning in Replit's proxied environment — this is cosmetic and doesn't affect the app
- The Neon endpoint for the Replit-provisioned database may occasionally go into a disabled state; the app gracefully falls back to in-memory storage in this case. To fix, use the Database tab in the Replit UI to reset/re-provision the database
