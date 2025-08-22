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
  }
  // Remove fileFilter temporarily to debug
});

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Add a simple test endpoint to debug multer
  app.post("/api/test-upload", upload.single('file'), (req: MulterRequest, res) => {
    console.log('=== TEST UPLOAD ENDPOINT ===');
    console.log('Request method:', req.method);
    console.log('Request URL:', req.url);
    console.log('Request headers:', req.headers);
    console.log('Request body:', req.body);
    console.log('Request file:', req.file);
    console.log('MulterRequest interface:', req.hasOwnProperty('file'));
    
    if (!req.file) {
      console.log('No file in request - multer did not process the file');
      return res.status(400).json({ 
        message: "No file uploaded",
        debug: {
          hasFile: !!req.file,
          bodyKeys: Object.keys(req.body || {}),
          headers: req.headers
        }
      });
    }
    
    console.log('File processed successfully by multer');
    res.json({ 
      message: "File uploaded successfully",
      file: {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        filename: req.file.filename
      }
    });
  });
  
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
      // Extract mediaFiles before schema validation since it's not in the schema
      const { mediaFiles, ...messageDataWithoutMediaFiles } = req.body;
      
      const messageData = insertMessageSchema.parse(messageDataWithoutMediaFiles);
      
      // Debug logging for media messages
      if (messageData.mediaUrl && messageData.mediaUrl.trim()) {
        console.log('Media message received:', {
          content: messageData.content,
          mediaUrl: messageData.mediaUrl,
          messageType: messageData.messageType,
          isFromAdmin: messageData.isFromAdmin
        });
      }
      
      // Debug logging for grouped media
      if (req.body.messageType === 'grouped_media' && mediaFiles) {
        console.log('Grouped media message received:', {
          content: req.body.content,
          messageType: req.body.messageType,
          mediaFilesCount: mediaFiles.length,
          isFromAdmin: req.body.isFromAdmin
        });
      }
      
      // Check for duplicate messages (same content, mediaUrl, telegramId, and timestamp within 5 seconds)
      if (messageData.mediaUrl && messageData.mediaUrl.trim()) {
        const existingMessages = await storage.getMessagesByTelegramId(messageData.telegramId);
        const fiveSecondsAgo = new Date(Date.now() - 5000);
        
        const isDuplicate = existingMessages.some(msg => 
          msg.content === messageData.content &&
          msg.mediaUrl === messageData.mediaUrl &&
          msg.isFromAdmin === messageData.isFromAdmin &&
          msg.timestamp && msg.timestamp > fiveSecondsAgo
        );
        
        if (isDuplicate) {
          console.log('Duplicate message detected, skipping creation');
          return res.status(409).json({ message: "Duplicate message detected" });
        }
      }
      
      // Ensure proper message type for media messages
      if (messageData.mediaUrl && messageData.mediaUrl.trim()) {
        // Determine message type from file extension if not specified
        if (!messageData.messageType || messageData.messageType === 'text') {
          const fileExtension = path.extname(messageData.mediaUrl).toLowerCase();
          if (['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'].includes(fileExtension)) {
            messageData.messageType = 'photo';
          } else if (['.mp4', '.webm', '.ogg', '.avi', '.mov'].includes(fileExtension)) {
            messageData.messageType = 'video';
          } else if (['.mp3', '.wav', '.ogg', '.m4a'].includes(fileExtension)) {
            messageData.messageType = 'voice';
          } else {
            messageData.messageType = 'document';
          }
        }
      }
      
      // Handle grouped media messages
      if (req.body.messageType === 'grouped_media' && mediaFiles) {
        // For grouped media, we'll store the media files in the mediaFiles field
        // and set a placeholder mediaUrl for compatibility
        messageData.mediaUrl = '/grouped-media/' + Date.now();
        messageData.messageType = 'grouped_media';
      }
      
      const message = await storage.createMessage({
        ...messageData,
        content: messageData.content || null, // Don't set content to filename if empty
        mediaFiles: mediaFiles || null // Include mediaFiles for grouped media
      });
      
      // If it's an admin message, send via Telegram bot
      if (messageData.isFromAdmin) {
        try {
          const success = await telegramBotService.sendMessage(
            messageData.telegramId,
            messageData.content || '',
            messageData.messageType,
            messageData.mediaUrl || undefined,
            mediaFiles || undefined // Pass mediaFiles for grouped media
          );
          
          if (!success) {
            console.error('Failed to send message via Telegram bot');
            // Don't return error, just log it - the message is still saved
          }
        } catch (telegramError) {
          console.error('Telegram bot error:', telegramError);
          // Don't return error, just log it - the message is still saved
        }
      }
      
      res.json(message);
    } catch (error) {
      console.error('Message creation error:', error);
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

  // Get unread count for specific user
  app.get("/api/messages/unread/count/:telegramId", async (req, res) => {
    try {
      const { telegramId } = req.params;
      const userMessages = await storage.getMessagesByTelegramId(telegramId);
      const unreadCount = userMessages.filter(msg => !msg.isRead && !msg.isFromAdmin).length;
      res.json({ count: unreadCount });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user unread count" });
    }
  });

  // Get unread counts for all users (bulk endpoint)
  app.get("/api/messages/unread/counts", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const counts: Record<string, number> = {};
      
      for (const user of users) {
        const userMessages = await storage.getMessagesByTelegramId(user.telegramId);
        const unreadCount = userMessages.filter(msg => !msg.isRead && !msg.isFromAdmin).length;
        counts[user.telegramId] = unreadCount;
      }
      
      res.json(counts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user unread counts" });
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
      
      // Validate bot token (skip validation for empty tokens during testing)
      if (linkData.botToken && linkData.botToken.trim()) {
        const isValid = await telegramBotService.testConnection(linkData.botToken);
        if (!isValid) {
          return res.status(400).json({ message: "Invalid bot token. Please check your bot token and try again." });
        }
        
        // Auto-initialize the bot with this token
        await telegramBotService.initializeBot(linkData.botToken);
        
        // Auto-update bot configuration if it doesn't exist
        let botConfig = await storage.getBotConfig();
        if (!botConfig) {
          botConfig = await storage.createBotConfig({
            botToken: linkData.botToken,
            welcomeMessage: 'Welcome to our bot! How can I help you today?',
            autoResponse: '',
            autoResponseEnabled: false,
            commands: '[]',
            notifyNewUsers: true,
            notifyNewMessages: true,
            soundNotifications: true
          });
        } else if (botConfig.botToken !== linkData.botToken) {
          // Update bot token if it changed
          botConfig = await storage.updateBotConfig({
            botToken: linkData.botToken
          });
          // Re-initialize bot with new token
          await telegramBotService.initializeBot(linkData.botToken);
        }
      }
      
      // Generate unique link code
      const linkCode = `INV${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
      
      const link = await storage.createInviteLink({
        ...linkData,
        linkCode
      });
      
      res.json(link);
    } catch (error: any) {
      console.error('Invite link creation error:', error);
      if (error.errors) {
        // Zod validation error
        res.status(400).json({ 
          message: "Validation failed", 
          errors: error.errors 
        });
      } else {
        res.status(400).json({ message: error.message || "Invalid invite link data" });
      }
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
        // Return default config if none exists
        return res.json({
          id: 'default',
          botToken: '',
          welcomeMessage: 'Welcome to our bot! How can I help you today?',
          autoResponse: '',
          autoResponseEnabled: false,
          commands: '[]',
          notifyNewUsers: true,
          notifyNewMessages: true,
          soundNotifications: true,
          updatedAt: new Date()
        });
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

  app.get("/api/bot-username", async (req, res) => {
    try {
      // First try to get username from initialized bot
      let username = await telegramBotService.getBotUsername();
      
      // If not available, try to get from stored bot config
      if (!username) {
        const botConfig = await storage.getBotConfig();
        if (botConfig?.botToken) {
          username = await telegramBotService.getBotUsernameFromToken(botConfig.botToken);
        }
      }
      
      if (!username) {
        return res.status(404).json({ message: "Bot not configured or username not available" });
      }
      
      res.json({ username });
    } catch (error) {
      res.status(500).json({ message: "Failed to get bot username" });
    }
  });

  // File upload endpoint
  app.post("/api/upload", upload.single('file'), (req: MulterRequest, res) => {
    console.log('Upload endpoint called');
    console.log('Request body:', req.body);
    console.log('Request file:', req.file);
    console.log('Request headers:', req.headers);
    
    if (!req.file) {
      console.log('No file in request');
      return res.status(400).json({ message: "No file uploaded" });
    }
    
    try {
      console.log('File received:', {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        filename: req.file.filename,
        path: req.file.path
      });
      
      // Validate file type
      const allowedTypes = [
        'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/bmp',
        'video/mp4', 'video/webm', 'video/ogg', 'video/avi', 'video/mov',
        'audio/mpeg', 'audio/mp3', 'audio/ogg', 'audio/wav', 'audio/m4a',
        'application/pdf', 'text/plain', 'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ];
      
      if (!allowedTypes.includes(req.file.mimetype)) {
        console.log('MIME type not in allowed list:', req.file.mimetype);
        // Check file extension as fallback
        const fileExtension = path.extname(req.file.originalname).toLowerCase();
        const allowedExtensions = [
          '.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp',
          '.mp4', '.webm', '.ogg', '.avi', '.mov',
          '.mp3', '.wav', '.ogg', '.m4a',
          '.pdf', '.txt', '.doc', '.docx'
        ];
        
        if (!allowedExtensions.includes(fileExtension)) {
          console.log('File extension not allowed:', fileExtension);
          return res.status(400).json({ 
            message: "File type not supported",
            supportedTypes: allowedTypes,
            supportedExtensions: allowedExtensions,
            receivedMimeType: req.file.mimetype,
            receivedExtension: fileExtension
          });
        } else {
          console.log('File accepted based on extension:', fileExtension);
        }
      }
      
      // Validate file size (10MB limit)
      if (req.file.size > 10 * 1024 * 1024) {
        console.log('File too large:', req.file.size);
        return res.status(400).json({ 
          message: "File too large. Maximum size is 10MB" 
        });
      }
      
      const fileUrl = `/uploads/${req.file.filename}`;
      console.log('File URL generated:', fileUrl);
      
      // Determine message type based on MIME type
      let messageType = 'document';
      if (req.file.mimetype.startsWith('image/')) {
        messageType = 'photo';
      } else if (req.file.mimetype.startsWith('video/')) {
        messageType = 'video';
      } else if (req.file.mimetype.startsWith('audio/')) {
        messageType = 'voice';
      } else if (req.file.mimetype === 'application/pdf') {
        messageType = 'document';
      } else if (req.file.mimetype.startsWith('text/')) {
        messageType = 'text';
      }
      
      // Also check file extension for better detection
      const fileExtension = path.extname(req.file.originalname).toLowerCase();
      if (['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'].includes(fileExtension)) {
        messageType = 'photo';
      } else if (['.mp4', '.webm', '.ogg', '.avi', '.mov'].includes(fileExtension)) {
        messageType = 'video';
      } else if (['.mp3', '.wav', '.ogg', '.m4a'].includes(fileExtension)) {
        messageType = 'voice';
      }
      
      console.log('Message type determined:', messageType);
      
      const response = { 
        url: fileUrl,
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        messageType,
        success: true
      };
      
      console.log('Upload response:', response);
      res.json(response);
    } catch (error) {
      console.error('File upload error:', error);
      res.status(500).json({ 
        message: "File upload failed",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Serve uploaded files
  app.use('/uploads', express.static('uploads'));

  // Thumbnail generation for videos
  app.get('/uploads/:filename', (req, res, next) => {
    const filename = req.params.filename;
    const filePath = path.join(process.cwd(), 'uploads', filename);
    
    // Check if thumbnail is requested
    if (req.query.thumb === 'true') {
      const videoPath = filePath.replace(/\?.*$/, '');
      const thumbnailPath = videoPath.replace(/\.[^/.]+$/, '_thumb.jpg');
      
      // For now, just serve the original file
      // In production, you'd generate actual thumbnails using ffmpeg
      res.sendFile(videoPath, (err) => {
        if (err) {
          // Fallback to original file
          res.sendFile(filePath);
        }
      });
    } else {
      next();
    }
  });

  return httpServer;
}
