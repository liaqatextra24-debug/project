# ChatBot Pro - AI-Powered Customer Support Platform

<div align="center">

![ChatBot Pro](https://img.shields.io/badge/ChatBot-Pro-blue?style=for-the-badge)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)

A comprehensive SaaS platform for AI-powered customer support chatbots with embeddable widgets, real-time chat, knowledge base management, and enterprise-grade features.

[Features](#features) • [Quick Start](#quick-start) • [Documentation](#documentation) • [Deployment](#deployment)

</div>

## 🚀 Features

### Core Functionality
- **🤖 AI-Powered Chatbots** - GPT-5 integration for intelligent customer support
- **💬 Real-time Chat** - WebSocket-based live conversations
- **📚 Knowledge Base** - Document upload and AI training system
- **🎨 Embeddable Widgets** - Customizable chat widgets for any website
- **📊 Analytics Dashboard** - Comprehensive performance metrics
- **👥 Multi-tenant Architecture** - Business-based user isolation

### Advanced Features
- **🔔 Sound Notifications** - Audio alerts for new conversations and messages
- **📱 Mobile Responsive** - Optimized for all devices
- **🏷️ Order Request Tracking** - Complete SMM panel integration
- **📧 Email Collection** - Manual support escalation
- **✅ Conversation Resolution** - Status tracking and management
- **🎯 Industry Customization** - Tailored responses by business type

### Technical Excellence
- **🔐 Replit Auth Integration** - Secure authentication system
- **💳 Stripe Billing** - Subscription management
- **🏗️ Production Ready** - Enterprise-grade architecture
- **🔄 Real-time Updates** - Live data synchronization
- **🛡️ Security Hardened** - Best practices implementation

## 📋 Quick Start

### Prerequisites
- **Node.js** 18+ ([Download](https://nodejs.org))
- **PostgreSQL** 14+ ([Download](https://postgresql.org))
- **Git** ([Download](https://git-scm.com))

### 1. Clone Repository
```bash
git clone https://github.com/yourusername/chatbot-pro.git
cd chatbot-pro
```

### 2. Automated Setup (Recommended)
```bash
chmod +x setup.sh
./setup.sh
```

### 3. Manual Setup
```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your configuration
nano .env

# Setup database
psql -U postgres -c "CREATE DATABASE chatbot_pro;"
psql -U postgres -c "CREATE USER chatbot_user WITH PASSWORD 'your_password';"
psql -U postgres -c "GRANT ALL ON DATABASE chatbot_pro TO chatbot_user;"

# Initialize database schema
psql -h localhost -U chatbot_user -d chatbot_pro -f database/init.sql

# Push schema using Drizzle
npm run db:push

# Build application
npm run build

# Start development server
npm run dev
```

### 4. Access Application
Open [http://localhost:5000](http://localhost:5000) in your browser.

## 🔧 Configuration

### Environment Variables

Copy `.env.example` to `.env` and configure:

```env
# Database
DATABASE_URL=postgresql://chatbot_user:password@localhost:5432/chatbot_pro

# Authentication (Replit Auth)
SESSION_SECRET=your-super-secure-session-secret
REPL_ID=your-replit-app-id
REPLIT_DOMAINS=localhost:5000,yourdomain.com

# OpenAI API
OPENAI_API_KEY=sk-your-openai-api-key

# Stripe (Optional)
STRIPE_SECRET_KEY=sk_test_your-stripe-key
VITE_STRIPE_PUBLIC_KEY=pk_test_your-stripe-key
```

### API Keys Setup

1. **OpenAI API Key** ([Get here](https://platform.openai.com/api-keys))
   - Required for AI chat functionality
   - GPT-5 model support included

2. **Stripe Keys** ([Get here](https://dashboard.stripe.com/apikeys))
   - Optional for billing features
   - Test keys for development, live keys for production

3. **Replit Auth** (Auto-configured in Replit environment)
   - Handles user authentication
   - Session management

## 🗄️ Database Schema

The application uses PostgreSQL with the following main tables:

- **users** - User authentication and profiles
- **businesses** - Multi-tenant business entities
- **chat_widgets** - Embeddable chat widget configurations
- **conversations** - Customer chat sessions
- **messages** - Individual chat messages
- **knowledge_documents** - AI training content
- **order_requests** - SMM panel order tracking

### Database Operations

```bash
# View database schema
npm run db:studio

# Update schema after changes
npm run db:push

# Reset database (development only)
psql -h localhost -U chatbot_user -d chatbot_pro -f database/init.sql
```

## 🎯 Development

### Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run db:push      # Update database schema
npm run db:studio    # Open database studio
npm run preview      # Preview production build
```

### Project Structure

```
chatbot-pro/
├── client/              # React frontend
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── pages/       # Application pages
│   │   ├── hooks/       # Custom React hooks
│   │   └── lib/         # Utilities and configurations
├── server/              # Express.js backend
│   ├── routes.ts        # API routes
│   ├── db.ts           # Database connection
│   └── storage.ts      # Data access layer
├── shared/              # Shared TypeScript types
│   └── schema.ts       # Database schema definitions
├── database/            # Database files
│   └── init.sql        # Database initialization
└── public/             # Static assets
```

### Development Workflow

1. **Frontend Development**
   - React + TypeScript + Vite
   - Tailwind CSS + shadcn/ui components
   - Real-time updates with hot reload

2. **Backend Development**
   - Express.js with TypeScript
   - Drizzle ORM for database operations
   - WebSocket support for real-time features

3. **Database Changes**
   - Update `shared/schema.ts`
   - Run `npm run db:push`
   - Test changes locally

## 🚀 Deployment

### Production Deployment Options

#### 1. Contabo VPS (Recommended - 80% cost savings)
```bash
# See CONTABO_DEPLOYMENT.md for complete guide
# Monthly cost: ~€9 vs $40-60 on AWS/DigitalOcean
```

#### 2. Railway (Fastest deployment)
```bash
# Push to GitHub, connect to Railway
# Auto-deployment with domain included
```

#### 3. Traditional VPS
```bash
# Use setup.sh on any Ubuntu/CentOS server
# Nginx + PM2 + PostgreSQL configuration
```

### Production Checklist

- [ ] Environment variables configured
- [ ] Database backups enabled
- [ ] SSL certificates installed
- [ ] Monitoring setup (PM2/systemd)
- [ ] Firewall configured
- [ ] Domain pointed to server
- [ ] Email notifications configured

## 📊 Features Overview

### Dashboard
- Real-time conversation metrics
- Widget performance analytics
- Revenue tracking (with Stripe)
- Customer satisfaction scores

### Chat Widgets
- Customizable appearance
- Industry-specific templates
- Multi-language support
- Mobile-optimized interface

### Knowledge Base
- Document upload (PDF, TXT, DOC)
- Automatic content processing
- AI training integration
- Version control

### Order Management
- SMM panel integration
- Service request tracking
- Cost estimation
- Status notifications

## 🔒 Security

- **Authentication**: Replit Auth with OpenID Connect
- **Authorization**: Business-based access control
- **Data Protection**: Encrypted passwords and sessions
- **API Security**: Rate limiting and input validation
- **Database**: Parameterized queries, no SQL injection
- **HTTPS**: SSL/TLS encryption in production

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📝 License

This project is proprietary software. All rights reserved.

## 🆘 Support

- **Documentation**: Check this README and inline code comments
- **Issues**: Open GitHub issue for bugs or feature requests
- **Deployment**: See CONTABO_DEPLOYMENT.md for production setup
- **Database**: Use `npm run db:studio` for database management

## 🎖️ Acknowledgments

- **OpenAI** - GPT-5 AI model integration
- **Replit** - Authentication and development platform
- **Stripe** - Payment processing
- **shadcn/ui** - Component library
- **Drizzle ORM** - Type-safe database operations

---

<div align="center">

**Built with ❤️ for modern customer support**

[⭐ Star this repo](https://github.com/yourusername/chatbot-pro) • [🐛 Report Bug](https://github.com/yourusername/chatbot-pro/issues) • [✨ Request Feature](https://github.com/yourusername/chatbot-pro/issues)

</div>