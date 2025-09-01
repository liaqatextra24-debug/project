#!/bin/bash

# ChatBot Pro - Setup Script
# This script sets up the project locally with database

echo "🚀 Setting up ChatBot Pro..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    echo "   Visit: https://nodejs.org"
    exit 1
fi

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null; then
    echo "❌ PostgreSQL is not installed. Please install PostgreSQL first."
    echo "   macOS: brew install postgresql"
    echo "   Ubuntu: sudo apt install postgresql postgresql-contrib"
    echo "   Windows: Download from https://postgresql.org"
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo "📝 Creating environment file..."
    cp .env.example .env
    echo "✅ Created .env file from template"
    echo "⚠️  Please edit .env file with your actual configuration"
else
    echo "✅ Environment file already exists"
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Check PostgreSQL connection
echo "🔌 Checking PostgreSQL connection..."
if pg_isready &> /dev/null; then
    echo "✅ PostgreSQL is running"
else
    echo "❌ PostgreSQL is not running. Please start PostgreSQL service:"
    echo "   macOS: brew services start postgresql"
    echo "   Ubuntu: sudo systemctl start postgresql"
    echo "   Windows: Start PostgreSQL service from Services"
    exit 1
fi

# Database setup
echo "🗄️  Setting up database..."

# Check if user wants to create database
read -p "Do you want to create the database now? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "Creating database..."
    
    # Create database and user
    sudo -u postgres psql -c "CREATE DATABASE chatbot_pro;" 2>/dev/null || echo "Database might already exist"
    sudo -u postgres psql -c "CREATE USER chatbot_user WITH ENCRYPTED PASSWORD 'chatbot_password';" 2>/dev/null || echo "User might already exist"
    sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE chatbot_pro TO chatbot_user;"
    sudo -u postgres psql -c "ALTER USER chatbot_user CREATEDB;"
    
    # Run database initialization
    echo "Initializing database schema..."
    psql -h localhost -U chatbot_user -d chatbot_pro -f database/init.sql
    
    if [ $? -eq 0 ]; then
        echo "✅ Database setup completed"
    else
        echo "❌ Database setup failed. Please check your PostgreSQL configuration."
        echo "   Default credentials: username=chatbot_user, password=chatbot_password"
        exit 1
    fi
else
    echo "⚠️  Skipping database creation. Make sure to set up the database manually."
fi

# Push schema using Drizzle (alternative method)
echo "🔄 Pushing database schema..."
npm run db:push

# Build the application
echo "🏗️  Building application..."
npm run build

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "📋 Next steps:"
echo "   1. Edit .env file with your API keys:"
echo "      - OPENAI_API_KEY: Get from https://platform.openai.com"
echo "      - STRIPE_SECRET_KEY: Get from https://dashboard.stripe.com (optional)"
echo "   2. Start the development server: npm run dev"
echo "   3. Open http://localhost:5000 in your browser"
echo ""
echo "🔗 Useful commands:"
echo "   npm run dev        - Start development server"
echo "   npm run build      - Build for production"
echo "   npm run db:push    - Update database schema"
echo "   npm run db:studio  - Open database studio"
echo ""
echo "📚 Documentation:"
echo "   - README.md for detailed setup instructions"
echo "   - CONTABO_DEPLOYMENT.md for production deployment"
echo ""
echo "🎯 Ready to go! Your ChatBot Pro platform is set up."