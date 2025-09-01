-- ChatBot Pro Database Initialization Script
-- Run this script to set up the database schema

-- Create database (run as postgres user)
-- CREATE DATABASE chatbot_pro;
-- CREATE USER chatbot_user WITH ENCRYPTED PASSWORD 'your-secure-password';
-- GRANT ALL PRIVILEGES ON DATABASE chatbot_pro TO chatbot_user;
-- ALTER USER chatbot_user CREATEDB;

-- Connect to the chatbot_pro database before running the rest

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (for Replit Auth integration)
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR UNIQUE,
    first_name VARCHAR,
    last_name VARCHAR,
    profile_image_url VARCHAR,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Sessions table (required for Replit Auth)
CREATE TABLE IF NOT EXISTS sessions (
    sid VARCHAR PRIMARY KEY,
    sess JSONB NOT NULL,
    expire TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON sessions (expire);

-- Businesses table (multi-tenant architecture)
CREATE TABLE IF NOT EXISTS businesses (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR NOT NULL,
    description TEXT,
    industry VARCHAR,
    website VARCHAR,
    logo_url VARCHAR,
    theme_color VARCHAR DEFAULT '#3b82f6',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Chat widgets table
CREATE TABLE IF NOT EXISTS chat_widgets (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id VARCHAR NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    name VARCHAR NOT NULL,
    description TEXT,
    website VARCHAR,
    is_active BOOLEAN DEFAULT true,
    widget_style JSONB DEFAULT '{}',
    ai_instructions TEXT,
    greeting_message VARCHAR DEFAULT 'Hello! How can I help you today?',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Knowledge documents table
CREATE TABLE IF NOT EXISTS knowledge_documents (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id VARCHAR NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    title VARCHAR NOT NULL,
    content TEXT NOT NULL,
    file_type VARCHAR,
    file_size INTEGER,
    tags TEXT[],
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Conversations table
CREATE TABLE IF NOT EXISTS conversations (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    widget_id VARCHAR NOT NULL REFERENCES chat_widgets(id) ON DELETE CASCADE,
    customer_name VARCHAR,
    customer_email VARCHAR,
    customer_phone VARCHAR,
    status VARCHAR DEFAULT 'active' CHECK (status IN ('active', 'resolved', 'closed')),
    is_read BOOLEAN DEFAULT false,
    tags TEXT[],
    priority VARCHAR DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id VARCHAR NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    sender_type VARCHAR NOT NULL CHECK (sender_type IN ('customer', 'ai', 'human')),
    sender_name VARCHAR,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Order requests table (for SMM panels)
CREATE TABLE IF NOT EXISTS order_requests (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id VARCHAR NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    service_type VARCHAR NOT NULL,
    service_details JSONB NOT NULL,
    quantity INTEGER,
    target_url VARCHAR,
    estimated_cost DECIMAL(10,2),
    status VARCHAR DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_businesses_user_id ON businesses(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_widgets_business_id ON chat_widgets(business_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_documents_business_id ON knowledge_documents(business_id);
CREATE INDEX IF NOT EXISTS idx_conversations_widget_id ON conversations(widget_id);
CREATE INDEX IF NOT EXISTS idx_conversations_created_at ON conversations(created_at);
CREATE INDEX IF NOT EXISTS idx_conversations_status ON conversations(status);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
CREATE INDEX IF NOT EXISTS idx_order_requests_conversation_id ON order_requests(conversation_id);
CREATE INDEX IF NOT EXISTS idx_order_requests_status ON order_requests(status);

-- Insert sample data for testing
INSERT INTO users (id, email, first_name, last_name) VALUES 
('sample-user-1', 'demo@example.com', 'Demo', 'User')
ON CONFLICT (id) DO NOTHING;

INSERT INTO businesses (id, user_id, name, description, industry, website) VALUES 
('sample-business-1', 'sample-user-1', 'Demo Business', 'A sample business for testing', 'Technology', 'https://demo.example.com')
ON CONFLICT (id) DO NOTHING;

INSERT INTO chat_widgets (id, business_id, name, description, website, greeting_message) VALUES 
('sample-widget-1', 'sample-business-1', 'Website Support', 'Main customer support widget', 'https://demo.example.com', 'Hello! How can I help you today?')
ON CONFLICT (id) DO NOTHING;

INSERT INTO knowledge_documents (id, business_id, title, content, file_type) VALUES 
('sample-doc-1', 'sample-business-1', 'Getting Started Guide', 'This is a sample knowledge document that helps customers get started with our service.', 'text/plain'),
('sample-doc-2', 'sample-business-1', 'FAQ', 'Frequently asked questions: Q: How do I reset my password? A: Click on forgot password link on login page.', 'text/plain')
ON CONFLICT (id) DO NOTHING;

-- Sample conversations for testing
INSERT INTO conversations (id, widget_id, customer_name, customer_email, status) VALUES 
('sample-conv-1', 'sample-widget-1', 'John Doe', 'john@example.com', 'active'),
('sample-conv-2', 'sample-widget-1', 'Jane Smith', 'jane@example.com', 'resolved')
ON CONFLICT (id) DO NOTHING;

INSERT INTO messages (id, conversation_id, content, sender_type, sender_name) VALUES 
('sample-msg-1', 'sample-conv-1', 'Hello, I need help with my account', 'customer', 'John Doe'),
('sample-msg-2', 'sample-conv-1', 'I\'d be happy to help you with your account. What specific issue are you experiencing?', 'ai', 'ChatBot'),
('sample-msg-3', 'sample-conv-2', 'How do I reset my password?', 'customer', 'Jane Smith'),
('sample-msg-4', 'sample-conv-2', 'To reset your password, please click on the "Forgot Password" link on the login page and follow the instructions.', 'ai', 'ChatBot')
ON CONFLICT (id) DO NOTHING;

-- Create a function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers to automatically update updated_at
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_businesses_updated_at ON businesses;
CREATE TRIGGER update_businesses_updated_at BEFORE UPDATE ON businesses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_chat_widgets_updated_at ON chat_widgets;
CREATE TRIGGER update_chat_widgets_updated_at BEFORE UPDATE ON chat_widgets FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_knowledge_documents_updated_at ON knowledge_documents;
CREATE TRIGGER update_knowledge_documents_updated_at BEFORE UPDATE ON knowledge_documents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_conversations_updated_at ON conversations;
CREATE TRIGGER update_conversations_updated_at BEFORE UPDATE ON conversations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_order_requests_updated_at ON order_requests;
CREATE TRIGGER update_order_requests_updated_at BEFORE UPDATE ON order_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();