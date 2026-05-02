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

## Known Issues / Notes

- The Vite HMR WebSocket shows a console warning in Replit's proxied environment — this is cosmetic and doesn't affect the app
- The Neon endpoint for the Replit-provisioned database may occasionally go into a disabled state; the app gracefully falls back to in-memory storage in this case. To fix, use the Database tab in the Replit UI to reset/re-provision the database
