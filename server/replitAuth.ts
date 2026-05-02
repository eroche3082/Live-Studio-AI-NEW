import { Express, Request, Response, NextFunction } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";
import { storage } from "./storage";
import * as client from "openid-client";

declare module "express-session" {
  interface SessionData {
    userId: number;
    replitUser?: {
      id: string;
      name?: string;
      username?: string;
      profileImage?: string;
      email?: string;
    };
    codeVerifier?: string;
    state?: string;
    nonce?: string;
  }
}

async function buildSessionStore() {
  try {
    await pool.query("SELECT 1");
    const PgSession = connectPgSimple(session);
    return new PgSession({ pool, createTableIfMissing: true });
  } catch {
    console.warn("[session] DB unavailable, using in-memory session store (sessions will reset on restart)");
    return undefined; // express-session defaults to MemoryStore
  }
}

export async function getSession() {
  const store = await buildSessionStore();
  return session({
    ...(store ? { store } : {}),
    secret: process.env.SESSION_SECRET || "live-studio-ai-secret-change-me",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    },
  });
}

let oidcConfig: client.Configuration | null = null;

async function getOidcConfig(): Promise<client.Configuration | null> {
  if (oidcConfig) return oidcConfig;
  try {
    const domain = process.env.REPLIT_DOMAINS?.split(",")[0] || process.env.REPLIT_DEV_DOMAIN;
    if (!domain) {
      console.warn("No REPLIT_DOMAINS set, Replit Auth will not work in production.");
    }
    oidcConfig = await client.discovery(
      new URL("https://replit.com/oidc"),
      process.env.REPL_ID || "",
      undefined,
      undefined,
      { execute: [client.allowInsecureRequests] }
    );
    return oidcConfig;
  } catch (e) {
    console.error("Failed to initialize OIDC config:", e);
    return null;
  }
}

export async function setupAuth(app: Express) {
  app.use(await getSession());

  app.get("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const config = await getOidcConfig();
      if (!config) {
        return res.status(503).json({ message: "Auth not configured" });
      }
      const domain = process.env.REPLIT_DOMAINS?.split(",")[0] || process.env.REPLIT_DEV_DOMAIN;
      const redirectUri = `https://${domain}/api/auth/callback`;

      const codeVerifier = client.randomPKCECodeVerifier();
      const codeChallenge = await client.calculatePKCECodeChallenge(codeVerifier);
      const state = client.randomState();

      const params: Record<string, string> = {
        redirect_uri: redirectUri,
        scope: "openid profile email",
        code_challenge: codeChallenge,
        code_challenge_method: "S256",
        state,
        prompt: "login consent",
      };

      req.session.codeVerifier = codeVerifier;
      req.session.state = state;

      const authUrl = client.buildAuthorizationUrl(config, params);
      res.redirect(authUrl.href);
    } catch (e) {
      console.error("Login redirect error:", e);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.get("/api/auth/callback", async (req: Request, res: Response) => {
    try {
      const config = await getOidcConfig();
      if (!config) {
        return res.redirect("/auth?error=not_configured");
      }
      const domain = process.env.REPLIT_DOMAINS?.split(",")[0] || process.env.REPLIT_DEV_DOMAIN;
      const redirectUri = `https://${domain}/api/auth/callback`;

      const codeVerifier = req.session.codeVerifier;
      const state = req.session.state;
      if (!codeVerifier || !state) {
        return res.redirect("/auth?error=session_lost");
      }

      const tokens = await client.authorizationCodeGrant(
        config,
        new URL(`${redirectUri}?${new URLSearchParams(req.query as Record<string, string>).toString()}`),
        { pkceCodeVerifier: codeVerifier, expectedState: state }
      );

      const claims = tokens.claims();
      if (!claims) return res.redirect("/auth?error=no_claims");

      const replitId = String(claims.sub);
      const name = String(claims.name || "");
      const username = String((claims as any).username || claims.preferred_username || "");
      const profileImage = String((claims as any).profile_image || "");
      const email = String(claims.email || `${replitId}@replit.local`);

      let user = await storage.getUserByReplitId(replitId);
      if (!user) {
        const safeUsername = username || `user_${replitId.slice(0, 8)}`;
        let finalUsername = safeUsername;
        let attempt = 0;
        while (await storage.getUserByUsername(finalUsername)) {
          attempt++;
          finalUsername = `${safeUsername}_${attempt}`;
        }
        user = await storage.createUser({
          username: finalUsername,
          email,
          password: `replit_${replitId}`,
          displayName: name || username || null,
          avatarUrl: profileImage || null,
          replitId,
        } as any);
      }

      req.session.userId = user.id;
      req.session.replitUser = { id: replitId, name, username, profileImage, email };
      delete req.session.codeVerifier;
      delete req.session.state;

      res.redirect("/");
    } catch (e) {
      console.error("Auth callback error:", e);
      res.redirect("/auth?error=callback_failed");
    }
  });

  app.get("/api/auth/logout", (req: Request, res: Response) => {
    req.session.destroy(() => {
      res.redirect("/auth");
    });
  });

  app.get("/api/auth/user", (req: Request, res: Response) => {
    if (!req.session?.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    res.json({ userId: req.session.userId, replitUser: req.session.replitUser });
  });
}
