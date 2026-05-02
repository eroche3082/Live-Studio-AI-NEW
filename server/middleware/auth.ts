import type { Request, Response, NextFunction } from "express";
import admin from "firebase-admin";
import { storage } from "../storage";
import type { User } from "@shared/schema";

let initialized = false;
function initFirebaseAdmin() {
  if (initialized) return;
  if (admin.apps.length) {
    initialized = true;
    return;
  }
  try {
    const projectId =
      process.env.FIREBASE_PROJECT_ID ||
      process.env.VITE_FIREBASE_PROJECT_ID ||
      "live-studio-ai";

    if (process.env.GOOGLE_CREDENTIALS_JSON) {
      const creds = JSON.parse(process.env.GOOGLE_CREDENTIALS_JSON);
      admin.initializeApp({
        credential: admin.credential.cert(creds),
        projectId,
      });
    } else {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        projectId,
      });
    }
    initialized = true;
  } catch (e) {
    console.error("Failed to init firebase-admin:", e);
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: User;
      firebaseUid?: string;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  initFirebaseAdmin();
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Missing Authorization Bearer token" });
  }

  try {
    const decoded = await admin.auth().verifyIdToken(token);
    req.firebaseUid = decoded.uid;

    let user = await storage.getUserByFirebaseUid(decoded.uid);
    if (!user) {
      user = await storage.createUser({
        username:
          decoded.name?.replace(/\s+/g, "_").toLowerCase() ||
          `user_${decoded.uid.slice(0, 8)}`,
        email: decoded.email || `${decoded.uid}@firebase.local`,
        password: `firebase_${decoded.uid}`,
        displayName: decoded.name || null,
        avatarUrl: decoded.picture || null,
        firebaseUid: decoded.uid,
      } as any);
    }

    req.user = user;
    next();
  } catch (e: any) {
    console.error("Auth verify failed:", e?.message || e);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

export function requireSelf(paramKey = "userId") {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ message: "Not authenticated" });
    const target = parseInt(req.params[paramKey]);
    if (Number.isFinite(target) && target !== req.user.id) {
      return res.status(403).json({ message: "Forbidden" });
    }
    next();
  };
}
