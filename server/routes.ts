import express, { type Express, type Request, type Response } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { z } from "zod";
import { insertUserSchema, insertAvatarSchema, insertShowSchema, insertStreamSchema, insertClipSchema, userPreferencesSchema } from "@shared/schema";
import multer from "multer";
import Stripe from "stripe";
import { chatService, type ChatMessage } from "./services/chat-service";
import { requireAuth } from "./middleware/auth";

// RTMP / 24-7 automation: real implementation is delegated to Mux for ingest/playback.
// True multi-platform RTMP relay (YouTube + TikTok simulcast) requires an FFmpeg
// worker which is not yet provisioned in this environment.
function notImplemented(feature: string) {
  return {
    error: 'NOT_IMPLEMENTED',
    feature,
    message:
      'Real RTMP/24-7 relay is not implemented in this environment. ' +
      'Use the Mux integration (POST /api/streams with createMuxStream:true) for ingest, ' +
      'and configure an FFmpeg simulcast worker for multi-platform delivery.',
  };
}

if (!process.env.STRIPE_SECRET_KEY) {
  console.warn('Missing Stripe secret key. Stripe payment features will not work.');
}

const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2023-10-16" })
  : null;

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  // WebSocket connection handling
  wss.on('connection', (ws: WebSocket) => {
    ws.on('message', (message: string) => {
      try {
        const data = JSON.parse(message);
        
        // Broadcast relevant messages to all connected clients
        if (data.type === 'stream_update' || data.type === 'chat_message') {
          wss.clients.forEach(client => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
              client.send(JSON.stringify(data));
            }
          });
        }
      } catch (e) {
        console.error('Error parsing WebSocket message:', e);
      }
    });
    
    // Send initial status on connect
    ws.send(JSON.stringify({ type: 'connection_established' }));
  });

  // ===== Health check =====
  app.get('/api/health', async (_req, res) => {
    let dbStatus: 'ok' | 'down' | 'not_configured' = 'not_configured';
    if (process.env.DATABASE_URL || process.env.PGHOST) {
      try {
        const { pool } = await import('./db');
        await pool.query('SELECT 1');
        dbStatus = 'ok';
      } catch {
        dbStatus = 'down';
      }
    }
    const services = [
      { id: 'replitAuth', label: 'Replit Auth (OIDC)', ok: !!process.env.REPL_ID, required: true,
        hint: !process.env.REPL_ID ? 'Falta variable REPL_ID' : undefined },
      { id: 'session', label: 'Session secret', ok: !!process.env.SESSION_SECRET, required: true,
        hint: !process.env.SESSION_SECRET ? 'Falta SESSION_SECRET' : undefined },
      { id: 'database', label: 'PostgreSQL', ok: dbStatus === 'ok', required: true,
        hint: dbStatus === 'down' ? 'Endpoint deshabilitado o inaccesible — usando MemStorage' :
              dbStatus === 'not_configured' ? 'Falta DATABASE_URL/PG*' : undefined },
      { id: 'stripe', label: 'Stripe (pagos)', ok: !!stripe, required: false,
        hint: !stripe ? 'Falta STRIPE_SECRET_KEY' : undefined },
      { id: 'stripeWebhook', label: 'Stripe Webhook', ok: !!process.env.STRIPE_WEBHOOK_SECRET, required: false,
        hint: !process.env.STRIPE_WEBHOOK_SECRET ? 'Falta STRIPE_WEBHOOK_SECRET' : undefined },
      { id: 'mux', label: 'Mux (streaming)', ok: !!(process.env.MUX_TOKEN_ID && process.env.MUX_TOKEN_SECRET), required: false,
        hint: !(process.env.MUX_TOKEN_ID && process.env.MUX_TOKEN_SECRET) ? 'Faltan MUX_TOKEN_ID y MUX_TOKEN_SECRET' : undefined },
      { id: 'elevenlabs', label: 'ElevenLabs (TTS)', ok: !!(process.env.ELEVENLABS_API_KEY || process.env.ELEVEN_LABS_API_KEY), required: false,
        hint: !(process.env.ELEVENLABS_API_KEY || process.env.ELEVEN_LABS_API_KEY) ? 'Falta ELEVEN_LABS_API_KEY' : undefined },
      { id: 'did', label: 'D-ID (avatares parlantes)', ok: !!process.env.DID_API_KEY, required: false,
        hint: !process.env.DID_API_KEY ? 'Falta DID_API_KEY' : undefined },
      { id: 'googleCloud', label: 'Google Cloud (AI)', ok: !!(process.env.GOOGLE_CREDENTIALS_JSON || process.env.GOOGLE_APPLICATION_CREDENTIALS), required: false,
        hint: !(process.env.GOOGLE_CREDENTIALS_JSON || process.env.GOOGLE_APPLICATION_CREDENTIALS) ? 'Faltan credenciales Google' : undefined },
    ];
    const requiredOk = services.filter(s => s.required).every(s => s.ok);
    const optionalOk = services.filter(s => !s.required).filter(s => s.ok).length;
    const optionalTotal = services.filter(s => !s.required).length;
    res.json({
      status: requiredOk ? 'ok' : 'degraded',
      uptime: process.uptime(),
      services,
      summary: {
        requiredOk,
        optionalConfigured: optionalOk,
        optionalTotal,
      },
    });
  });

  // ===== Subscription plans (single source of truth) =====
  // Returned by GET /api/stripe/plans. When Stripe is configured, the priceId fields
  // map to live Stripe prices. When Stripe is not configured, the endpoint still
  // returns the catalog so the UI can render plans (Subscribe buttons will fail
  // gracefully until STRIPE_SECRET_KEY is set).
  const SUBSCRIPTION_PLANS = [
    {
      id: 'creator_basic',
      name: 'Creator Basic',
      price: 9.99,
      currency: 'usd',
      interval: 'month',
      stripePriceId: process.env.STRIPE_PRICE_CREATOR_BASIC || null,
      recommended: false,
      features: [
        '3 AI avatars',
        'Up to a 4-hour daily stream',
        'Basic customization options',
        '720p streaming quality',
      ],
    },
    {
      id: 'pro_streamer',
      name: 'Pro Streamer',
      price: 29.99,
      currency: 'usd',
      interval: 'month',
      stripePriceId: process.env.STRIPE_PRICE_PRO_STREAMER || null,
      recommended: true,
      features: [
        '10 AI avatars',
        '24/7 unlimited streaming',
        'Advanced avatar customization',
        '1080p streaming quality',
        'Custom RTMP endpoints',
        'Basic analytics',
      ],
    },
    {
      id: 'broadcast_empire',
      name: 'Broadcast Empire',
      price: 99.99,
      currency: 'usd',
      interval: 'month',
      stripePriceId: process.env.STRIPE_PRICE_BROADCAST_EMPIRE || null,
      recommended: false,
      features: [
        'Unlimited AI avatars',
        'Multi-channel streaming',
        'Premium avatar customization',
        '4K streaming quality',
        'API access',
        'Advanced analytics',
        'Priority support',
      ],
    },
  ];
  app.get('/api/stripe/plans', (_req, res) => {
    res.json({
      plans: SUBSCRIPTION_PLANS,
      stripeConfigured: !!stripe,
    });
  });

  // ===== Auth middleware =====
  // Public endpoints: Stripe webhook, health check, auth routes
  // Everything else under /api/* requires a valid session.
  const PUBLIC_ROUTES = new Set([
    'POST /auth/register',
    'POST /auth/login',
    'POST /stripe/webhook',
    'GET /health',
    'GET /stripe/plans',
    'GET /auth/login',
    'GET /auth/callback',
    'GET /auth/logout',
    'GET /auth/user',
  ]);
  app.use('/api', (req, res, next) => {
    const key = `${req.method} ${req.path}`;
    if (PUBLIC_ROUTES.has(key)) return next();
    return requireAuth(req, res, next);
  });

  // Returns the currently authenticated user (creates one in DB on first call)
  app.get('/api/auth/me', requireAuth, (req, res) => {
    if (!req.user) return res.status(401).json({ message: 'Not authenticated' });
    const { password, ...safe } = req.user as any;
    res.json(safe);
  });

  // ===== Authorization helpers =====
  // Verify the authenticated user matches the :userId route param.
  function requireSelf(req: Request, res: Response, paramName = 'userId'): number | null {
    const target = parseInt((req.params as any)[paramName]);
    if (!Number.isFinite(target)) {
      res.status(400).json({ message: `Invalid ${paramName}` });
      return null;
    }
    if (!req.user || req.user.id !== target) {
      res.status(403).json({ message: 'Forbidden' });
      return null;
    }
    return target;
  }
  // Verify the authenticated user owns the resource (resource.userId === req.user.id).
  function requireResourceOwner(req: Request, res: Response, resource: { userId?: number | null } | undefined): boolean {
    if (!resource) {
      res.status(404).json({ message: 'Not found' });
      return false;
    }
    if (!req.user || resource.userId !== req.user.id) {
      res.status(403).json({ message: 'Forbidden' });
      return false;
    }
    return true;
  }

  // User routes
  app.post('/api/auth/register', async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const existingUser = await storage.getUserByUsername(userData.username);
      
      if (existingUser) {
        return res.status(400).json({ message: 'Username already exists' });
      }
      
      const user = await storage.createUser(userData);
      res.status(201).json({ id: user.id, username: user.username, email: user.email });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid user data', errors: error.errors });
      }
      res.status(500).json({ message: 'Error creating user' });
    }
  });
  
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { username, password } = req.body;
      const user = await storage.getUserByUsername(username);
      
      if (!user || user.password !== password) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }
      
      // In a real app, you would use sessions or JWT tokens
      res.json({ 
        id: user.id, 
        username: user.username, 
        email: user.email,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        membership: user.membership
      });
    } catch (error) {
      res.status(500).json({ message: 'Error logging in' });
    }
  });
  
  // Avatar routes
  app.post('/api/avatars', async (req, res) => {
    try {
      const avatarData = insertAvatarSchema.parse({ ...req.body, userId: req.user!.id });
      const avatar = await storage.createAvatar(avatarData);
      res.status(201).json(avatar);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid avatar data', errors: error.errors });
      }
      res.status(500).json({ message: 'Error creating avatar' });
    }
  });
  
  app.get('/api/avatars/user/:userId', async (req, res) => {
    try {
      const userId = requireSelf(req, res);
      if (userId === null) return;
      const avatars = await storage.getAvatarsByUserId(userId);
      res.json(avatars);
    } catch (error) {
      res.status(500).json({ message: 'Error fetching avatars' });
    }
  });
  
  app.patch('/api/avatars/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const existing = await storage.getAvatar(id);
      if (!requireResourceOwner(req, res, existing)) return;
      const { userId: _ignored, ...avatarData } = req.body || {};
      const avatar = await storage.updateAvatar(id, avatarData);
      res.json(avatar);
    } catch (error) {
      res.status(500).json({ message: 'Error updating avatar' });
    }
  });
  
  app.delete('/api/avatars/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const existing = await storage.getAvatar(id);
      if (!requireResourceOwner(req, res, existing)) return;
      await storage.deleteAvatar(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: 'Error deleting avatar' });
    }
  });
  
  // Show routes
  app.post('/api/shows', async (req, res) => {
    try {
      const showData = insertShowSchema.parse({ ...req.body, userId: req.user!.id });
      const show = await storage.createShow(showData);
      res.status(201).json(show);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid show data', errors: error.errors });
      }
      res.status(500).json({ message: 'Error creating show' });
    }
  });
  
  app.get('/api/shows/user/:userId', async (req, res) => {
    try {
      const userId = requireSelf(req, res);
      if (userId === null) return;
      const shows = await storage.getShowsByUserId(userId);
      res.json(shows);
    } catch (error) {
      res.status(500).json({ message: 'Error fetching shows' });
    }
  });
  
  app.patch('/api/shows/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const existing = await storage.getShow(id);
      if (!requireResourceOwner(req, res, existing)) return;
      const { userId: _ignored, ...showData } = req.body || {};
      const show = await storage.updateShow(id, showData);
      res.json(show);
    } catch (error) {
      res.status(500).json({ message: 'Error updating show' });
    }
  });
  
  app.delete('/api/shows/:id', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const existing = await storage.getShow(id);
      if (!requireResourceOwner(req, res, existing)) return;
      await storage.deleteShow(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: 'Error deleting show' });
    }
  });
  
  // Stream routes
  app.post('/api/streams', async (req, res) => {
    try {
      // Check if we need to create a MUX live stream
      const streamData = insertStreamSchema.parse({ ...req.body, userId: req.user!.id });
      let muxStreamData = null;
      
      if (req.body.createMuxStream) {
        try {
          const muxService = await import('./services/mux').then(m => m.default);
          muxStreamData = await muxService.createLiveStream(streamData.title);
          
          // Add MUX data to the stream record
          streamData.muxStreamId = muxStreamData.id;
          streamData.playbackId = muxStreamData.playbackId;
          streamData.streamKey = muxStreamData.streamKey;
          streamData.rtmpUrl = muxStreamData.rtmpUrl;
        } catch (muxError) {
          console.error('Failed to create MUX stream:', muxError);
          // Continue without MUX stream if it fails
        }
      }
      
      const stream = await storage.createStream(streamData);
      
      // Notify all clients via WebSocket that a new stream has started
      wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'stream_started',
            streamId: stream.id,
            title: stream.title,
            hasMuxStream: !!muxStreamData
          }));
        }
      });
      
      res.status(201).json(stream);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid stream data', errors: error.errors });
      }
      res.status(500).json({ message: 'Error creating stream' });
    }
  });
  
  app.get('/api/streams/user/:userId', async (req, res) => {
    try {
      const userId = requireSelf(req, res);
      if (userId === null) return;
      const streams = await storage.getStreamsByUserId(userId);
      res.json(streams);
    } catch (error) {
      res.status(500).json({ message: 'Error fetching streams' });
    }
  });
  
  app.get('/api/streams/:id/mux-status', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const stream = await storage.getStream(id);
      if (!requireResourceOwner(req, res, stream)) return;
      
      if (!stream!.muxStreamId) {
        return res.status(400).json({ message: 'Stream does not have an associated MUX stream' });
      }
      
      try {
        const muxService = await import('./services/mux').then(m => m.default);
        const isActive = await muxService.isStreamActive(stream.muxStreamId);
        const streamDetails = await muxService.getLiveStream(stream.muxStreamId);
        
        return res.json({
          id: stream.id,
          isActive,
          muxStatus: streamDetails.status,
          playbackUrl: streamDetails.playbackId ? 
            muxService.getStreamPlaybackUrl(streamDetails.playbackId) : null
        });
      } catch (muxError) {
        console.error('Failed to check MUX stream status:', muxError);
        return res.status(500).json({ message: 'Error checking MUX stream status' });
      }
    } catch (error) {
      res.status(500).json({ message: 'Error fetching stream' });
    }
  });
  
  app.patch('/api/streams/:id/status', async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status } = req.body;
      
      if (!['scheduled', 'live', 'ended'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status value' });
      }
      
      const existing = await storage.getStream(id);
      if (!requireResourceOwner(req, res, existing)) return;
      const stream = await storage.updateStreamStatus(id, status);
      
      // Notify all clients via WebSocket of the status change
      wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'stream_status_changed',
            streamId: stream.id,
            status: stream.status
          }));
        }
      });
      
      res.json(stream);
    } catch (error) {
      res.status(500).json({ message: 'Error updating stream status' });
    }
  });
  
  // Clip routes
  app.post('/api/clips', async (req, res) => {
    try {
      const clipData = insertClipSchema.parse({ ...req.body, userId: req.user!.id });
      
      // If MUX asset ID is provided, get asset details and update URL
      if (req.body.muxAssetId) {
        try {
          const muxService = await import('./services/mux').then(m => m.default);
          const assetDetails = await muxService.getAsset(req.body.muxAssetId);
          
          if (assetDetails && assetDetails.playbackId) {
            clipData.playbackId = assetDetails.playbackId;
            clipData.url = muxService.getAssetPlaybackUrl(assetDetails.playbackId);
          }
        } catch (muxError) {
          console.error('Failed to get MUX asset details:', muxError);
          // Continue with provided URL if MUX fails
        }
      }
      
      const clip = await storage.createClip(clipData);
      res.status(201).json(clip);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid clip data', errors: error.errors });
      }
      res.status(500).json({ message: 'Error creating clip' });
    }
  });
  
  app.get('/api/clips/user/:userId', async (req, res) => {
    try {
      const userId = requireSelf(req, res);
      if (userId === null) return;
      const clips = await storage.getClipsByUserId(userId);
      res.json(clips);
    } catch (error) {
      res.status(500).json({ message: 'Error fetching clips' });
    }
  });
  
  app.get('/api/clips/stream/:streamId', async (req, res) => {
    try {
      const streamId = parseInt(req.params.streamId);
      const stream = await storage.getStream(streamId);
      if (!requireResourceOwner(req, res, stream)) return;
      const clips = await storage.getClipsByStreamId(streamId);
      res.json(clips);
    } catch (error) {
      res.status(500).json({ message: 'Error fetching clips' });
    }
  });
  
  app.post('/api/clips/create-mux-asset', async (req, res) => {
    try {
      const { videoUrl, name } = req.body;
      
      if (!videoUrl) {
        return res.status(400).json({ message: 'Video URL is required' });
      }
      
      // Create MUX asset
      try {
        const muxService = await import('./services/mux').then(m => m.default);
        const assetDetails = await muxService.createAsset(videoUrl, name || 'Uploaded Clip');
        
        return res.status(201).json({
          muxAssetId: assetDetails.id,
          playbackId: assetDetails.playbackId,
          status: assetDetails.status,
          playbackUrl: assetDetails.playbackId ? 
            muxService.getAssetPlaybackUrl(assetDetails.playbackId) : null
        });
      } catch (muxError) {
        console.error('Failed to create MUX asset:', muxError);
        return res.status(500).json({ message: 'Error creating MUX asset' });
      }
    } catch (error) {
      res.status(500).json({ message: 'Error processing request' });
    }
  });
  
  // Analytics routes
  app.get('/api/analytics/stream/:streamId', async (req, res) => {
    try {
      const streamId = parseInt(req.params.streamId);
      const analytics = await storage.getAnalyticsByStreamId(streamId);
      res.json(analytics || { 
        streamId, 
        peakViewers: 0, 
        avgWatchTime: 0, 
        engagementRate: 0, 
        newSubscribers: 0 
      });
    } catch (error) {
      res.status(500).json({ message: 'Error fetching analytics' });
    }
  });
  
  // Analytics writes are server-driven (Mux webhooks / scheduled jobs).
  // Clients cannot self-report viewer counts.
  app.post('/api/analytics', (_req, res) =>
    res.status(410).json({ message: 'Analytics are written by server-side jobs only.' })
  );
  app.patch('/api/analytics/:id', (_req, res) =>
    res.status(410).json({ message: 'Analytics are written by server-side jobs only.' })
  );
  
  // Membership tier mutations are no longer client-controlled. They are driven by
  // Stripe webhooks (see /api/stripe/webhook below). The route is kept as a 410
  // to surface any lingering client calls clearly.
  app.patch('/api/users/:id/membership', (_req, res) =>
    res.status(410).json({ message: 'Membership is managed by Stripe webhook events.' })
  );

  // Update own profile fields (displayName / email / username / avatarUrl).
  const updateUserProfileSchema = z.object({
    displayName: z.string().min(1).max(120).optional(),
    email: z.string().email().max(254).optional(),
    username: z.string().min(3).max(60).regex(/^[a-zA-Z0-9_.-]+$/).optional(),
    avatarUrl: z.union([z.string().url().max(2048), z.literal("")]).optional(),
  });
  app.patch('/api/users/:id', requireAuth, async (req, res, next) => {
    try {
      const userId = requireSelf(req, res, 'id');
      if (userId === null) return;
      const data = updateUserProfileSchema.parse(req.body);
      const updated = await storage.updateUserProfile(userId, data);
      const { password, replitId, stripeCustomerId, stripeSubscriptionId, ...safe } = updated as any;
      res.json(safe);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid profile data', errors: err.errors });
      }
      if (err?.status === 409) {
        return res.status(409).json({ message: err.message });
      }
      if (err?.status === 404) {
        return res.status(404).json({ message: err.message });
      }
      next(err);
    }
  });

  // Update own preferences (privacy, notifications) — partial merge.
  app.patch('/api/users/:id/preferences', requireAuth, async (req, res, next) => {
    try {
      const userId = requireSelf(req, res, 'id');
      if (userId === null) return;
      const prefs = userPreferencesSchema.parse(req.body);
      const updated = await storage.updateUserPreferences(userId, prefs);
      res.json(updated.preferences);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid preferences', errors: err.errors });
      }
      if (err?.status === 404) {
        return res.status(404).json({ message: err.message });
      }
      next(err);
    }
  });

  // Upload own avatar (multipart/form-data field "file") → GCS → updates avatarUrl.
  const avatarUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.mimetype)) {
        return cb(new Error('Only PNG, JPEG, WEBP, or GIF images are allowed'));
      }
      cb(null, true);
    },
  });
  app.post(
    '/api/users/:id/avatar',
    requireAuth,
    (req, res, next) => avatarUpload.single('file')(req, res, (err: any) => {
      if (err) {
        return res.status(400).json({ message: err.message || 'Invalid upload' });
      }
      next();
    }),
    async (req, res, next) => {
      try {
        const userId = requireSelf(req, res, 'id');
        if (userId === null) return;
        if (!req.file) return res.status(400).json({ message: 'Missing file' });
        const bucketName = process.env.GCS_DEFAULT_BUCKET;
        if (!bucketName) {
          return res.status(503).json({ message: 'GCS_DEFAULT_BUCKET is not configured.' });
        }
        const googleCloudService = await import('./services/google-cloud').then(m => m.default);
        if (!googleCloudService.isInitialized) {
          return res.status(503).json({ message: 'Google Cloud services are not initialized.' });
        }
        const path = await import('path');
        const fs = await import('fs');
        const os = await import('os');
        const safeExt = (req.file.mimetype.split('/')[1] || 'bin').replace(/[^a-z0-9]/gi, '');
        const tmpFile = path.join(os.tmpdir(), `avatar-${userId}-${Date.now()}.${safeExt}`);
        fs.writeFileSync(tmpFile, req.file.buffer);
        try {
          const destination = `users/${userId}/avatar-${Date.now()}.${safeExt}`;
          const publicUrl = await googleCloudService.uploadFile(bucketName, tmpFile, destination);
          const updated = await storage.updateUserProfile(userId, { avatarUrl: publicUrl });
          const { password, replitId, stripeCustomerId, stripeSubscriptionId, ...safe } = updated as any;
          return res.json({ ...safe, publicUrl });
        } finally {
          try { fs.unlinkSync(tmpFile); } catch {}
        }
      } catch (err) {
        next(err);
      }
    }
  );

  // Delete own account.
  app.delete('/api/users/:id', requireAuth, async (req, res, next) => {
    try {
      const userId = requireSelf(req, res, 'id');
      if (userId === null) return;
      await storage.deleteUser(userId);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  // Returns the authenticated user's current Stripe subscription summary
  // (status, current_period_end, plan id) for renewal-date display in the UI.
  app.get('/api/stripe/subscription', requireAuth, async (req, res, next) => {
    try {
      if (!stripe) return res.status(503).json({ message: 'Stripe is not configured.' });
      const user = req.user!;
      if (!user.stripeSubscriptionId) {
        return res.json({ subscription: null });
      }
      const sub = await stripe.subscriptions.retrieve(user.stripeSubscriptionId);
      const item = sub.items?.data?.[0];
      res.json({
        subscription: {
          id: sub.id,
          status: sub.status,
          currentPeriodEnd: (sub as any).current_period_end ?? null,
          cancelAtPeriodEnd: sub.cancel_at_period_end,
          priceId: item?.price?.id ?? null,
        },
      });
    } catch (err: any) {
      if (err?.type?.startsWith?.('Stripe')) {
        return res.status(502).json({ message: err.message || 'Stripe error' });
      }
      next(err);
    }
  });

  // Stripe Customer Portal — creates a billing portal session for the authenticated user.
  app.post('/api/stripe/portal', requireAuth, async (req, res, next) => {
    try {
      if (!stripe) return res.status(503).json({ message: 'Stripe is not configured.' });
      const user = req.user!;
      let customerId = user.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email,
          metadata: { userId: String(user.id) },
        });
        customerId = customer.id;
        await storage.updateStripeCustomerId(user.id, customerId);
      }
      const allowedBaseUrl =
        process.env.APP_BASE_URL ||
        process.env.PUBLIC_APP_URL ||
        `${req.protocol}://${req.get('host')}`;
      const session = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: `${allowedBaseUrl.replace(/\/$/, '')}/settings`,
      });
      res.json({ url: session.url });
    } catch (err: any) {
      if (err?.type?.startsWith?.('Stripe')) {
        return res.status(502).json({ message: err.message || 'Stripe error' });
      }
      next(err);
    }
  });

  // Stripe Invoices — lists the authenticated user's invoices.
  app.get('/api/stripe/invoices', requireAuth, async (req, res, next) => {
    try {
      if (!stripe) return res.status(503).json({ message: 'Stripe is not configured.' });
      const user = req.user!;
      if (!user.stripeCustomerId) return res.json({ invoices: [] });
      const list = await stripe.invoices.list({ customer: user.stripeCustomerId, limit: 24 });
      const invoices = list.data.map((inv) => ({
        id: inv.id,
        number: inv.number,
        amountPaid: inv.amount_paid,
        currency: inv.currency,
        status: inv.status,
        created: inv.created,
        hostedInvoiceUrl: inv.hosted_invoice_url,
        invoicePdf: inv.invoice_pdf,
      }));
      res.json({ invoices });
    } catch (err: any) {
      if (err?.type?.startsWith?.('Stripe')) {
        return res.status(502).json({ message: err.message || 'Stripe error' });
      }
      next(err);
    }
  });

  // Stripe webhook — verifies signature using raw body and updates membership.
  // Uses STRIPE_WEBHOOK_SECRET. Mounts express.raw to preserve the original payload.
  // Built from SUBSCRIPTION_PLANS so plan IDs and env var names stay in sync with
  // the /api/stripe/plans catalog.
  const PRICE_TO_MEMBERSHIP: Record<string, string> = SUBSCRIPTION_PLANS.reduce(
    (acc, plan) => {
      if (plan.stripePriceId) acc[plan.stripePriceId] = plan.id;
      return acc;
    },
    {} as Record<string, string>,
  );
  app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    if (!stripe) return res.status(503).send('Stripe not configured');
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) return res.status(503).send('Webhook secret not configured');
    const sig = req.headers['stripe-signature'] as string | undefined;
    if (!sig) return res.status(400).send('Missing stripe-signature header');

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(req.body as Buffer, sig, secret);
    } catch (err: any) {
      console.error('Stripe webhook signature verification failed:', err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    try {
      switch (event.type) {
        case 'customer.subscription.created':
        case 'customer.subscription.updated': {
          const sub = event.data.object as Stripe.Subscription;
          const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
          const priceId = sub.items.data[0]?.price?.id;
          const tier = priceId ? PRICE_TO_MEMBERSHIP[priceId] : undefined;
          const user = await storage.getUserByStripeCustomerId?.(customerId);
          if (user && tier) {
            await storage.updateUserMembership(user.id, tier);
            await storage.updateUserStripeInfo(user.id, {
              customerId,
              subscriptionId: sub.id,
            });
          }
          break;
        }
        case 'customer.subscription.deleted': {
          const sub = event.data.object as Stripe.Subscription;
          const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
          const user = await storage.getUserByStripeCustomerId?.(customerId);
          if (user) await storage.updateUserMembership(user.id, 'creator_basic');
          break;
        }
        default:
          // Ignore unhandled events
          break;
      }
      res.json({ received: true });
    } catch (err: any) {
      console.error('Stripe webhook handler error:', err);
      res.status(500).json({ message: 'Webhook handler error' });
    }
  });

  // Stripe payment routes
  app.post('/api/create-payment-intent', async (req, res) => {
    try {
      if (!stripe) {
        return res.status(500).json({ 
          message: 'Stripe is not configured. Please add the STRIPE_SECRET_KEY environment variable.' 
        });
      }

      const { amount } = req.body;
      
      if (!amount || amount <= 0) {
        return res.status(400).json({ message: 'Invalid amount' });
      }

      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: "usd",
        // Add metadata if needed
        metadata: {
          product: "Live Studio AI One-Time Payment"
        }
      });

      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      console.error('Error creating payment intent:', error);
      res.status(500).json({ 
        message: error.message || 'Error creating payment intent' 
      });
    }
  });

  app.post('/api/get-or-create-subscription', async (req, res) => {
    try {
      if (!stripe) {
        return res.status(500).json({ 
          message: 'Stripe is not configured. Please add the STRIPE_SECRET_KEY environment variable.' 
        });
      }

      const userId = req.user!.id;
      const user = await storage.getUser(userId);

      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Resolve plan -> Stripe price ID using the canonical SUBSCRIPTION_PLANS catalog.
      const planId: string = req.body.planId || 'pro_streamer';
      const plan = SUBSCRIPTION_PLANS.find(p => p.id === planId)
                || SUBSCRIPTION_PLANS.find(p => p.id === 'pro_streamer')!;
      if (!plan.stripePriceId) {
        return res.status(503).json({
          message: `Stripe price ID for plan "${plan.id}" is not configured. Set STRIPE_PRICE_${plan.id.toUpperCase()} in the environment.`,
        });
      }
      const priceId = plan.stripePriceId;

      // If user already has a subscription, return it
      if (user.stripeSubscriptionId) {
        try {
          const existingSubscription = await stripe.subscriptions.retrieve(user.stripeSubscriptionId);
          
          // If there's a payment intent attached, return the client secret
          if (existingSubscription.latest_invoice?.payment_intent) {
            const paymentIntent = await stripe.paymentIntents.retrieve(
              existingSubscription.latest_invoice.payment_intent as string
            );
            
            if (paymentIntent.status !== 'succeeded') {
              return res.json({
                subscriptionId: existingSubscription.id,
                clientSecret: paymentIntent.client_secret,
              });
            }
          }
          
          // If subscription exists and is paid, just return its info
          return res.json({
            subscriptionId: existingSubscription.id,
            status: existingSubscription.status,
          });
        } catch (error) {
          console.log('Error retrieving subscription, creating new one:', error);
          // If error (e.g., subscription deleted in Stripe dashboard), continue to create new one
        }
      }

      // Create a customer if user doesn't have one
      let customerId = user.stripeCustomerId;
      
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email,
          name: user.displayName || user.username,
        });
        
        customerId = customer.id;
        await storage.updateStripeCustomerId(user.id, customer.id);
      }

      // For testing, create a basic payment method since we can't collect real ones
      // In production, we would collect payment methods from the user via Stripe Elements
      const defaultPrice = {
        basic: 999, // $9.99
        pro: 2999,  // $29.99
        enterprise: 9999 // $99.99
      }[planId] || 2999;

      // Create the subscription with payment_behavior: 'default_incomplete' to set up payment confirmation
      const subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: `Live Studio AI ${planId.charAt(0).toUpperCase() + planId.slice(1)} Plan`,
              },
              unit_amount: defaultPrice,
              recurring: {
                interval: 'month',
              },
            },
          },
        ],
        payment_behavior: 'default_incomplete',
        payment_settings: { save_default_payment_method: 'on_subscription' },
        expand: ['latest_invoice.payment_intent'],
      });

      // Save subscription ID to user
      await storage.updateUserStripeInfo(user.id, {
        customerId,
        subscriptionId: subscription.id
      });

      // Return the client secret so the frontend can confirm payment
      const invoice = subscription.latest_invoice as any;
      const paymentIntent = invoice?.payment_intent as any;

      return res.json({
        subscriptionId: subscription.id,
        clientSecret: paymentIntent?.client_secret,
      });
    } catch (error: any) {
      console.error('Error creating subscription:', error);
      res.status(500).json({ 
        message: error.message || 'Error creating subscription' 
      });
    }
  });

  app.post('/api/confirm-subscription', async (req, res) => {
    try {
      if (!stripe) {
        return res.status(500).json({ 
          message: 'Stripe is not configured. Please add the STRIPE_SECRET_KEY environment variable.' 
        });
      }

      const { paymentIntentId } = req.body;
      
      if (!paymentIntentId) {
        return res.status(400).json({ message: 'Payment intent ID is required' });
      }

      // Get the payment intent to verify it succeeded
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      if (paymentIntent.status !== 'succeeded') {
        return res.status(400).json({ 
          message: `Payment not completed. Status: ${paymentIntent.status}` 
        });
      }

      // Find the invoice and subscription associated with this payment
      const invoices = await stripe.invoices.list({
        payment_intent: paymentIntentId
      });

      if (!invoices.data.length) {
        return res.status(404).json({ message: 'Invoice not found for this payment' });
      }

      const invoice = invoices.data[0];
      const subscriptionId = invoice.subscription as string;

      if (!subscriptionId) {
        return res.status(404).json({ message: 'Subscription not found on invoice' });
      }

      // Membership tier is now assigned exclusively by /api/stripe/webhook.
      // We just acknowledge the payment succeeded; the webhook will reconcile state.
      res.json({
        success: true,
        message: 'Subscription confirmed. Membership will update via Stripe webhook.',
        subscriptionId,
      });
    } catch (error: any) {
      console.error('Error confirming subscription:', error);
      res.status(500).json({ 
        message: error.message || 'Error confirming subscription' 
      });
    }
  });

  // ===== Validation schemas for AI / external services =====
  // Length caps prevent runaway billing and abusive payloads.
  const MAX_PROMPT = 4000;
  const MAX_TTS_TEXT = 5000;
  const MAX_CHAT_MSG = 4000;
  const MAX_CHAT_MESSAGES = 50;

  const generateTextSchema = z.object({
    prompt: z.string().min(1).max(MAX_PROMPT),
  });
  // Storage upload: clients only specify the local upload-scratch filename
  // (e.g. the basename returned by a prior multer write). The bucket is fixed
  // by GCS_DEFAULT_BUCKET, and the destination is forced to users/<uid>/...
  // to prevent path traversal and arbitrary-bucket writes.
  const safeFilenameRe = /^[A-Za-z0-9._-]+$/;
  const storageUploadSchema = z.object({
    fileName: z.string().min(1).max(255).regex(safeFilenameRe, 'Invalid file name'),
  });
  const avatarPromptSchema = z.object({
    name: z.string().min(1).max(100),
    style: z.string().max(100).optional(),
    gender: z.string().max(50).optional(),
    age: z.string().max(50).optional(),
    expression: z.string().max(100).optional(),
    description: z.string().max(2000).optional(),
  });
  const avatarGen3dSchema = z.object({
    imageUrl: z.string().url().max(2048),
    avatarId: z.union([z.number().int().positive(), z.string().regex(/^\d+$/)]).optional(),
  });
  const avatarResponseSchema = z.object({
    message: z.string().min(1).max(MAX_PROMPT),
  });
  const didTalkingSchema = z.object({
    imageUrl: z.string().url().max(2048),
    text: z.string().min(1).max(MAX_TTS_TEXT),
    voice: z.string().max(100).optional(),
  });
  const didStreamSchema = z.object({
    imageUrl: z.string().url().max(2048),
  });
  const ttsSchema = z.object({
    text: z.string().min(1).max(MAX_TTS_TEXT),
    voiceId: z.string().min(1).max(100),
    settings: z.record(z.any()).optional(),
  });
  const chatMessageSchema = z.object({
    role: z.string().max(50),
    content: z.string().max(MAX_CHAT_MSG),
  }).passthrough();
  const chatBodySchema = z.object({
    messages: z.array(chatMessageSchema).min(1).max(MAX_CHAT_MESSAGES),
  });
  const chatActionSchema = z.object({
    action: z.string().min(1).max(200),
    context: z.union([z.string().max(20000), z.record(z.any()), z.array(z.any())]),
  });

  // Helper: turn Zod errors into a 400 response.
  function badRequest(res: Response, err: unknown, fallback = 'Invalid request body') {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ message: fallback, errors: err.errors });
    }
    return null;
  }

  // Google Cloud APIs
  app.post('/api/ai/generate-text', async (req, res, next) => {
    try {
      const { prompt } = generateTextSchema.parse(req.body);
      const googleCloudService = await import('./services/google-cloud').then(m => m.default);
      if (!googleCloudService.isInitialized) {
        return res.status(503).json({
          message: 'Google Cloud services are not initialized. Check your credentials.',
        });
      }
      const generatedText = await googleCloudService.generateText(prompt);
      return res.json({ prompt, generatedText });
    } catch (err) {
      if (badRequest(res, err)) return;
      next(err);
    }
  });

  app.post('/api/storage/upload', async (req, res, next) => {
    try {
      const { fileName } = storageUploadSchema.parse(req.body);
      const bucketName = process.env.GCS_DEFAULT_BUCKET;
      if (!bucketName) {
        return res.status(503).json({ message: 'GCS_DEFAULT_BUCKET is not configured.' });
      }
      const path = await import('path');
      const fs = await import('fs');
      const scratchDir = path.resolve('tmp/uploads');
      const localPath = path.resolve(scratchDir, fileName);
      // Defense-in-depth: confirm the resolved path is still inside scratchDir.
      if (!localPath.startsWith(scratchDir + path.sep)) {
        return res.status(400).json({ message: 'Invalid file name' });
      }
      if (!fs.existsSync(localPath)) {
        return res.status(404).json({ message: 'File not found in upload scratch' });
      }
      const destination = `users/${req.user!.id}/${Date.now()}-${fileName}`;
      const googleCloudService = await import('./services/google-cloud').then(m => m.default);
      if (!googleCloudService.isInitialized) {
        return res.status(503).json({
          message: 'Google Cloud services are not initialized. Check your credentials.',
        });
      }
      const publicUrl = await googleCloudService.uploadFile(bucketName, localPath, destination);
      return res.json({ publicUrl, destination });
    } catch (err) {
      if (badRequest(res, err)) return;
      next(err);
    }
  });

  // Avatar Service APIs
  app.post('/api/avatars/generate-prompt', async (req, res, next) => {
    try {
      const data = avatarPromptSchema.parse(req.body);
      const avatarService = await import('./services/avatar-service').then(m => m.default);
      const prompt = await avatarService.generateAvatarPrompt({
        ...data,
        userId: req.user!.id,
      });
      return res.json({ prompt });
    } catch (err) {
      if (badRequest(res, err)) return;
      next(err);
    }
  });

  app.post('/api/avatars/generate-3d', async (req, res, next) => {
    try {
      const { imageUrl, avatarId } = avatarGen3dSchema.parse(req.body);
      // If avatarId provided, verify the user owns it.
      let parsedAvatarId: number | undefined;
      if (avatarId !== undefined) {
        parsedAvatarId = typeof avatarId === 'string' ? parseInt(avatarId) : avatarId;
        const avatar = await storage.getAvatar(parsedAvatarId);
        if (!requireResourceOwner(req, res, avatar)) return;
      }
      const avatarService = await import('./services/avatar-service').then(m => m.default);
      const result = await avatarService.generate3DFromImage(imageUrl, parsedAvatarId);
      return res.json(result);
    } catch (err) {
      if (badRequest(res, err)) return;
      next(err);
    }
  });

  app.post('/api/avatars/:id/generate-response', async (req, res, next) => {
    try {
      const avatarId = parseInt(req.params.id);
      if (!Number.isFinite(avatarId)) {
        return res.status(400).json({ message: 'Invalid avatar id' });
      }
      const avatar = await storage.getAvatar(avatarId);
      if (!requireResourceOwner(req, res, avatar)) return;
      const { message } = avatarResponseSchema.parse(req.body);
      const avatarService = await import('./services/avatar-service').then(m => m.default);
      const response = await avatarService.generateAvatarResponse(avatarId, message);
      return res.json(response);
    } catch (err) {
      if (badRequest(res, err)) return;
      next(err);
    }
  });

  // D-ID Service APIs
  app.post('/api/did/create-talking-avatar', async (req, res, next) => {
    try {
      const { imageUrl, text, voice } = didTalkingSchema.parse(req.body);
      const didService = await import('./services/did-service').then(m => m.default);
      if (!didService.isConfigured) {
        return res.status(503).json({ message: 'D-ID services are not configured.' });
      }
      const result = await didService.createTalkingAvatar(imageUrl, text, voice);
      return res.json(result);
    } catch (err) {
      if (badRequest(res, err)) return;
      next(err);
    }
  });

  app.post('/api/did/create-stream', async (req, res, next) => {
    try {
      const { imageUrl } = didStreamSchema.parse(req.body);
      const didService = await import('./services/did-service').then(m => m.default);
      if (!didService.isConfigured) {
        return res.status(503).json({ message: 'D-ID services are not configured.' });
      }
      const result = await didService.createLiveStream(imageUrl);
      return res.json(result);
    } catch (err) {
      if (badRequest(res, err)) return;
      next(err);
    }
  });

  // ElevenLabs Service APIs
  app.get('/api/elevenlabs/voices', async (_req, res, next) => {
    try {
      const elevenLabsService = await import('./services/elevenlabs-service').then(m => m.default);
      if (!elevenLabsService.isConfigured) {
        return res.status(503).json({ message: 'ElevenLabs services are not configured.' });
      }
      const voices = await elevenLabsService.listVoices();
      return res.json({ voices });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/elevenlabs/text-to-speech', async (req, res, next) => {
    try {
      const { text, voiceId, settings } = ttsSchema.parse(req.body);
      const elevenLabsService = await import('./services/elevenlabs-service').then(m => m.default);
      if (!elevenLabsService.isConfigured) {
        return res.status(503).json({ message: 'ElevenLabs services are not configured.' });
      }
      const result = await elevenLabsService.textToSpeech(text, voiceId, settings);
      return res.json(result);
    } catch (err) {
      if (badRequest(res, err)) return;
      next(err);
    }
  });

  // Rutas de chat para el asistente Live Studio AI
  app.post('/api/chat', async (req, res, next) => {
    try {
      const { messages } = chatBodySchema.parse(req.body);
      const response = await chatService.processMessage(messages as ChatMessage[]);
      res.json(response);
    } catch (err) {
      if (badRequest(res, err)) return;
      next(err);
    }
  });

  app.post('/api/chat/action', async (req, res, next) => {
    try {
      const { action, context } = chatActionSchema.parse(req.body);
      const response = await chatService.processButtonAction(action, context as any);
      res.json(response);
    } catch (err) {
      if (badRequest(res, err)) return;
      next(err);
    }
  });

  app.post('/api/chat/suggest', async (req, res, next) => {
    try {
      const { messages } = chatBodySchema.parse(req.body);
      const suggestions = await chatService.suggestActions(messages as ChatMessage[]);
      res.json({ suggestions });
    } catch (err) {
      if (badRequest(res, err)) return;
      next(err);
    }
  });
  
  // Ruta para obtener reportes de verificación directamente
  app.get('/api/verification/:type', async (req, res) => {
    try {
      const { type } = req.params;
      let reportType = '';
      
      if (type === 'chat') {
        reportType = 'chat';
      } else if (type === 'full') {
        reportType = 'full';
      } else if (type === 'setup') {
        reportType = 'setup';
      } else if (type === 'phase2') {
        reportType = 'phase2';
      } else {
        return res.status(400).json({ message: 'Tipo de verificación inválido. Usar "chat", "full", "setup" o "phase2"' });
      }
      
      const report = await chatService.generateVerificationReport(reportType);
      res.json({ report });
    } catch (error: any) {
      console.error('Error generando reporte de verificación:', error);
      res.status(500).json({ 
        message: 'Error al generar reporte de verificación',
        error: error.message || 'Error desconocido'
      });
    }
  });
  
  // 24/7 automation & RTMP relay endpoints — return clear NOT_IMPLEMENTED responses
  // until the FFmpeg simulcast worker is provisioned. Use Mux endpoints above for
  // real ingest/playback (POST /api/streams with createMuxStream:true).
  app.post('/api/streams/automated', (_req, res) =>
    res.status(501).json(notImplemented('24/7 automated stream'))
  );
  app.get('/api/streams/automated/:userId', (_req, res) =>
    res.status(501).json(notImplemented('list automated streams'))
  );
  app.post('/api/streams/automated/:streamId/stop', (_req, res) =>
    res.status(501).json(notImplemented('stop automated stream'))
  );
  app.patch('/api/streams/automated/:streamId/settings', (_req, res) =>
    res.status(501).json(notImplemented('update automation settings'))
  );
  app.post('/api/rtmp/stream-key', (_req, res) =>
    res.status(501).json(notImplemented('RTMP stream key (use Mux instead)'))
  );
  app.get('/api/rtmp/live-streams', (_req, res) =>
    res.status(501).json(notImplemented('RTMP live streams (use Mux instead)'))
  );
  app.get('/api/rtmp/obs-instructions/:streamId', requireAuth, async (req, res) => {
    // For OBS instructions we delegate to the real Mux stream (if present).
    // SECURITY: only the stream owner may read ingest credentials.
    try {
      const streamId = parseInt(req.params.streamId);
      if (!Number.isFinite(streamId)) {
        return res.status(400).json({ message: 'Invalid stream id' });
      }
      const stream = await storage.getStream(streamId);
      if (!stream) {
        return res.status(404).json({ message: 'Stream not found' });
      }
      if (!requireResourceOwner(req, res, stream)) return;
      if (!stream.rtmpUrl || !stream.streamKey) {
        return res.status(404).json({
          message: 'Stream has no Mux ingest configured. Create the stream with createMuxStream:true first.',
        });
      }
      return res.json({
        streamId,
        rtmpUrl: stream.rtmpUrl,
        streamKey: stream.streamKey,
        instructions: [
          'Open OBS Studio → Settings → Stream',
          'Service: Custom',
          `Server: ${stream.rtmpUrl}`,
          `Stream Key: ${stream.streamKey}`,
          'Click Start Streaming',
        ],
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Error fetching OBS instructions' });
    }
  });
  
  // También podemos agregar rutas para las transmisiones activas
  app.get('/api/streams/user/:userId/active', async (req, res) => {
    try {
      const userId = requireSelf(req, res);
      if (userId === null) return;
      const streams = await storage.getStreamsByUserId(userId);
      const activeStreams = streams.filter(stream => stream.status === 'live');
      res.json(activeStreams);
    } catch (error) {
      res.status(500).json({ message: 'Error fetching active streams' });
    }
  });
  
  return httpServer;
}
