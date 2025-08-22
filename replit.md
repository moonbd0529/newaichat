# Overview

This is a Telegram Bot Admin Panel - a full-stack web application built for managing Telegram bots and their users. The system provides a comprehensive dashboard for bot administrators to monitor user activity, handle messages, generate invite links, and configure bot settings. It features real-time communication through WebSockets and a modern React-based interface using shadcn/ui components.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized production builds
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design system variables
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation via @hookform/resolvers

## Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Language**: TypeScript with ES modules
- **API Design**: RESTful endpoints with WebSocket support for real-time features
- **File Uploads**: Multer middleware for handling media uploads (images, videos, audio)
- **Session Management**: Express sessions with PostgreSQL store via connect-pg-simple
- **WebSocket**: Native WebSocket server for real-time chat and notifications

## Data Storage
- **Database**: PostgreSQL with Neon serverless database provider
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema Management**: Drizzle Kit for migrations and schema changes
- **Validation**: Zod schemas for runtime type validation, integrated with Drizzle

## Real-time Communication
- **WebSocket Implementation**: Native WebSocket server mounted on HTTP server
- **Message Broadcasting**: Real-time updates for new users, messages, and bot events
- **Client Management**: WebSocket client tracking for efficient message distribution

## External Integrations
- **Telegram Bot API**: Full integration for sending/receiving messages, handling bot commands
- **Bot Management**: Dynamic bot initialization and token validation
- **Media Handling**: Support for photos, videos, voice messages, stickers, and GIFs

# External Dependencies

## Core Technologies
- **@neondatabase/serverless**: Serverless PostgreSQL database connection
- **drizzle-orm**: Type-safe ORM for database operations
- **drizzle-kit**: Schema management and migration tools
- **express**: Web application framework
- **ws**: WebSocket library for real-time communication

## Frontend Libraries
- **@tanstack/react-query**: Server state management and caching
- **@radix-ui/react-***: Accessible UI component primitives
- **tailwindcss**: Utility-first CSS framework
- **wouter**: Minimalist routing library
- **react-hook-form**: Form handling and validation

## Development Tools
- **vite**: Build tool and development server
- **typescript**: Type checking and compilation
- **@replit/vite-plugin-***: Replit-specific development enhancements

## Telegram Integration
- **node-telegram-bot-api**: Telegram Bot API wrapper for Node.js
- **multer**: File upload handling for media messages

## Additional Utilities
- **date-fns**: Date manipulation and formatting
- **clsx & tailwind-merge**: Conditional CSS class handling
- **zod**: Runtime type validation and schema definition