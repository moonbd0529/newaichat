export interface TelegramBotConfig {
  token: string;
  username: string;
}

export class TelegramHelper {
  static generateInviteUrl(botUsername: string, inviteCode: string): string {
    return `https://t.me/${botUsername}?start=${inviteCode}`;
  }

  static validateBotToken(token: string): boolean {
    // Basic validation for Telegram bot token format
    const botTokenRegex = /^\d+:[A-Za-z0-9_-]+$/;
    return botTokenRegex.test(token);
  }

  static extractBotUsername(token: string): string | null {
    // In a real implementation, you'd make an API call to get bot info
    // For now, return a placeholder
    return null;
  }

  static formatMessageForDisplay(message: any): string {
    switch (message.messageType) {
      case 'photo':
        return message.content ? `📷 ${message.content}` : '📷 Photo';
      case 'video':
        return message.content ? `🎥 ${message.content}` : '🎥 Video';
      case 'voice':
        return '🎤 Voice message';
      case 'sticker':
        return '🎯 Sticker';
      case 'gif':
        return message.content ? `🎬 ${message.content}` : '🎬 GIF';
      default:
        return message.content || 'Message';
    }
  }

  static getMessageIcon(messageType: string): string {
    switch (messageType) {
      case 'photo':
        return 'fas fa-image';
      case 'video':
        return 'fas fa-video';
      case 'voice':
        return 'fas fa-microphone';
      case 'sticker':
        return 'fas fa-smile';
      case 'gif':
        return 'fas fa-gif';
      default:
        return 'fas fa-comment';
    }
  }
}
