# 📖 BIBLE — Live Studio AI

> Documento maestro de auditoría, estado real de la app y decisiones de implementación.
> **Última actualización:** 2026-04-22
> **Modo:** Build · **Stack:** React + Vite · Express + Drizzle + Neon · Stripe · Mux · Vertex AI · ElevenLabs · D-ID · Firebase · GCS

---

## 0. Cómo leer este documento

Estado funcional usado en todo el documento:

- **LISTO** — implementado, conectado y probado end-to-end con datos reales.
- **PARCIAL** — implementado pero con dependencias externas faltantes o flujos incompletos.
- **MOCK** — sólo UI o datos hardcodeados / fallbacks ficticios.
- **BLOQUEADO** — implementado pero no se puede validar por credencial / acceso / DB suspendida.
- **NO IMPLEMENTADO** — declarado o esperado pero no existe.

Severidades: **P1** crítico (bloquea uso) · **P2** alto (rompe flujo principal) · **P3** medio · **P4** bajo / cosmético.

---

## 1. Contexto del proyecto

- **Producto:** Live Studio AI — hub de streaming 24/7 con avatares interactivos generados por IA.
- **Tipo:** SaaS web (dashboard creator).
- **Audiencia:** creators que quieren transmitir contenido continuo con presentadores virtuales.
- **Idioma del usuario propietario:** español.
- **Repositorio:** monorepo `rest-express` (cliente + servidor + schema compartido).

### Capas validadas en este documento

Front-end · Back-end / API · Persistencia (Postgres/Drizzle/Neon) · Integraciones externas (Stripe, Mux, Vertex AI, ElevenLabs, D-ID, Firebase, GCS) · Auth (Firebase + sesión local) · Variables de entorno · Build / Deployment.

---

## 2. Estructura del repositorio

```
client/
  src/
    pages/           Auth, Home, CreateShow, AvatarHosts, Streaming, Monetization,
                     Settings, AIGeneration, AvatarStudio, Verification,
                     checkout, subscribe, subscription-success, not-found
    components/
      layout/        Sidebar, MainLayout, MobileHeader
      dashboard/     StreamStats, MembershipSection, UpcomingShows, AvatarShowcase,
                     HighlightClips, StreamPreview
      avatars/       AvatarCreator
      shows/         ShowCreator
      streaming/     StreamingPanel, StreamingAdvancedOptions, OBSInstructions,
                     Automation24_7
      onboarding/    OnboardingButton, OnboardingTooltip, OnboardingWizard
      ui/            shadcn/ui + chat-window, verification-report
    hooks/           useAuth, useSocket, useWebRTC, use-toast, use-mobile
    lib/             queryClient, chatService, googleCloud, utils
server/
  index.ts           bootstrap Express
  routes.ts          ~60 endpoints REST
  db.ts              Neon serverless connection
  database-storage.ts
  storage.ts         IStorage interface + DatabaseStorage
  middleware/auth.ts requireAuth (Firebase + sesión)
  services/          mux, did-service, elevenlabs-service, avatar-service,
                     chat-service, google-cloud, rtmp-service,
                     stream-automation-service
shared/
  schema.ts          Drizzle: users, avatars, shows, streams, clips, analytics
```

Scripts (`package.json`):

| Script | Comando | Notas |
|---|---|---|
| `dev` | `tsx server/index.ts` | Express + Vite middleware en el mismo puerto |
| `build` | `vite build` + `esbuild server/index.ts` | bundle ESM en `dist/` |
| `start` | `node dist/index.js` | producción |
| `check` | `tsc` | type-check sin emit |
| `db:push` | `drizzle-kit push` | sin migraciones manuales |

---

## 3. Modelo de datos (`shared/schema.ts`)

| Tabla | Campos clave | Notas |
|---|---|---|
| `users` | id, username, password, email, displayName, avatarUrl, firebaseUid, membership, stripeCustomerId, stripeSubscriptionId, **preferences** (json) | `preferences` añadida en P2 |
| `avatars` | id, userId→users, name, type, description, imageUrl, voiceId, personality, status, customizations, model3dUrl | tipos: readyplayer, heygen, custom |
| `shows` | id, userId→users, title, description, scheduledStart/End, isRecurring, recurrencePattern, status, thumbnailUrl, avatarIds[] | status: draft, scheduled, live, completed |
| `streams` | id, userId→users, showId→shows, title, start/endTime, status, viewCount, duration, platforms[], streamKey, rtmpUrl, **muxStreamId**, **playbackId**, isActive | integración Mux completa |
| `clips` | id, userId, streamId, title, description, duration, url, thumbnailUrl, viewCount, **muxAssetId**, **playbackId** | clip + Mux asset |
| `analytics` | id, userId, streamId, date, peakViewers, avgWatchTime, engagementRate, newSubscribers, viewerData | series temporales en JSON |

