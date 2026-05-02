import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { setupAuth, getSession } from "./replitAuth";
import { runMigrations } from "./db";
import { initStorageAsync } from "./storage";

const app = express();

// Stripe webhooks need the raw body for signature verification, so skip JSON parsing for that route.
app.use((req, res, next) => {
  if (req.path === '/api/stripe/webhook') return next();
  return express.json()(req, res, next);
});
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  // Run DB migrations (non-fatal if DB is unavailable)
  await runMigrations();

  // Initialize storage (falls back to MemStorage if DB is down)
  await initStorageAsync();

  // Set up Replit Auth routes (login, callback, logout, user)
  await setupAuth(app);

  const server = await registerRoutes(app);

  // Centralized error handler: log full error server-side, return safe payload.
  app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const isClientError = status >= 400 && status < 500;
    console.error(`[${req.method} ${req.path}]`, err);
    const message = isClientError
      ? err.message || "Bad Request"
      : "Internal Server Error";
    if (!res.headersSent) res.status(status).json({ message });
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on port 5000
  const port = 5000;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
