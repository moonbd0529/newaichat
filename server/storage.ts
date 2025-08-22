import { 
  type User, 
  type InsertUser, 
  type Message, 
  type InsertMessage,
  type InviteLink,
  type InsertInviteLink,
  type BotConfig,
  type InsertBotConfig
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByTelegramId(telegramId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  getUsersJoinedToday(): Promise<User[]>;
  getUsersJoinedThisWeek(): Promise<User[]>;
  getOnlineUsers(): Promise<User[]>;
  
  // Message methods
  getMessage(id: string): Promise<Message | undefined>;
  getMessagesByTelegramId(telegramId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  markMessageAsRead(id: string): Promise<Message | undefined>;
  getUnreadMessages(): Promise<Message[]>;
  getRecentMessages(limit?: number): Promise<Message[]>;
  
  // Invite link methods
  getInviteLink(id: string): Promise<InviteLink | undefined>;
  getInviteLinkByCode(code: string): Promise<InviteLink | undefined>;
  createInviteLink(link: InsertInviteLink & { linkCode: string }): Promise<InviteLink>;
  updateInviteLink(id: string, updates: Partial<InviteLink>): Promise<InviteLink | undefined>;
  getAllInviteLinks(): Promise<InviteLink[]>;
  incrementLinkUsage(code: string): Promise<void>;
  incrementLinkClicks(code: string): Promise<void>;
  
  // Bot config methods
  getBotConfig(): Promise<BotConfig | undefined>;
  createBotConfig(config: InsertBotConfig): Promise<BotConfig>;
  updateBotConfig(updates: Partial<BotConfig>): Promise<BotConfig | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private messages: Map<string, Message>;
  private inviteLinks: Map<string, InviteLink>;
  private botConfig: BotConfig | undefined;

  constructor() {
    this.users = new Map();
    this.messages = new Map();
    this.inviteLinks = new Map();
    this.botConfig = undefined;
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByTelegramId(telegramId: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.telegramId === telegramId);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id, 
      joinDate: new Date(),
      isOnline: true,
      lastSeen: new Date(),
      username: insertUser.username || null,
      firstName: insertUser.firstName || null,
      lastName: insertUser.lastName || null,
      fullName: insertUser.fullName || null,
      inviteLink: insertUser.inviteLink || null
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, ...updates };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async getUsersJoinedToday(): Promise<User[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return Array.from(this.users.values()).filter(user => 
      user.joinDate && user.joinDate >= today
    );
  }

  async getUsersJoinedThisWeek(): Promise<User[]> {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    return Array.from(this.users.values()).filter(user => 
      user.joinDate && user.joinDate >= weekAgo
    );
  }

  async getOnlineUsers(): Promise<User[]> {
    return Array.from(this.users.values()).filter(user => user.isOnline);
  }

  // Message methods
  async getMessage(id: string): Promise<Message | undefined> {
    return this.messages.get(id);
  }

  async getMessagesByTelegramId(telegramId: string): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(msg => msg.telegramId === telegramId)
      .sort((a, b) => (a.timestamp?.getTime() || 0) - (b.timestamp?.getTime() || 0));
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      id,
      telegramId: insertMessage.telegramId,
      content: insertMessage.content || null,
      mediaUrl: insertMessage.mediaUrl || null,
      mediaFiles: (insertMessage as any).mediaFiles || null, // Handle grouped media
      messageType: insertMessage.messageType,
      isFromAdmin: insertMessage.isFromAdmin || false,
      timestamp: new Date(),
      isRead: false
    };
    this.messages.set(id, message);
    return message;
  }

  async markMessageAsRead(id: string): Promise<Message | undefined> {
    const message = this.messages.get(id);
    if (!message) return undefined;
    
    const updatedMessage = { ...message, isRead: true };
    this.messages.set(id, updatedMessage);
    return updatedMessage;
  }

  async getUnreadMessages(): Promise<Message[]> {
    return Array.from(this.messages.values()).filter(msg => !msg.isRead && !msg.isFromAdmin);
  }

  async getRecentMessages(limit: number = 10): Promise<Message[]> {
    return Array.from(this.messages.values())
      .sort((a, b) => (b.timestamp?.getTime() || 0) - (a.timestamp?.getTime() || 0))
      .slice(0, limit);
  }

  // Invite link methods
  async getInviteLink(id: string): Promise<InviteLink | undefined> {
    return this.inviteLinks.get(id);
  }

  async getInviteLinkByCode(code: string): Promise<InviteLink | undefined> {
    return Array.from(this.inviteLinks.values()).find(link => link.linkCode === code);
  }

  async createInviteLink(insertLink: InsertInviteLink & { linkCode: string }): Promise<InviteLink> {
    const id = randomUUID();
    const link: InviteLink = { 
      ...insertLink, 
      id, 
      createdAt: new Date(),
      usageCount: 0,
      clickCount: 0,
      isActive: insertLink.isActive ?? true
    };
    this.inviteLinks.set(id, link);
    return link;
  }

  async updateInviteLink(id: string, updates: Partial<InviteLink>): Promise<InviteLink | undefined> {
    const link = this.inviteLinks.get(id);
    if (!link) return undefined;
    
    const updatedLink = { ...link, ...updates };
    this.inviteLinks.set(id, updatedLink);
    return updatedLink;
  }

  async getAllInviteLinks(): Promise<InviteLink[]> {
    return Array.from(this.inviteLinks.values());
  }

  async incrementLinkUsage(code: string): Promise<void> {
    const link = Array.from(this.inviteLinks.values()).find(l => l.linkCode === code);
    if (link) {
      const updated = { ...link, usageCount: (link.usageCount || 0) + 1 };
      this.inviteLinks.set(link.id, updated);
    }
  }

  async incrementLinkClicks(code: string): Promise<void> {
    const link = Array.from(this.inviteLinks.values()).find(l => l.linkCode === code);
    if (link) {
      const updated = { ...link, clickCount: (link.clickCount || 0) + 1 };
      this.inviteLinks.set(link.id, updated);
    }
  }

  // Bot config methods
  async getBotConfig(): Promise<BotConfig | undefined> {
    return this.botConfig;
  }

  async createBotConfig(insertConfig: InsertBotConfig): Promise<BotConfig> {
    const id = randomUUID();
    const config: BotConfig = { 
      ...insertConfig, 
      id, 
      updatedAt: new Date(),
      autoResponse: insertConfig.autoResponse || null,
      autoResponseEnabled: insertConfig.autoResponseEnabled || null,
      commands: insertConfig.commands || '[]',
      notifyNewUsers: insertConfig.notifyNewUsers || null,
      notifyNewMessages: insertConfig.notifyNewMessages || null,
      soundNotifications: insertConfig.soundNotifications || null
    };
    this.botConfig = config;
    return config;
  }

  async updateBotConfig(updates: Partial<BotConfig>): Promise<BotConfig | undefined> {
    if (!this.botConfig) return undefined;
    
    this.botConfig = { 
      ...this.botConfig, 
      ...updates, 
      updatedAt: new Date()
    };
    return this.botConfig;
  }
}

export const storage = new MemStorage();