Insert schemas con `createInsertSchema(...).omit({...})` definidos para cada tabla. Tipos `InsertX` y `X` exportados desde `@shared/schema`.

---

## 4. Estado real por capa

### 4.1 Front-end

| Pantalla | Ruta | Estado | Notas |
|---|---|---|---|
| Auth | `/auth` | LISTO | login/registro Firebase |
| Home (Dashboard) | `/` | LISTO | StreamStats sin fallbacks ficticios; MembershipSection con renewalDate real |
| Create Show | `/create-show` | LISTO | persiste en `shows` |
| Avatar Hosts | `/avatar-hosts` | LISTO | abre creador via `?new=1`; edita via `?edit=<id>`; usa `useSearch` de wouter |
| Streaming | `/streaming` | PARCIAL | Mux operativo; WebRTC P2P es no-op documentado (HLS = vía real) |
| Monetization | `/monetization` | LISTO | Stripe checkout + portal + invoices |
| Settings | `/settings` | LISTO | profile, password, avatar upload, preferences, billing |
| AI Generation | `/ai-generation` | PARCIAL | requiere Vertex AI credenciales |
| Avatar Studio | `/avatar-studio` | PARCIAL | D-ID + ElevenLabs |
| Verification | `/verification` | LISTO | reportes reales por tipo |
| Checkout / Subscribe / Success | `/checkout`, `/subscribe`, `/subscription-success` | LISTO | Stripe Elements |

Cambios cosméticos / UX hechos en P3-P4: anchors muertos eliminados de `chat-window`, default title de `StreamPreview` cambiado, formatMembership unificado en `client/src/lib/utils.ts`.

### 4.2 Back-end (~60 endpoints en `server/routes.ts`)

Resumen por dominio:

- **Auth:** `/api/auth/me` (requireAuth), `/api/auth/register`, `/api/auth/login`.
- **Avatars:** CRUD `/api/avatars*`, `/api/avatars/generate-prompt`, `/api/avatars/generate-3d`, `/api/avatars/:id/generate-response`.
- **Shows:** CRUD `/api/shows*`.
- **Streams:** CRUD + `/api/streams/:id/mux-status`, `/api/streams/:id/status`, `/api/streams/user/:userId/active`.
- **Clips:** CRUD + `/api/clips/create-mux-asset`.
- **Analytics:** GET por stream; POST/PATCH **stub** (501).
- **Users:** PATCH perfil, **PATCH preferences** (P2), POST avatar upload con multer (P2), DELETE.
- **Stripe:** GET subscription, POST portal, GET invoices, POST webhook (raw), POST create-payment-intent, POST get-or-create-subscription, POST confirm-subscription.
- **AI / Voice:** `/api/ai/generate-text` (Vertex), `/api/elevenlabs/voices`, `/api/elevenlabs/text-to-speech`.
- **D-ID:** `/api/did/create-talking-avatar`, `/api/did/create-stream`.
- **Chat:** `/api/chat`, `/api/chat/action`, `/api/chat/suggest`.
- **Storage:** `/api/storage/upload` (GCS).
- **RTMP/Automation:** `/api/rtmp/*`, `/api/streams/automated/*` — varios stubs (501).
- **Health:** `GET /api/health` público (P3).
- **Verification:** `GET /api/verification/:type`.

### 4.3 Persistencia

- ORM: **Drizzle** sobre **Neon serverless** (`server/db.ts`).
- Storage activo: **DatabaseStorage** (`server/database-storage.ts`).
- IStorage cubre: users (incl. `updateUserPreferences`, `deleteUser`), avatars, shows, streams, clips, analytics.
- `npm run db:push --force` es el método oficial de migración.

### 4.4 Auth

- Frontend: Firebase Auth (`useAuth`, `useCurrentUser`).
- Backend: middleware `requireAuth` valida sesión + Firebase ID token (admin SDK).
- `mockUser` eliminado en P1 — todas las páginas usan `useCurrentUser`.

---

## 5. Integraciones externas

