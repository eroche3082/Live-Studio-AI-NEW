import { 
  users, type User, type InsertUser, type UserPreferences,
  avatars, type Avatar, type InsertAvatar,
  shows, type Show, type InsertShow,
  streams, type Stream, type InsertStream,
  clips, type Clip, type InsertClip,
  analytics, type Analytics, type InsertAnalytics 
} from "@shared/schema";

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByFirebaseUid(uid: string): Promise<User | undefined>;
  getUserByReplitId(id: string): Promise<User | undefined>;
  getUserByStripeCustomerId(customerId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateStripeCustomerId(userId: number, customerId: string): Promise<User>;
  updateUserStripeInfo(userId: number, info: { customerId: string, subscriptionId: string }): Promise<User>;
  updateUserMembership(userId: number, membership: string): Promise<User>;
  updateUserProfile(userId: number, data: { displayName?: string; email?: string; username?: string; avatarUrl?: string }): Promise<User>;
  updateUserPreferences(userId: number, prefs: UserPreferences): Promise<User>;
  deleteUser(userId: number): Promise<boolean>;
  
  // Avatar operations
  createAvatar(avatar: InsertAvatar): Promise<Avatar>;
  getAvatarsByUserId(userId: number): Promise<Avatar[]>;
  getAvatar(id: number): Promise<Avatar | undefined>;
  updateAvatar(id: number, data: Partial<InsertAvatar>): Promise<Avatar>;
  deleteAvatar(id: number): Promise<boolean>;
  
  // Show operations
  createShow(show: InsertShow): Promise<Show>;
  getShowsByUserId(userId: number): Promise<Show[]>;
  getShow(id: number): Promise<Show | undefined>;
  updateShow(id: number, data: Partial<InsertShow>): Promise<Show>;
  deleteShow(id: number): Promise<boolean>;
  
  // Stream operations
  createStream(stream: InsertStream): Promise<Stream>;
  getStreamsByUserId(userId: number): Promise<Stream[]>;
  getStreamsByStatus(status: string): Promise<Stream[]>;
  getStream(id: number): Promise<Stream | undefined>;
  updateStream(id: number, data: Partial<InsertStream>): Promise<Stream>;
  updateStreamStatus(id: number, status: string): Promise<Stream>;
  
  // Clip operations
  createClip(clip: InsertClip): Promise<Clip>;
  getClipsByUserId(userId: number): Promise<Clip[]>;
  getClipsByStreamId(streamId: number): Promise<Clip[]>;
  
  // Analytics operations
  createAnalytics(data: InsertAnalytics): Promise<Analytics>;
  getAnalyticsByStreamId(streamId: number): Promise<Analytics | undefined>;
  updateAnalytics(id: number, data: Partial<InsertAnalytics>): Promise<Analytics>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private avatars: Map<number, Avatar>;
  private shows: Map<number, Show>;
  private streams: Map<number, Stream>;
  private clips: Map<number, Clip>;
  private analytics: Map<number, Analytics>;
  
  private currentUserId: number;
  private currentAvatarId: number;
  private currentShowId: number;
  private currentStreamId: number;
  private currentClipId: number;
  private currentAnalyticsId: number;

  constructor() {
    this.users = new Map();
    this.avatars = new Map();
    this.shows = new Map();
    this.streams = new Map();
    this.clips = new Map();
    this.analytics = new Map();
    
    this.currentUserId = 1;
    this.currentAvatarId = 1;
    this.currentShowId = 1;
    this.currentStreamId = 1;
    this.currentClipId = 1;
    this.currentAnalyticsId = 1;
    
    // Add some initial data
    this.createUser({
      username: "demo",
      password: "password",
      email: "demo@livestudio.ai",
      displayName: "Sarah Jones",
      avatarUrl: "",
      membership: "pro_streamer"
    });
  }

  // User methods
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async getUserByFirebaseUid(uid: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => (user as any).firebaseUid === uid,
    );
  }

  async getUserByReplitId(id: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => (user as any).replitId === id,
    );
  }

  async getUserByStripeCustomerId(customerId: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.stripeCustomerId === customerId,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = {
      id,
      username: insertUser.username,
      email: insertUser.email,
      password: insertUser.password,
      displayName: insertUser.displayName ?? null,
      avatarUrl: insertUser.avatarUrl ?? null,
      firebaseUid: insertUser.firebaseUid ?? null,
      replitId: (insertUser as any).replitId ?? null,
      membership: insertUser.membership ?? "creator_basic",
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      preferences: {},
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }
  
  async updateStripeCustomerId(userId: number, customerId: string): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");
    
    const updatedUser = {
      ...user,
      stripeCustomerId: customerId
    };
    this.users.set(userId, updatedUser);
    return updatedUser;
  }
  
  async updateUserStripeInfo(userId: number, info: { customerId: string, subscriptionId: string }): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");
    
    const updatedUser = {
      ...user,
      stripeCustomerId: info.customerId,
      stripeSubscriptionId: info.subscriptionId
    };
    this.users.set(userId, updatedUser);
    return updatedUser;
  }
  
  async updateUserMembership(userId: number, membership: string): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");
    
    const updatedUser = {
      ...user,
      membership
    };
    this.users.set(userId, updatedUser);
    return updatedUser;
  }

  async updateUserProfile(userId: number, data: { displayName?: string; email?: string; username?: string; avatarUrl?: string }): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");
    const updatedUser: User = {
      ...user,
      ...(data.displayName !== undefined ? { displayName: data.displayName } : {}),
      ...(data.email !== undefined ? { email: data.email } : {}),
      ...(data.username !== undefined ? { username: data.username } : {}),
      ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl === "" ? null : data.avatarUrl } : {}),
    };
    this.users.set(userId, updatedUser);
    return updatedUser;
  }

  async updateUserPreferences(userId: number, prefs: UserPreferences): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");
    const merged: UserPreferences = {
      privacy: { ...(user.preferences?.privacy || {}), ...(prefs.privacy || {}) },
      notifications: { ...(user.preferences?.notifications || {}), ...(prefs.notifications || {}) },
    };
    const updated: User = { ...user, preferences: merged };
    this.users.set(userId, updated);
    return updated;
  }

  async deleteUser(userId: number): Promise<boolean> {
    return this.users.delete(userId);
  }

  // Avatar methods
  async createAvatar(insertAvatar: InsertAvatar): Promise<Avatar> {
    const id = this.currentAvatarId++;
    const avatar: Avatar = { ...insertAvatar, id, createdAt: new Date() };
    this.avatars.set(id, avatar);
    return avatar;
  }
  
  async getAvatarsByUserId(userId: number): Promise<Avatar[]> {
    return Array.from(this.avatars.values()).filter(avatar => avatar.userId === userId);
  }
  
  async getAvatar(id: number): Promise<Avatar | undefined> {
    return this.avatars.get(id);
  }
  
  async updateAvatar(id: number, data: Partial<InsertAvatar>): Promise<Avatar> {
    const avatar = await this.getAvatar(id);
    if (!avatar) throw new Error("Avatar not found");
    
    const updatedAvatar = { ...avatar, ...data };
    this.avatars.set(id, updatedAvatar);
    return updatedAvatar;
  }
  
  async deleteAvatar(id: number): Promise<boolean> {
    return this.avatars.delete(id);
  }

  // Show methods
  async createShow(insertShow: InsertShow): Promise<Show> {
    const id = this.currentShowId++;
    const show: Show = { ...insertShow, id, createdAt: new Date() };
    this.shows.set(id, show);
    return show;
  }
  
  async getShowsByUserId(userId: number): Promise<Show[]> {
    return Array.from(this.shows.values()).filter(show => show.userId === userId);
  }
  
  async getShow(id: number): Promise<Show | undefined> {
    return this.shows.get(id);
  }
  
  async updateShow(id: number, data: Partial<InsertShow>): Promise<Show> {
    const show = await this.getShow(id);
    if (!show) throw new Error("Show not found");
    
    const updatedShow = { ...show, ...data };
    this.shows.set(id, updatedShow);
    return updatedShow;
  }
  
  async deleteShow(id: number): Promise<boolean> {
    return this.shows.delete(id);
  }

  // Stream methods
  async createStream(insertStream: InsertStream): Promise<Stream> {
    const id = this.currentStreamId++;
    const stream: Stream = { 
      ...insertStream, 
      id, 
      startTime: new Date(),
      endTime: null,
      viewCount: 0,
      duration: 0
    };
    this.streams.set(id, stream);
    return stream;
  }
  
  async getStreamsByUserId(userId: number): Promise<Stream[]> {
    return Array.from(this.streams.values()).filter(stream => stream.userId === userId);
  }
  
  async getStreamsByStatus(status: string): Promise<Stream[]> {
    return Array.from(this.streams.values()).filter(stream => stream.status === status);
  }
  
  async getStream(id: number): Promise<Stream | undefined> {
    return this.streams.get(id);
  }
  
  async updateStream(id: number, data: Partial<InsertStream>): Promise<Stream> {
    const stream = await this.getStream(id);
    if (!stream) throw new Error("Stream not found");
    
    const updatedStream = { ...stream, ...data };
    this.streams.set(id, updatedStream);
    return updatedStream;
  }
  
  async updateStreamStatus(id: number, status: string): Promise<Stream> {
    const stream = await this.getStream(id);
    if (!stream) throw new Error("Stream not found");
    
    const updatedStream = { 
      ...stream, 
      status,
      ...(status === 'ended' ? { endTime: new Date() } : {})
    };
    
    if (status === 'ended' && stream.startTime) {
      const duration = Math.floor((new Date().getTime() - stream.startTime.getTime()) / 1000);
      updatedStream.duration = duration;
    }
    
    this.streams.set(id, updatedStream);
    return updatedStream;
  }

  // Clip methods
  async createClip(insertClip: InsertClip): Promise<Clip> {
    const id = this.currentClipId++;
    const clip: Clip = { ...insertClip, id, createdAt: new Date(), viewCount: 0 };
    this.clips.set(id, clip);
    return clip;
  }
  
  async getClipsByUserId(userId: number): Promise<Clip[]> {
    return Array.from(this.clips.values()).filter(clip => clip.userId === userId);
  }
  
  async getClipsByStreamId(streamId: number): Promise<Clip[]> {
    return Array.from(this.clips.values()).filter(clip => clip.streamId === streamId);
  }

  // Analytics methods
  async createAnalytics(insertAnalytics: InsertAnalytics): Promise<Analytics> {
    const id = this.currentAnalyticsId++;
    const analytics: Analytics = { 
      ...insertAnalytics, 
      id, 
      date: new Date(),
      peakViewers: insertAnalytics.peakViewers || 0,
      avgWatchTime: insertAnalytics.avgWatchTime || 0,
      engagementRate: insertAnalytics.engagementRate || 0,
      newSubscribers: insertAnalytics.newSubscribers || 0
    };
    this.analytics.set(id, analytics);
    return analytics;
  }
  
  async getAnalyticsByStreamId(streamId: number): Promise<Analytics | undefined> {
    return Array.from(this.analytics.values()).find(a => a.streamId === streamId);
  }
  
  async updateAnalytics(id: number, data: Partial<InsertAnalytics>): Promise<Analytics> {
    const analytics = this.analytics.get(id);
    if (!analytics) throw new Error("Analytics not found");
    
    const updatedAnalytics = { ...analytics, ...data };
    this.analytics.set(id, updatedAnalytics);
    return updatedAnalytics;
  }
}

import { DatabaseStorage } from "./database-storage";
import { pool } from "./db";

async function initStorage(): Promise<IStorage> {
  try {
    await pool.query("SELECT 1");
    console.log("[storage] Using DatabaseStorage (PostgreSQL connected)");
    return new DatabaseStorage();
  } catch (e: any) {
    console.warn("[storage] Database unavailable, falling back to MemStorage:", e?.message || e);
    return new MemStorage();
  }
}

// Will be initialized to either DatabaseStorage or MemStorage depending on DB availability.
// Call initStorageAsync() in server startup before any requests are handled.
let _storage: IStorage = new MemStorage();
export const storage: IStorage = new Proxy({} as IStorage, {
  get(_target, prop) {
    return (_storage as any)[prop];
  }
});

export async function initStorageAsync() {
  _storage = await initStorage();
}
