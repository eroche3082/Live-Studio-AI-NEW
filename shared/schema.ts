import { pgTable, text, serial, integer, boolean, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// User accounts
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").notNull().unique(),
  displayName: text("display_name"),
  avatarUrl: text("avatar_url"),
  firebaseUid: text("firebase_uid").unique(),
  replitId: text("replit_id").unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  membership: text("membership").default("creator_basic").notNull(), // creator_basic, pro_streamer, broadcast_empire
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  preferences: json("preferences").$type<UserPreferences>().default({}).notNull(),
});

export type UserPreferences = {
  privacy?: {
    publicProfile?: boolean;
    showActivityStatus?: boolean;
    allowAnalyticsTracking?: boolean;
  };
  notifications?: {
    streamReminders?: boolean;
    newSubscribers?: boolean;
    streamComments?: boolean;
    productUpdates?: boolean;
  };
};

export const userPreferencesSchema = z.object({
  privacy: z.object({
    publicProfile: z.boolean().optional(),
    showActivityStatus: z.boolean().optional(),
    allowAnalyticsTracking: z.boolean().optional(),
  }).partial().optional(),
  notifications: z.object({
    streamReminders: z.boolean().optional(),
    newSubscribers: z.boolean().optional(),
    streamComments: z.boolean().optional(),
    productUpdates: z.boolean().optional(),
  }).partial().optional(),
}).strict();

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  stripeCustomerId: true,
  stripeSubscriptionId: true,
  preferences: true,
});

// Avatar hosts
export const avatars = pgTable("avatars", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  type: text("type").notNull(), // readyplayer, heygen, custom
  description: text("description"), // Detailed description of the avatar
  imageUrl: text("image_url"),
  voiceId: text("voice_id"), // elevenlabs voice id 
  personality: text("personality"),
  status: text("status").default("inactive").notNull(), // active, inactive, training
  customizations: json("customizations"), // for storing style, clothing, etc.
  model3dUrl: text("model_3d_url"), // URL to 3D model file
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAvatarSchema = createInsertSchema(avatars).omit({
  id: true,
  createdAt: true,
});

// Show/Stream definitions
export const shows = pgTable("shows", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  description: text("description"),
  scheduledStart: timestamp("scheduled_start"),
  scheduledEnd: timestamp("scheduled_end"),
  isRecurring: boolean("is_recurring").default(false),
  recurrencePattern: text("recurrence_pattern"), // daily, weekly, etc.
  status: text("status").default("draft").notNull(), // draft, scheduled, live, completed
  thumbnailUrl: text("thumbnail_url"),
  avatarIds: json("avatar_ids").$type<number[]>(), // array of avatar IDs used in this show
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertShowSchema = createInsertSchema(shows).omit({
  id: true,
  createdAt: true,
});

// Stream records
export const streams = pgTable("streams", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  showId: integer("show_id").references(() => shows.id),
  title: text("title").notNull(),
  startTime: timestamp("start_time").defaultNow().notNull(),
  endTime: timestamp("end_time"),
  status: text("status").default("scheduled").notNull(), // scheduled, live, ended
  viewCount: integer("view_count").default(0),
  duration: integer("duration").default(0), // in seconds
  platforms: json("platforms").$type<string[]>(), // youtube, tiktok, etc.
  streamKey: text("stream_key"),
  rtmpUrl: text("rtmp_url"),
  // MUX integration fields
  muxStreamId: text("mux_stream_id"),
  playbackId: text("playback_id"),
  isActive: boolean("is_active").default(false),
});

export const insertStreamSchema = createInsertSchema(streams).omit({
  id: true,
  startTime: true,
  endTime: true,
  viewCount: true,
  duration: true,
});

// Highlight clips
export const clips = pgTable("clips", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  streamId: integer("stream_id").references(() => streams.id),
  title: text("title").notNull(),
  description: text("description"),
  duration: integer("duration").notNull(), // in seconds
  url: text("url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  viewCount: integer("view_count").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  // MUX integration fields
  muxAssetId: text("mux_asset_id"),
  playbackId: text("playback_id"),
});

export const insertClipSchema = createInsertSchema(clips).omit({
  id: true,
  createdAt: true,
  viewCount: true,
});

// Analytics data
export const analytics = pgTable("analytics", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  streamId: integer("stream_id").references(() => streams.id),
  date: timestamp("date").defaultNow().notNull(),
  peakViewers: integer("peak_viewers").default(0),
  avgWatchTime: integer("avg_watch_time").default(0), // in seconds
  engagementRate: integer("engagement_rate").default(0), // percentage x 100
  newSubscribers: integer("new_subscribers").default(0),
  viewerData: json("viewer_data"), // time-series data for charts
});

export const insertAnalyticsSchema = createInsertSchema(analytics).omit({
  id: true,
  date: true,
});

// Export types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Avatar = typeof avatars.$inferSelect;
export type InsertAvatar = z.infer<typeof insertAvatarSchema>;

export type Show = typeof shows.$inferSelect;
export type InsertShow = z.infer<typeof insertShowSchema>;

export type Stream = typeof streams.$inferSelect;
export type InsertStream = z.infer<typeof insertStreamSchema>;

export type Clip = typeof clips.$inferSelect;
export type InsertClip = z.infer<typeof insertClipSchema>;

export type Analytics = typeof analytics.$inferSelect;
export type InsertAnalytics = z.infer<typeof insertAnalyticsSchema>;
