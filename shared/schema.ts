import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  telegramId: text("telegram_id").notNull().unique(),
  username: text("username"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  fullName: text("full_name"),
  joinDate: timestamp("join_date").defaultNow(),
  inviteLink: text("invite_link"),
  isOnline: boolean("is_online").default(false),
  lastSeen: timestamp("last_seen"),
});

export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  telegramId: text("telegram_id").notNull(),
  content: text("content"),
  messageType: text("message_type").notNull(), // text, photo, video, voice, gif, sticker, grouped_media
  mediaUrl: text("media_url"),
  mediaFiles: jsonb("media_files"), // For grouped media messages
  isFromAdmin: boolean("is_from_admin").default(false),
  timestamp: timestamp("timestamp").defaultNow(),
  isRead: boolean("is_read").default(false),
});

export const inviteLinks = pgTable("invite_links", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  linkCode: text("link_code").notNull().unique(),
  label: text("label").notNull(),
  botToken: text("bot_token").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  isActive: boolean("is_active").default(true),
  usageCount: integer("usage_count").default(0),
  clickCount: integer("click_count").default(0),
});

export const botConfig = pgTable("bot_config", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  botToken: text("bot_token").notNull(),
  welcomeMessage: text("welcome_message").notNull(),
  autoResponse: text("auto_response"),
  autoResponseEnabled: boolean("auto_response_enabled").default(false),
  commands: jsonb("commands").default('[]'),
  notifyNewUsers: boolean("notify_new_users").default(true),
  notifyNewMessages: boolean("notify_new_messages").default(true),
  soundNotifications: boolean("sound_notifications").default(true),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true, joinDate: true });
export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, timestamp: true });
export const insertInviteLinkSchema = createInsertSchema(inviteLinks).omit({ id: true, linkCode: true, createdAt: true, usageCount: true, clickCount: true });
export const insertBotConfigSchema = createInsertSchema(botConfig).omit({ id: true, updatedAt: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type InviteLink = typeof inviteLinks.$inferSelect;
export type InsertInviteLink = z.infer<typeof insertInviteLinkSchema>;
export type BotConfig = typeof botConfig.$inferSelect;
export type InsertBotConfig = z.infer<typeof insertBotConfigSchema>;
