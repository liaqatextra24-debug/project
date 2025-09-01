# Overview

This is a full-stack AI-powered customer support chatbot platform built with React/TypeScript frontend and Express.js backend. The application allows businesses to create intelligent chatbots that can be embedded on their websites to provide 24/7 customer support. The platform features real-time chat capabilities, knowledge base management, analytics, subscription billing with Stripe, and user authentication through Replit Auth.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript and Vite for fast development and builds
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent, modern UI components
- **State Management**: TanStack Query for server state management and data fetching
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: WebSocket connections for live chat functionality

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules for modern JavaScript features
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Real-time Features**: WebSocket Server (ws) for bidirectional chat communication
- **File Handling**: Multer for knowledge base document uploads
- **Session Management**: express-session with PostgreSQL storage

## Authentication & Authorization
- **Provider**: Replit Auth using OpenID Connect for seamless authentication
- **Session Storage**: PostgreSQL-backed sessions with connect-pg-simple
- **Multi-tenancy**: Business-based isolation where each user owns a business entity

## Database Design
- **Database**: PostgreSQL with Neon serverless hosting
- **Schema Management**: Drizzle migrations for version-controlled database changes
- **Key Entities**:
  - Users (Replit Auth integration)
  - Businesses (multi-tenant isolation)
  - Chat Widgets (embeddable chat instances)
  - Conversations and Messages (chat history)
  - Knowledge Documents (AI training data)

## AI Integration
- **Provider**: OpenAI GPT-5 for intelligent chat responses
- **Knowledge Base**: Text-based document storage for context-aware responses
- **Conversation Summarization**: Automated conversation insights and analytics

## Payment Processing
- **Provider**: Stripe for subscription billing and payment processing
- **Integration**: React Stripe.js for secure payment forms
- **Webhook Support**: Stripe webhooks for subscription status updates

# External Dependencies

## Core Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **OpenAI API**: GPT-5 language model for chatbot intelligence
- **Stripe**: Payment processing and subscription management
- **Replit Auth**: OAuth 2.0/OpenID Connect authentication provider

## Development Tools
- **Vite**: Frontend build tool with hot module replacement
- **Replit Integration**: Development environment with cartographer plugin for enhanced debugging

## Third-party Libraries
- **UI Components**: Radix UI primitives with shadcn/ui styling
- **Form Handling**: React Hook Form with Zod validation
- **Real-time**: WebSocket (ws) library for chat functionality
- **Styling**: Tailwind CSS with class-variance-authority for component variants
- **Type Safety**: Drizzle Zod for runtime schema validation

## Deployment Architecture
- **Frontend**: Static build served by Express in production
- **Backend**: Single Express server handling both API and static file serving
- **Database**: Serverless PostgreSQL with automatic scaling
- **File Storage**: In-memory multer storage for temporary file processing