# 🤖 BotLinkConnect

A powerful Telegram bot management platform with admin dashboard, media sharing, and real-time messaging capabilities.

## ✨ Features

- **🤖 Telegram Bot Integration** - Connect and manage your Telegram bots
- **📱 Admin Dashboard** - Beautiful React-based admin interface
- **📤 Media Sharing** - Support for images, videos, audio, and documents
- **📨 Real-time Messaging** - WebSocket-based real-time communication
- **👥 User Management** - Track users, invite links, and analytics
- **🔔 Notifications** - Sound alerts and unread message indicators
- **📊 Analytics** - User statistics and message insights
- **🌐 Web Interface** - Modern, responsive web application

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Git

### Installation

```bash
# Clone the repository
git clone https://github.com/moonbd0529/newaichat.git
cd newaichat

# Install dependencies
npm install

# Start development servers
npm run dev:full

# Build for production
npm run build

# Start production server
npm start
```

## 📱 Usage

### Development Mode
```bash
# Start both backend and frontend
npm run dev:full

# Start only backend
npm run dev

# Start only frontend
npm run dev:client
```

### Production Mode
```bash
# Build the project
npm run build

# Start production server
npm start
```

## 🌐 Deployment

### Single Command Deployment
```bash
npm run deploy
```

This will automatically:
- Deploy backend to Railway
- Deploy frontend to Netlify
- Update configuration files
- Provide deployment URLs

### Manual Deployment
See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions.

## 🏗️ Project Structure

```
BotLinkConnect/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── hooks/         # Custom React hooks
│   │   ├── pages/         # Page components
│   │   └── lib/           # Utility libraries
├── server/                 # Express backend
│   ├── routes.ts          # API routes
│   ├── telegram-bot.ts    # Telegram bot service
│   └── storage.ts         # Data storage
├── shared/                 # Shared schemas and types
├── dist/                   # Production build output
└── uploads/                # File uploads directory
```

## 🔧 Configuration

### Environment Variables
```bash
# Development
NODE_ENV=development

# Production
NODE_ENV=production
VITE_API_BASE_URL=https://your-backend-url.com
VITE_WS_BASE_URL=wss://your-backend-url.com
```

### Bot Configuration
1. Get your Telegram bot token from [@BotFather](https://t.me/botfather)
2. Add the token in the admin dashboard
3. Configure welcome messages and auto-responses

## 📡 API Endpoints

### Core APIs
- `GET /api/stats` - Dashboard statistics
- `GET /api/users` - User management
- `GET /api/messages/:telegramId` - User messages
- `POST /api/messages` - Send messages
- `POST /api/upload` - File uploads

### Bot APIs
- `GET /api/bot-config` - Bot configuration
- `POST /api/bot-config` - Update bot settings
- `GET /api/bot-username` - Get bot username

### Invite Links
- `GET /api/invite-links` - List invite links
- `POST /api/invite-links` - Create invite link
- `DELETE /api/invite-links/:id` - Delete invite link

## 🎨 Technologies Used

### Frontend
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Vite** - Build tool
- **TanStack Query** - Data fetching
- **Socket.io** - Real-time communication

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **TypeScript** - Type safety
- **WebSocket** - Real-time communication
- **Multer** - File uploads
- **node-telegram-bot-api** - Telegram integration

### Database
- **Drizzle ORM** - Database ORM
- **In-memory storage** - Development (configurable for production)

## 🔐 Security Features

- File type validation
- File size limits (10MB)
- Secure file uploads
- Input validation with Zod schemas
- CORS protection

## 📊 Features in Detail

### Media Sharing
- **Supported Formats**: Images (JPG, PNG, GIF, WebP), Videos (MP4, WebM, AVI), Audio (MP3, WAV, OGG)
- **Grouped Media**: Send multiple files as one message
- **Caption Support**: Add text descriptions to media
- **Preview Generation**: Automatic thumbnails and previews

### User Management
- **User Registration**: Automatic user creation via invite links
- **Online Status**: Real-time online/offline indicators
- **User Analytics**: Join dates, message counts, activity tracking

### Admin Dashboard
- **Real-time Updates**: Live user and message updates
- **Statistics**: User growth, message volume, system health
- **Media Management**: Upload, organize, and send media files
- **Bot Configuration**: Customize bot behavior and responses

## 🚀 Performance Features

- **Lazy Loading**: Components load on demand
- **Image Optimization**: Automatic image compression
- **Caching**: Efficient data caching with React Query
- **Real-time Updates**: WebSocket-based live updates
- **Responsive Design**: Mobile-first approach

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

If you encounter any issues:

1. Check the [Issues](../../issues) page
2. Review the [DEPLOYMENT.md](./DEPLOYMENT.md) guide
3. Check server logs for error details
4. Verify configuration settings

## 🙏 Acknowledgments

- [Telegram Bot API](https://core.telegram.org/bots/api) for bot functionality
- [React](https://reactjs.org/) for the frontend framework
- [Express.js](https://expressjs.com/) for the backend framework
- [Tailwind CSS](https://tailwindcss.com/) for styling

---

**Made with ❤️ for the Telegram bot community**

**🎉 Happy Botting!** 🚀 