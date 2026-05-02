import type { Request, Response, NextFunction } from "express";
import { storage } from "../storage";
import type { User } from "@shared/schema";

declare global {
  namespace Express {
    interface Request {
      user?: User;
      replitUserId?: string;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session?.userId) {
    return res.status(401).json({ message: "Not authenticated" });
  }

  try {
    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }
    req.user = user;
    next();
  } catch (e: any) {
    console.error("Auth lookup failed:", e?.message || e);
    return res.status(500).json({ message: "Authentication error" });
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
