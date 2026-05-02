import { 
  users, type User, type InsertUser, type UserPreferences,
  avatars, type Avatar, type InsertAvatar,
  shows, type Show, type InsertShow,
  streams, type Stream, type InsertStream,
  clips, type Clip, type InsertClip,
  analytics, type Analytics, type InsertAnalytics 
} from "@shared/schema";
import { db } from "./db";
import { and, eq, ne } from "drizzle-orm";
import { IStorage } from "./storage";

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result.length > 0 ? result[0] : undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username));
    return result.length > 0 ? result[0] : undefined;
  }

  async getUserByFirebaseUid(uid: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.firebaseUid, uid));
    return result.length > 0 ? result[0] : undefined;
  }

  async getUserByReplitId(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.replitId, id));
    return result.length > 0 ? result[0] : undefined;
  }

  async getUserByStripeCustomerId(customerId: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.stripeCustomerId, customerId));
    return result.length > 0 ? result[0] : undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  async updateStripeCustomerId(userId: number, customerId: string): Promise<User> {
    const result = await db
      .update(users)
      .set({ stripeCustomerId: customerId })
      .where(eq(users.id, userId))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`User with ID ${userId} not found`);
    }
    
    return result[0];
  }

  async updateUserStripeInfo(userId: number, info: { customerId: string, subscriptionId: string }): Promise<User> {
    const result = await db
      .update(users)
      .set({ 
        stripeCustomerId: info.customerId,
        stripeSubscriptionId: info.subscriptionId
      })
      .where(eq(users.id, userId))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`User with ID ${userId} not found`);
    }
    
    return result[0];
  }

  async updateUserProfile(
    userId: number,
    data: { displayName?: string; email?: string; username?: string; avatarUrl?: string }
  ): Promise<User> {
    const patch: Record<string, unknown> = {};
    if (data.displayName !== undefined) patch.displayName = data.displayName;
    if (data.email !== undefined) patch.email = data.email;
    if (data.username !== undefined) patch.username = data.username;
    if (data.avatarUrl !== undefined) patch.avatarUrl = data.avatarUrl === "" ? null : data.avatarUrl;

    if (data.username) {
      const conflict = await db
        .select()
        .from(users)
        .where(and(eq(users.username, data.username), ne(users.id, userId)));
      if (conflict.length > 0) {
        const e: any = new Error("Username already taken");
        e.status = 409;
        throw e;
      }
    }
    if (data.email) {
      const conflict = await db
        .select()
        .from(users)
        .where(and(eq(users.email, data.email), ne(users.id, userId)));
      if (conflict.length > 0) {
        const e: any = new Error("Email already in use");
        e.status = 409;
        throw e;
      }
    }

    const result = await db.update(users).set(patch).where(eq(users.id, userId)).returning();
    if (result.length === 0) {
      const e: any = new Error(`User with ID ${userId} not found`);
      e.status = 404;
      throw e;
    }
    return result[0];
  }

  async updateUserPreferences(userId: number, prefs: UserPreferences): Promise<User> {
    const current = await this.getUser(userId);
    if (!current) {
      const e: any = new Error(`User with ID ${userId} not found`);
      e.status = 404;
      throw e;
    }
    const merged: UserPreferences = {
      privacy: { ...(current.preferences?.privacy || {}), ...(prefs.privacy || {}) },
      notifications: { ...(current.preferences?.notifications || {}), ...(prefs.notifications || {}) },
    };
    const result = await db
      .update(users)
      .set({ preferences: merged })
      .where(eq(users.id, userId))
      .returning();
    return result[0];
  }

  async deleteUser(userId: number): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, userId)).returning();
    return result.length > 0;
  }

  async getStreamsByStatus(status: string): Promise<Stream[]> {
    return db.select().from(streams).where(eq(streams.status, status));
  }

  async updateUserMembership(userId: number, membership: string): Promise<User> {
    const result = await db
      .update(users)
      .set({ membership })
      .where(eq(users.id, userId))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`User with ID ${userId} not found`);
    }
    
    return result[0];
  }

  async createAvatar(insertAvatar: InsertAvatar): Promise<Avatar> {
    const result = await db.insert(avatars).values(insertAvatar).returning();
    return result[0];
  }

  async getAvatarsByUserId(userId: number): Promise<Avatar[]> {
    return db.select().from(avatars).where(eq(avatars.userId, userId));
  }

  async getAvatar(id: number): Promise<Avatar | undefined> {
    const result = await db.select().from(avatars).where(eq(avatars.id, id));
    return result.length > 0 ? result[0] : undefined;
  }

  async updateAvatar(id: number, data: Partial<InsertAvatar>): Promise<Avatar> {
    const result = await db
      .update(avatars)
      .set(data)
      .where(eq(avatars.id, id))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`Avatar with ID ${id} not found`);
    }
    
    return result[0];
  }

  async deleteAvatar(id: number): Promise<boolean> {
    const result = await db
      .delete(avatars)
      .where(eq(avatars.id, id))
      .returning();
    
    return result.length > 0;
  }

  async createShow(insertShow: InsertShow): Promise<Show> {
    // Ensure avatarIds is properly handled for database
    const showData = {
      ...insertShow,
      avatarIds: Array.isArray(insertShow.avatarIds) ? insertShow.avatarIds : null
    };
    const result = await db.insert(shows).values(showData).returning();
    return result[0];
  }

  async getShowsByUserId(userId: number): Promise<Show[]> {
    return db.select().from(shows).where(eq(shows.userId, userId));
  }

  async getShow(id: number): Promise<Show | undefined> {
    const result = await db.select().from(shows).where(eq(shows.id, id));
    return result.length > 0 ? result[0] : undefined;
  }

  async updateShow(id: number, data: Partial<InsertShow>): Promise<Show> {
    const result = await db
      .update(shows)
      .set(data)
      .where(eq(shows.id, id))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`Show with ID ${id} not found`);
    }
    
    return result[0];
  }

  async deleteShow(id: number): Promise<boolean> {
    const result = await db
      .delete(shows)
      .where(eq(shows.id, id))
      .returning();
    
    return result.length > 0;
  }

  async createStream(insertStream: InsertStream): Promise<Stream> {
    const values = {
      ...insertStream,
      platforms: Array.isArray(insertStream.platforms) ? insertStream.platforms : null,
      startTime: new Date(),
      endTime: null,
      viewCount: 0,
      duration: 0
    };
    
    const result = await db.insert(streams).values(values).returning();
    return result[0];
  }

  async getStreamsByUserId(userId: number): Promise<Stream[]> {
    return db.select().from(streams).where(eq(streams.userId, userId));
  }

  async getStream(id: number): Promise<Stream | undefined> {
    const result = await db.select().from(streams).where(eq(streams.id, id));
    return result.length > 0 ? result[0] : undefined;
  }

  async updateStream(id: number, data: Partial<InsertStream>): Promise<Stream> {
    const result = await db
      .update(streams)
      .set(data)
      .where(eq(streams.id, id))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`Stream with ID ${id} not found`);
    }
    
    return result[0];
  }

  async updateStreamStatus(id: number, status: string): Promise<Stream> {
    // Get the current stream to calculate duration if ending the stream
    let updateData: any = { status };
    
    if (status === 'ended') {
      const stream = await this.getStream(id);
      if (stream) {
        const endTime = new Date();
        const duration = Math.floor((endTime.getTime() - stream.startTime.getTime()) / 1000);
        updateData = {
          ...updateData,
          endTime,
          duration
        };
      }
    }
    
    const result = await db
      .update(streams)
      .set(updateData)
      .where(eq(streams.id, id))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`Stream with ID ${id} not found`);
    }
    
    return result[0];
  }

  async createClip(insertClip: InsertClip): Promise<Clip> {
    const values = {
      ...insertClip,
      viewCount: 0
    };
    
    const result = await db.insert(clips).values(values).returning();
    return result[0];
  }

  async getClipsByUserId(userId: number): Promise<Clip[]> {
    return db.select().from(clips).where(eq(clips.userId, userId));
  }

  async getClipsByStreamId(streamId: number): Promise<Clip[]> {
    return db.select().from(clips).where(eq(clips.streamId, streamId));
  }

  async createAnalytics(insertAnalytics: InsertAnalytics): Promise<Analytics> {
    const values = {
      ...insertAnalytics,
      date: new Date(),
      peakViewers: insertAnalytics.peakViewers || 0,
      avgWatchTime: insertAnalytics.avgWatchTime || 0,
      engagementRate: insertAnalytics.engagementRate || 0,
      newSubscribers: insertAnalytics.newSubscribers || 0
    };
    
    const result = await db.insert(analytics).values(values).returning();
    return result[0];
  }

  async getAnalyticsByStreamId(streamId: number): Promise<Analytics | undefined> {
    const result = await db.select().from(analytics).where(eq(analytics.streamId, streamId));
    return result.length > 0 ? result[0] : undefined;
  }

  async updateAnalytics(id: number, data: Partial<InsertAnalytics>): Promise<Analytics> {
    const result = await db
      .update(analytics)
      .set(data)
      .where(eq(analytics.id, id))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`Analytics with ID ${id} not found`);
    }
    
    return result[0];
  }
}