import type { Express, Request } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import multer, { type Multer } from "multer";
import path from "path";
import { storage } from "./storage";
import { telegramBotService } from "./telegram-bot";
import { 
  insertUserSchema, 
  insertMessageSchema, 
  insertInviteLinkSchema, 
  insertBotConfigSchema 
} from "@shared/schema";

// Extend Express Request type for file uploads
interface MulterRequest extends Request {
  file?: Express.Multer.File;
}

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req: any, file: any, cb: any) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'video/mp4', 'audio/webm', 'audio/ogg'];
    cb(null, allowedTypes.includes(file.mimetype));
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // WebSocket server setup
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws: WebSocket) => {
    console.log('WebSocket client connected');
    telegramBotService.addWebSocketClient(ws);
    
    ws.on('close', () => {
      console.log('WebSocket client disconnected');
      telegramBotService.removeWebSocketClient(ws);
    });
    
    ws.on('message', async (data: string) => {
      try {
        const message = JSON.parse(data);
        
        // Handle admin sending message to user
        if (message.type === 'send_message') {
          const success = await telegramBotService.sendMessage(
            message.telegramId,
            message.content,
            message.messageType,
            message.mediaUrl
          );
          
          if (success) {
            // Broadcast the sent message to all connected clients
            const broadcastData = {
              type: 'message_sent',
              telegramId: message.telegramId,
              content: message.content,
              messageType: message.messageType,
              mediaUrl: message.mediaUrl,
              timestamp: new Date().toISOString()
            };
            
            wss.clients.forEach((client) => {
              if (client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify(broadcastData));
              }
            });
          }
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });
  });

  // Dashboard stats
  app.get("/api/stats", async (req, res) => {
    try {
      const todayUsers = await storage.getUsersJoinedToday();
      const weeklyUsers = await storage.getUsersJoinedThisWeek();
      const totalUsers = await storage.getAllUsers();
      const onlineUsers = await storage.getOnlineUsers();
      const unreadMessages = await storage.getUnreadMessages();

      res.json({
        todayJoins: todayUsers.length,
        weeklyJoins: weeklyUsers.length,
        totalUsers: totalUsers.length,
        onlineUsers: onlineUsers.length,
        unreadMessages: unreadMessages.length
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Users API
  app.get("/api/users", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.patch("/api/users/:id", async (req, res) => {
    try {
      const updates = req.body;
      const user = await storage.updateUser(req.params.id, updates);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  // Messages API
  app.get("/api/messages/:telegramId", async (req, res) => {
    try {
      const messages = await storage.getMessagesByTelegramId(req.params.telegramId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post("/api/messages", async (req, res) => {
    try {
      const messageData = insertMessageSchema.parse(req.body);
      const message = await storage.createMessage(messageData);
      
      // If it's an admin message, send via Telegram bot
      if (messageData.isFromAdmin) {
        const success = await telegramBotService.sendMessage(
          messageData.telegramId,
          messageData.content || '',
          messageData.messageType,
          messageData.mediaUrl || undefined
        );
        
        if (!success) {
          return res.status(500).json({ message: "Failed to send message via Telegram" });
        }
      }
      
      res.json(message);
    } catch (error) {
      res.status(400).json({ message: "Invalid message data" });
    }
  });

  app.patch("/api/messages/:id/read", async (req, res) => {
    try {
      const message = await storage.markMessageAsRead(req.params.id);
      if (!message) {
        return res.status(404).json({ message: "Message not found" });
      }
      res.json(message);
    } catch (error) {
      res.status(500).json({ message: "Failed to mark message as read" });
    }
  });

  app.get("/api/messages/unread/count", async (req, res) => {
    try {
      const unreadMessages = await storage.getUnreadMessages();
      res.json({ count: unreadMessages.length });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch unread count" });
    }
  });

  // Recent activity
  app.get("/api/recent-activity", async (req, res) => {
    try {
      const recentMessages = await storage.getRecentMessages(10);
      const recentUsers = await storage.getUsersJoinedToday();
      
      const activity = [
        ...recentMessages.map(msg => ({
          type: 'message',
          timestamp: msg.timestamp,
          data: msg
        })),
        ...recentUsers.map(user => ({
          type: 'user_join',
          timestamp: user.joinDate,
          data: user
        }))
      ].sort((a, b) => (b.timestamp?.getTime() || 0) - (a.timestamp?.getTime() || 0))
        .slice(0, 10);
      
      res.json(activity);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch recent activity" });
    }
  });

  // Invite Links API
  app.get("/api/invite-links", async (req, res) => {
    try {
      const links = await storage.getAllInviteLinks();
      res.json(links);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch invite links" });
    }
  });

  app.post("/api/invite-links", async (req, res) => {
    try {
      const linkData = insertInviteLinkSchema.parse(req.body);
      
      // Generate unique link code
      const linkCode = `INV${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
      
      const link = await storage.createInviteLink({
        ...linkData,
        linkCode
      });
      
      res.json(link);
    } catch (error) {
      res.status(400).json({ message: "Invalid invite link data" });
    }
  });

  app.delete("/api/invite-links/:id", async (req, res) => {
    try {
      const link = await storage.updateInviteLink(req.params.id, { isActive: false });
      if (!link) {
        return res.status(404).json({ message: "Invite link not found" });
      }
      res.json(link);
    } catch (error) {
      res.status(500).json({ message: "Failed to delete invite link" });
    }
  });

  app.post("/api/invite-links/:code/click", async (req, res) => {
    try {
      await storage.incrementLinkClicks(req.params.code);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to increment click count" });
    }
  });

  // Bot Configuration API
  app.get("/api/bot-config", async (req, res) => {
    try {
      const config = await storage.getBotConfig();
      if (!config) {
        return res.status(404).json({ message: "Bot configuration not found" });
      }
      res.json(config);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch bot configuration" });
    }
  });

  app.post("/api/bot-config", async (req, res) => {
    try {
      const configData = insertBotConfigSchema.parse(req.body);
      
      // Test bot connection if token is provided
      if (configData.botToken) {
        const isValid = await telegramBotService.testConnection(configData.botToken);
        if (!isValid) {
          return res.status(400).json({ message: "Invalid bot token" });
        }
      }
      
      let config = await storage.getBotConfig();
      
      if (config) {
        config = await storage.updateBotConfig(configData);
      } else {
        config = await storage.createBotConfig(configData);
      }
      
      // Initialize bot with new token
      if (configData.botToken) {
        await telegramBotService.initializeBot(configData.botToken);
      }
      
      res.json(config);
    } catch (error) {
      console.error('Bot config error:', error);
      res.status(400).json({ message: "Invalid bot configuration data" });
    }
  });

  app.post("/api/bot-config/test-connection", async (req, res) => {
    try {
      const { botToken } = req.body;
      if (!botToken) {
        return res.status(400).json({ message: "Bot token is required" });
      }
      
      const isValid = await telegramBotService.testConnection(botToken);
      res.json({ valid: isValid });
    } catch (error) {
      res.status(500).json({ message: "Failed to test bot connection" });
    }
  });

  // File upload endpoint
  app.post("/api/upload", upload.single('file'), (req: MulterRequest, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ 
      url: fileUrl,
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype
    });
  });

  // Serve uploaded files
  app.use('/uploads', express.static('uploads'));

  return httpServer;
}
