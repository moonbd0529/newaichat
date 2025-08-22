import TelegramBot from 'node-telegram-bot-api';
import { storage } from './storage';
import { WebSocket } from 'ws';

interface TelegramBotManager {
  bot: TelegramBot | null;
  token: string | null;
  wsClients: Set<WebSocket>;
}

class TelegramBotService {
  private botInstance: TelegramBotManager = {
    bot: null,
    token: null,
    wsClients: new Set()
  };

  addWebSocketClient(ws: WebSocket) {
    this.botInstance.wsClients.add(ws);
  }

  removeWebSocketClient(ws: WebSocket) {
    this.botInstance.wsClients.delete(ws);
  }

  private broadcastToClients(data: any) {
    this.botInstance.wsClients.forEach(ws => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(data));
      }
    });
  }

  async initializeBot(token: string): Promise<boolean> {
    try {
      if (this.botInstance.bot && this.botInstance.token === token) {
        return true; // Bot already initialized with this token
      }

      // Stop existing bot if running
      if (this.botInstance.bot) {
        this.botInstance.bot.stopPolling();
      }

      const bot = new TelegramBot(token, { polling: true });
      this.botInstance.bot = bot;
      this.botInstance.token = token;

      // Test the bot
      await bot.getMe();

      this.setupBotHandlers();
      return true;
    } catch (error) {
      console.error('Failed to initialize Telegram bot:', error);
      return false;
    }
  }

  private setupBotHandlers() {
    if (!this.botInstance.bot) return;

    const bot = this.botInstance.bot;

    // Handle /start command
    bot.onText(/\/start(.*)/, async (msg, match) => {
      const chatId = msg.chat.id;
      const telegramId = msg.from?.id.toString() || '';
      const inviteCode = match?.[1]?.trim();

      try {
        // Check if user already exists
        let user = await storage.getUserByTelegramId(telegramId);
        
        if (!user) {
          // Create new user
          const userData = {
            telegramId,
            username: msg.from?.username || '',
            firstName: msg.from?.first_name || '',
            lastName: msg.from?.last_name || '',
            fullName: `${msg.from?.first_name || ''} ${msg.from?.last_name || ''}`.trim(),
            inviteLink: inviteCode || '',
            isOnline: true,
            lastSeen: new Date()
          };

          user = await storage.createUser(userData);

          // Update invite link usage
          if (inviteCode) {
            await storage.incrementLinkUsage(inviteCode);
          }

          // Broadcast new user to admin clients
          this.broadcastToClients({
            type: 'new_user',
            user
          });
        } else {
          // Update user status
          await storage.updateUser(user.id, {
            isOnline: true,
            lastSeen: new Date()
          });
        }

        // Send welcome message
        const config = await storage.getBotConfig();
        const welcomeMessage = config?.welcomeMessage || 'Welcome to our bot! How can I help you today?';
        
        await bot.sendMessage(chatId, welcomeMessage);

      } catch (error) {
        console.error('Error handling /start command:', error);
        await bot.sendMessage(chatId, 'Welcome! There was an error setting up your account, but you can still chat with us.');
      }
    });

    // Handle all messages
    bot.on('message', async (msg) => {
      const chatId = msg.chat.id;
      const telegramId = msg.from?.id.toString() || '';

      // Skip if this is a command we've already handled
      if (msg.text?.startsWith('/start')) return;

      try {
        let messageType = 'text';
        let content = msg.text || '';
        let mediaUrl = '';

        // Handle different message types
        if (msg.photo) {
          messageType = 'photo';
          const photo = msg.photo[msg.photo.length - 1]; // Get highest resolution
          const fileLink = await bot.getFileLink(photo.file_id);
          mediaUrl = fileLink;
          content = msg.caption || '';
        } else if (msg.video) {
          messageType = 'video';
          const fileLink = await bot.getFileLink(msg.video.file_id);
          mediaUrl = fileLink;
          content = msg.caption || '';
        } else if (msg.voice) {
          messageType = 'voice';
          const fileLink = await bot.getFileLink(msg.voice.file_id);
          mediaUrl = fileLink;
        } else if (msg.sticker) {
          messageType = 'sticker';
          const fileLink = await bot.getFileLink(msg.sticker.file_id);
          mediaUrl = fileLink;
        } else if (msg.animation) {
          messageType = 'gif';
          const fileLink = await bot.getFileLink(msg.animation.file_id);
          mediaUrl = fileLink;
          content = msg.caption || '';
        }

        // Save message to storage
        const message = await storage.createMessage({
          telegramId,
          content,
          messageType,
          mediaUrl,
          isFromAdmin: false
        });

        // Update user's last seen
        const user = await storage.getUserByTelegramId(telegramId);
        if (user) {
          await storage.updateUser(user.id, {
            isOnline: true,
            lastSeen: new Date()
          });
        }

        // Broadcast new message to admin clients
        this.broadcastToClients({
          type: 'new_message',
          message,
          user
        });

        // Send auto-response if enabled
        const config = await storage.getBotConfig();
        if (config?.autoResponseEnabled && config.autoResponse) {
          await bot.sendMessage(chatId, config.autoResponse);
        }

      } catch (error) {
        console.error('Error handling message:', error);
      }
    });

    // Handle bot errors
    bot.on('polling_error', (error) => {
      console.error('Telegram bot polling error:', error);
    });
  }

  async sendMessage(telegramId: string, content: string, messageType: string = 'text', mediaUrl?: string): Promise<boolean> {
    if (!this.botInstance.bot) {
      console.error('Bot not initialized');
      return false;
    }

    try {
      const bot = this.botInstance.bot;
      let sentMessage;

      switch (messageType) {
        case 'photo':
          if (mediaUrl) {
            sentMessage = await bot.sendPhoto(telegramId, mediaUrl, { caption: content });
          } else {
            sentMessage = await bot.sendMessage(telegramId, content);
          }
          break;
        case 'video':
          if (mediaUrl) {
            sentMessage = await bot.sendVideo(telegramId, mediaUrl, { caption: content });
          } else {
            sentMessage = await bot.sendMessage(telegramId, content);
          }
          break;
        case 'voice':
          if (mediaUrl) {
            sentMessage = await bot.sendVoice(telegramId, mediaUrl);
          } else {
            sentMessage = await bot.sendMessage(telegramId, content);
          }
          break;
        default:
          sentMessage = await bot.sendMessage(telegramId, content);
      }

      // Save admin message to storage
      await storage.createMessage({
        telegramId,
        content,
        messageType,
        mediaUrl,
        isFromAdmin: true
      });

      return true;
    } catch (error) {
      console.error('Error sending message:', error);
      return false;
    }
  }

  async testConnection(token: string): Promise<boolean> {
    try {
      const testBot = new TelegramBot(token);
      await testBot.getMe();
      return true;
    } catch (error) {
      console.error('Bot connection test failed:', error);
      return false;
    }
  }

  getBotInfo() {
    return {
      isActive: !!this.botInstance.bot,
      token: this.botInstance.token
    };
  }
}

export const telegramBotService = new TelegramBotService();