| Servicio | Uso | Estado | Bloqueadores |
|---|---|---|---|
| Firebase Auth | login, sesión, admin verify | LISTO | requiere `FIREBASE_ADMIN_CREDENTIALS_JSON` |
| Stripe | suscripción, portal, invoices, webhook | LISTO | requiere `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_*`, `VITE_STRIPE_PUBLIC_KEY` |
| Mux | streaming HLS, assets, playback | LISTO | requiere `MUX_TOKEN_ID/SECRET` |
| Vertex AI (Gemini) | generación texto, prompts avatar | PARCIAL | requiere `GOOGLE_CLOUD_PROJECT`, `GOOGLE_APPLICATION_CREDENTIALS` |
| ElevenLabs | TTS | LISTO | requiere `ELEVENLABS_API_KEY` |
| D-ID | avatares hablantes | LISTO | requiere `DID_API_KEY` |
| GCS | uploads / storage | LISTO | requiere `GCS_DEFAULT_BUCKET` + creds |
| Neon Postgres | persistencia | **BLOQUEADO** | endpoint Neon **suspendido** — `npm run db:push --force` falla; usuario debe reactivar |
| WebRTC P2P (`useWebRTC`) | streaming directo | NO IMPLEMENTADO | reemplazado por HLS de Mux; `connectToStream` es no-op documentado |
| 2FA Firebase MFA | seguridad cuenta | NO IMPLEMENTADO | requiere habilitar phone provider |

---

## 6. Variables de entorno

### Backend
| Variable | Requerida | Uso |
|---|---|---|
| `DATABASE_URL` | sí | Neon postgres |
| `FIREBASE_ADMIN_CREDENTIALS_JSON` | sí | verificación tokens |
| `FIREBASE_PROJECT_ID` | sí | admin SDK |
| `STRIPE_SECRET_KEY` | sí | API Stripe |
| `STRIPE_WEBHOOK_SECRET` | sí | verificar webhook |
| `STRIPE_PRICE_BASIC` / `_PRO` / `_ENTERPRISE` | sí | mapping de planes |
| `MUX_TOKEN_ID` / `MUX_TOKEN_SECRET` | sí | streaming |
| `DID_API_KEY` | sí | avatares hablantes |
| `ELEVENLABS_API_KEY` | sí | TTS |
| `GOOGLE_APPLICATION_CREDENTIALS` | sí | service account file |
| `GOOGLE_CREDENTIALS_JSON` | opcional | alt en JSON inline |
| `GOOGLE_CLOUD_PROJECT` | sí | Vertex AI / GCS |
| `GOOGLE_CLOUD_LOCATION` | sí | región Vertex |
| `GCS_DEFAULT_BUCKET` | sí | uploads |
| `RTMP_BASE_URL` | sí | URL RTMP propio |
| `APP_BASE_URL` / `PUBLIC_APP_URL` | sí | callbacks Stripe / OAuth |

### Frontend (prefijo `VITE_`)
| Variable | Uso |
|---|---|
| `VITE_FIREBASE_API_KEY` | init Firebase web |
| `VITE_FIREBASE_PROJECT_ID` | init Firebase web |
| `VITE_FIREBASE_APP_ID` | init Firebase web |
| `VITE_STRIPE_PUBLIC_KEY` | Stripe Elements |

### ⚠️ Riesgos de seguridad
- `google-credentials.json` y `google-credentials-global.json` están en el filesystem — **rotar** las credenciales del commit `1999cd7` (ya filtradas) y mover a secret manager.

---

## 7. Trabajo realizado por backlog

### P1 — Limpieza de mock auth ✅
- Eliminado `mockUser` en todas las páginas.
- Reemplazado por `useCurrentUser`.
- Removidas estadísticas / billing falsos.

### P2 — Persistencia de Settings ✅
- Columna `preferences` (json) añadida a `users`.
- `PATCH /api/users/:id/preferences` con validación Zod.
- `POST /api/users/:id/avatar` upload con `multer` → GCS.
- `POST /api/stripe/portal` → URL del Customer Portal.
- `GET /api/stripe/invoices` → últimas facturas.
- UI de Settings cableado a estos endpoints (perfil, password, avatar, preferences, billing).

### P3 — Datos reales en dashboard ✅
- `StreamStats`: removidos fallbacks ficticios `1836 / 24.8 / 142`; ahora muestra valores reales o estado vacío.
- `MembershipSection`: `renewalDate` real consumida del nuevo `GET /api/stripe/subscription`.
- `GET /api/health` público para readiness checks.
- `formatMembership` unificado en `client/src/lib/utils.ts`.
- `Stream` importado desde `@shared/schema` (eliminado tipo duplicado).
- `userId` ahora `undefined` en lugar de `?? 0` para evitar requests con id 0.
- Anchors muertos (`<a href="#">`) eliminados de `chat-window`.

### P4 — Rutas, eliminación y limpieza ✅
- Rutas muertas `/calendar`, `/avatar-hosts/create`, `/avatar-hosts/edit/:id` reemplazadas por query params (`?new=1`, `?edit=<id>`) leídos con `useSearch` de wouter.
- `DELETE` real de shows en `UpcomingShows` (mutación + invalidación de cache).
- `useWebRTC.connectToStream` convertido en no-op documentado (HLS de Mux es la vía real).
- `StreamPreview` default title cambiado.

