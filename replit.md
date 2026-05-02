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
- **Phase 3 — Verification system rewritten with real data**: Deleted mock files. Rewrote `/api/health` to ping the DB live and return per-service status. Rewrote `/verification` page to fetch and display real status, with auto-refresh every 30s.
- **Phase 4-6 — Removed hardcoded data**:
  - `Streaming.tsx`: Quick stats derived from real stream data. Platform list shows `Active`/`Available` based on `stream.platforms` and `stream.rtmpUrl`.
  - `Monetization.tsx` + `subscribe.tsx`: Plans fetched from new `GET /api/stripe/plans` endpoint (single source of truth). "Add Payment Method" wired to `POST /api/stripe/portal`. Banner shown when Stripe is not configured.
  - Stripe webhook + `/api/get-or-create-subscription` derive price→plan mapping dynamically from `SUBSCRIPTION_PLANS` so renaming plans only happens in one place.
- **Phase 7 — CreateShow wired to real form**: Replaced placeholder "Script-to-Stream" tab with the actual `<ShowCreator>` component (creates real shows via `POST /api/shows`). The other 4 tabs (Visual Theme, Scene Flow, Guest Mode, Replay Scripting) are now honest "Coming soon" cards listing planned features instead of fake disabled buttons.
- **Phase 8-9 — 24/7 automation & RTMP simulcast**: Backend returns 501 with explicit `notImplemented()` payloads for `/api/streams/automated/*` and `/api/rtmp/stream-key|live-streams` until an FFmpeg simulcast worker is provisioned. UI (`Automation24_7.tsx`) shows an honest "Coming soon" alert. Real Mux ingest works via `POST /api/streams` with `createMuxStream:true`.
- **StreamingPanel honesty fix**: Removed hardcoded fake `rtmp://streaming.livestudio.ai/live` and `live_123456789` defaults — these now stay empty until the backend returns a real Mux RTMP URL/key. Toast message tells users when MUX_TOKEN_ID/SECRET are missing.
- **StreamingAdvancedOptions Settings tab**: Replaced fake always-on toggles (Multistreaming, Chat Unificado, Transcripciones, DMCA, etc.) with real Mux ingest recommendations + an honest "pending" alert listing what isn't built.
- **Security & Mux contract fixes** (post-architect-review):
  - **CRITICAL IDOR fix**: `/api/rtmp/obs-instructions/:streamId` now requires `requireAuth` and `requireResourceOwner(stream)` — previously any authenticated user could read another user's RTMP credentials.
  - **Mux ingest contract**: `createLiveStream()` now returns `rtmpUrl: 'rtmps://global-live.mux.com:443/app'` (without the embedded stream key) so OBS "Custom" mode (Server + Stream Key as separate fields) works correctly.
  - **OBSInstructions stale-data removal**: deleted hardcoded fallbacks (`rtmp://streaming.livestudio.ai/live`, `xxxxxxxx-...`, `viewer.livestudio.ai/...`); now shows an explicit "no provisionado" alert instead.
  - **StreamingAdvancedOptions** no longer passes `streamId={currentStreamId || 1}` (which would query stream #1 belonging to another user). Renders a "create a stream first" card when no current stream exists.
  - **Type fix**: `StreamingPanel` now passes `currentStreamId={streamId ?? undefined}` to satisfy the prop's `number | undefined` type.
- **Public routes**: `GET /api/health` and `GET /api/stripe/plans` are public so the UI can render before login and during degraded mode.
- **Stripe price configuration**: Optional env vars `STRIPE_PRICE_CREATOR_BASIC`, `STRIPE_PRICE_PRO_STREAMER`, `STRIPE_PRICE_BROADCAST_EMPIRE` map plan IDs to live Stripe price IDs.

## Known Gaps (not yet implemented)

- **2FA / TOTP**: No two-factor authentication exists in the codebase. Replit OIDC handles primary auth; adding app-level 2FA would require new schema, TOTP secret storage, QR enrollment flow, and a verification middleware.
- **FFmpeg simulcast worker**: True multi-platform RTMP relay (YouTube + TikTok + custom) is not implemented. Single-destination ingest works via Mux.
- **24/7 automation scheduler**: Backend stubs return 501. Needs a job scheduler (e.g. node-cron + Mux loop pump).
- **Visual Theme editor, Scene Flow builder, Guest Mode, Replay Scripting**: Surfaced as "Coming soon" tabs in `CreateShow.tsx`.

## Known Issues / Notes

- The Vite HMR WebSocket shows a console warning in Replit's proxied environment — cosmetic only.
- The Neon endpoint for the Replit-provisioned database may go into a disabled state; the app falls back to in-memory storage. Use the Database tab in the Replit UI to re-provision.