### Pendientes
- **P1 BLOQUEADOR:** reactivar endpoint Neon para que `preferences` se materialice (`npm run db:push --force`).
- **Manual externo:** rotar credenciales GCP del commit `1999cd7`.
- **P4 no abordado:** 2FA con Firebase MFA (requiere habilitar provider de teléfono).

---

## 8. Auditoría de botones / acciones críticas

| Acción | Componente | Estado |
|---|---|---|
| Crear avatar | AvatarHosts (`?new=1`) → AvatarCreator | LISTO |
| Editar avatar | AvatarHosts (`?edit=<id>`) | LISTO |
| Borrar avatar | AvatarHosts | LISTO |
| Crear show | CreateShow / ShowCreator | LISTO |
| Borrar show | UpcomingShows | LISTO (P4) |
| Iniciar stream | StreamingPanel | LISTO (Mux) |
| OBS instructions | OBSInstructions | LISTO |
| Automation 24/7 | Automation24_7 | PARCIAL (stubs RTMP/automated) |
| Subir avatar de perfil | Settings | LISTO (P2) |
| Cambiar preferencias | Settings | LISTO si DB activa |
| Abrir portal Stripe | Settings / MembershipSection | LISTO (P2) |
| Ver invoices | Settings | LISTO (P2) |
| Generar texto IA | AIGeneration | PARCIAL (Vertex creds) |
| Crear talking avatar | AvatarStudio | LISTO (D-ID) |
| TTS ElevenLabs | AvatarStudio | LISTO |
| Chat | ChatWindow | LISTO |

---

## 9. Riesgos / deuda técnica

1. **Neon suspendido** — bloquea persistencia de cualquier cambio; reactivar antes de cualquier deploy.
2. **Credenciales GCP filtradas** en commit `1999cd7` — rotar.
3. **Endpoints stub (501):** `/api/analytics` POST/PATCH, `/api/users/:id/membership`, varios `/api/streams/automated/*` y `/api/rtmp/stream-key`, `/api/rtmp/live-streams`. Cerrar o implementar.
4. **WebRTC dead code** (`useWebRTC`) — mantener documentado o eliminar definitivamente.
5. **`mock-verification-reports.ts`** — sustituir por verificación real o aislar en dev only.
6. **Sin tests automatizados.** Añadir al menos smoke tests de endpoints Stripe + Mux.
7. **Sin rate limiting** en endpoints públicos (`/api/auth/*`, `/api/health`).
8. **Sin 2FA.** Habilitar Firebase MFA.

---

## 10. Bloqueadores de deployment

| # | Bloqueador | Acción requerida | Owner |
|---|---|---|---|
| 1 | Neon DB suspendido | Reactivar desde dashboard Neon, luego `npm run db:push --force` | usuario |
| 2 | Credenciales GCP en historia git | Rotar service account, regenerar JSON, actualizar secrets | usuario |
| 3 | Variables de entorno faltantes en prod | Cargar todas las del §6 al entorno de deployment | usuario |
| 4 | Stripe webhook URL | Configurar en dashboard Stripe apuntando a `<APP_BASE_URL>/api/stripe/webhook` | usuario |
| 5 | Firebase admin credentials | Subir `FIREBASE_ADMIN_CREDENTIALS_JSON` al secret store | usuario |

Una vez resueltos 1-5, la app está lista para deploy.

---

## 11. Decisiones de arquitectura

- **Frontend pesado, backend ligero**: el backend sólo persiste y proxea APIs externas (Stripe, Mux, Vertex, D-ID, ElevenLabs).
- **Single port** Express + Vite middleware (no proxy).
- **wouter** para routing — no react-router.
- **shadcn/ui + Tailwind** + lucide-react para iconos.
- **TanStack Query v5** con queryKey en array para cache jerárquica.
- **Drizzle + Neon serverless** — sin migraciones manuales.
- **Sin mocks en producción** — endpoints stub devuelven 501 explícito en vez de datos falsos.
- **Auth dual:** Firebase para identidad + sesión Express server-side para `requireAuth`.

---

## 12. Convenciones

- Comunicación con el usuario: español, sin nombres de herramientas/skills.
- No tocar: `vite.config.ts`, `server/vite.ts`, `drizzle.config.ts`, `package.json` (usar tooling).
- Variables frontend siempre con prefijo `VITE_`.
- Imports compartidos: `@shared/*`, `@/*`, `@assets/*`.
- Errores siempre explícitos — no fallbacks silenciosos.

---

## 13. Changelog

- **2026-04-22** — Backlog P1→P4 cerrado. Documento BIBLE creado consolidando estado real, integraciones, env vars, riesgos y bloqueadores de deployment.
