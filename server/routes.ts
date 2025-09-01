import type { Express } from "express";
import { createServer, type Server } from "http";
import path from "path";
import { WebSocketServer, WebSocket } from "ws";
import multer from "multer";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { generateChatResponse, summarizeConversation } from "./openai";
import { insertBusinessSchema, insertChatWidgetSchema, insertKnowledgeDocumentSchema, insertPlanRequestSchema, insertPlatformSettingSchema, insertAuditLogSchema, insertSystemNotificationSchema } from "@shared/schema";

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/plain' || file.mimetype === 'text/csv' || file.mimetype === 'application/json') {
      cb(null, true);
    } else {
      cb(new Error('Only text files are allowed'));
    }
  }
});

interface ChatConnection {
  ws: WebSocket;
  conversationId?: string;
  chatWidgetId: string;
}

const chatConnections = new Map<string, ChatConnection>();

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Business routes
  app.get('/api/business', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let business = await storage.getBusiness(userId);
      
      // Auto-create business if it doesn't exist
      if (!business) {
        const user = await storage.getUser(userId);
        const businessData = {
          ownerId: userId,
          name: `${user?.firstName || 'User'}'s Business`,
          description: 'My AI customer support business',
          currentPlan: 'free'
        };
        business = await storage.createBusiness(businessData);
      }
      
      res.json(business);
    } catch (error) {
      console.error("Error fetching business:", error);
      res.status(500).json({ message: "Failed to fetch business" });
    }
  });

  app.get('/api/businesses', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const businesses = await storage.getBusinessesByUser(userId);
      res.json(businesses);
    } catch (error) {
      console.error("Error fetching businesses:", error);
      res.status(500).json({ message: "Failed to fetch businesses" });
    }
  });

  app.post('/api/business', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const businessData = insertBusinessSchema.parse({ ...req.body, ownerId: userId });
      const business = await storage.createBusiness(businessData);
      res.json(business);
    } catch (error) {
      console.error("Error creating business:", error);
      res.status(500).json({ message: "Failed to create business" });
    }
  });

  app.put('/api/business/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      
      // Ensure user can only update their own business
      const existingBusiness = await storage.getBusinessById(id);
      if (!existingBusiness || existingBusiness.ownerId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const updates = req.body;
      const business = await storage.updateBusiness(id, updates);
      res.json(business);
    } catch (error) {
      console.error("Error updating business:", error);
      res.status(500).json({ message: "Failed to update business" });
    }
  });

  app.delete('/api/business/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      
      // Ensure user can only delete their own business
      const existingBusiness = await storage.getBusinessById(id);
      if (!existingBusiness || existingBusiness.ownerId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      await storage.deleteBusiness(id);
      res.json({ message: "Business deleted successfully" });
    } catch (error) {
      console.error("Error deleting business:", error);
      res.status(500).json({ message: "Failed to delete business" });
    }
  });

  // Chat widget routes
  app.get('/api/chat-widgets', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Get all businesses owned by this user
      const businesses = await storage.getBusinessesByUser(userId);
      
      // Auto-create a business if none exist
      if (businesses.length === 0) {
        const user = await storage.getUser(userId);
        const businessData = {
          ownerId: userId,
          name: `${user?.firstName || 'User'}'s Business`,
          description: 'My AI customer support business',
          currentPlan: 'free'
        };
        const newBusiness = await storage.createBusiness(businessData);
        businesses.push(newBusiness);
      }
      
      // Get widgets from all businesses and include business names
      const allWidgets = [];
      for (const business of businesses) {
        const widgets = await storage.getChatWidgets(business.id);
        const widgetsWithBusiness = widgets.map(widget => ({
          ...widget,
          businessName: business.name
        }));
        allWidgets.push(...widgetsWithBusiness);
      }
      
      res.json(allWidgets);
    } catch (error) {
      console.error("Error fetching chat widgets:", error);
      res.status(500).json({ message: "Failed to fetch chat widgets" });
    }
  });

  app.post('/api/chat-widgets', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Verify the business belongs to the user
      if (req.body.businessId) {
        const business = await storage.getBusinessById(req.body.businessId);
        if (!business || business.ownerId !== userId) {
          return res.status(403).json({ message: "Access denied to selected business" });
        }
      }
      
      const widgetData = insertChatWidgetSchema.parse(req.body);
      const widget = await storage.createChatWidget(widgetData);
      res.json(widget);
    } catch (error) {
      console.error("Error creating chat widget:", error);
      res.status(500).json({ message: "Failed to create chat widget" });
    }
  });

  app.put('/api/chat-widgets/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const widget = await storage.updateChatWidget(id, updates);
      res.json(widget);
    } catch (error) {
      console.error("Error updating chat widget:", error);
      res.status(500).json({ message: "Failed to update chat widget" });
    }
  });

  app.delete('/api/chat-widgets/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.deleteChatWidget(id);
      res.json({ message: "Chat widget deleted successfully" });
    } catch (error) {
      console.error("Error deleting chat widget:", error);
      res.status(500).json({ message: "Failed to delete chat widget" });
    }
  });

  // Knowledge base routes
  app.get('/api/knowledge-documents', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Get all businesses owned by this user
      const businesses = await storage.getBusinessesByUser(userId);
      
      // If no businesses exist, return empty array
      if (!businesses || businesses.length === 0) {
        return res.json([]);
      }
      
      // Get documents from all businesses
      const allDocuments = [];
      for (const business of businesses) {
        const documents = await storage.getKnowledgeDocuments(business.id);
        allDocuments.push(...documents);
      }
      
      // Sort by creation date (newest first)
      allDocuments.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      
      res.json(allDocuments);
    } catch (error) {
      console.error("Error fetching knowledge documents:", error);
      res.status(500).json({ message: "Failed to fetch knowledge documents" });
    }
  });

  // Fix route to update all widget embed codes
  app.post('/api/fix-widgets-embed', isAuthenticated, async (req: any, res) => {
    try {
      await storage.fixAllWidgetEmbedCodes();
      res.json({ message: "All widget embed codes have been updated" });
    } catch (error) {
      console.error("Error fixing widget embed codes:", error);
      res.status(500).json({ message: "Failed to fix widget embed codes" });
    }
  });

  app.post('/api/knowledge-documents', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Ensure user owns the business they're adding documents to
      if (req.body.businessId) {
        const business = await storage.getBusinessById(req.body.businessId);
        if (!business || business.ownerId !== userId) {
          return res.status(403).json({ message: "Access denied" });
        }
      }
      
      const documentData = insertKnowledgeDocumentSchema.parse(req.body);
      const document = await storage.createKnowledgeDocument(documentData);
      res.json(document);
    } catch (error) {
      console.error("Error creating knowledge document:", error);
      res.status(500).json({ message: "Failed to create knowledge document" });
    }
  });

  app.put('/api/knowledge-documents/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      
      // Get the existing document and verify ownership
      const existingDoc = await storage.getKnowledgeDocument(id);
      if (!existingDoc) {
        return res.status(404).json({ message: "Document not found" });
      }
      
      const business = await storage.getBusinessById(existingDoc.businessId);
      if (!business || business.ownerId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      // If businessId is being changed, verify ownership of new business
      if (req.body.businessId && req.body.businessId !== existingDoc.businessId) {
        const newBusiness = await storage.getBusinessById(req.body.businessId);
        if (!newBusiness || newBusiness.ownerId !== userId) {
          return res.status(403).json({ message: "Access denied to target business" });
        }
      }
      
      const updates = req.body;
      const document = await storage.updateKnowledgeDocument(id, updates);
      res.json(document);
    } catch (error) {
      console.error("Error updating knowledge document:", error);
      res.status(500).json({ message: "Failed to update knowledge document" });
    }
  });

  app.delete('/api/knowledge-documents/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      
      // Get the existing document and verify ownership
      const existingDoc = await storage.getKnowledgeDocument(id);
      if (!existingDoc) {
        return res.status(404).json({ message: "Document not found" });
      }
      
      const business = await storage.getBusinessById(existingDoc.businessId);
      if (!business || business.ownerId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      await storage.deleteKnowledgeDocument(id);
      res.json({ message: "Knowledge document deleted successfully" });
    } catch (error) {
      console.error("Error deleting knowledge document:", error);
      res.status(500).json({ message: "Failed to delete knowledge document" });
    }
  });

  app.post('/api/knowledge-documents/upload', isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      if (!req.body.businessId) {
        return res.status(400).json({ message: "Business ID is required" });
      }
      
      // Ensure user owns the business they're uploading to
      const business = await storage.getBusinessById(req.body.businessId);
      if (!business || business.ownerId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const content = req.file.buffer.toString('utf-8');
      const title = req.body.title || req.file.originalname;
      const type = req.body.type || 'faq';

      const documentData = {
        businessId: req.body.businessId,
        title,
        content,
        type,
      };

      const document = await storage.createKnowledgeDocument(documentData);
      res.json(document);
    } catch (error) {
      console.error("Error uploading knowledge document:", error);
      res.status(500).json({ message: "Failed to upload knowledge document" });
    }
  });

  // Analytics routes
  app.get('/api/analytics/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let business = await storage.getBusiness(userId);
      
      // Auto-create business if it doesn't exist
      if (!business) {
        const user = await storage.getUser(userId);
        const businessData = {
          ownerId: userId,
          name: `${user?.firstName || 'User'}'s Business`,
          description: 'My AI customer support business',
          currentPlan: 'free'
        };
        business = await storage.createBusiness(businessData);
      }
      const stats = await storage.getBusinessStats(business.id);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // Conversations routes 
  app.get('/api/conversations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Get ALL businesses for this user, not just the first one
      const allBusinesses = await storage.getAllBusinesses();
      const userBusinesses = allBusinesses.filter(b => b.ownerId === userId);
      
      if (!userBusinesses || userBusinesses.length === 0) {
        return res.json([]);
      }
      
      // Get conversations from ALL businesses
      const allConversations = [];
      for (const business of userBusinesses) {
        const conversations = await storage.getAllConversationsForBusiness(business.id);
        allConversations.push(...conversations);
      }
      
      // Sort by most recent
      allConversations.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      res.json(allConversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  app.get('/api/conversations/:id/messages', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const messages = await storage.getMessages(id);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  // Mark conversation as read
  app.patch('/api/conversations/:id/read', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.markConversationAsRead(id);
      res.json({ message: "Conversation marked as read" });
    } catch (error) {
      console.error("Error marking conversation as read:", error);
      res.status(500).json({ message: "Failed to mark conversation as read" });
    }
  });

  // Resolve conversation
  app.patch('/api/conversations/:id/resolve', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.resolveConversation(id);
      res.json({ message: "Conversation resolved" });
    } catch (error) {
      console.error("Error resolving conversation:", error);
      res.status(500).json({ message: "Failed to resolve conversation" });
    }
  });

  // Chat support endpoints for human agents
  app.post('/api/conversations/reply', isAuthenticated, async (req: any, res) => {
    try {
      const { conversationId, message, isHuman } = req.body;
      const userId = req.user.claims.sub;
      
      // Create the message
      const messageData = {
        conversationId,
        content: message,
        isFromUser: false,
        isSystemMessage: isHuman || false,
        sentByAgentId: isHuman ? userId : undefined
      };
      
      const newMessage = await storage.createMessage(messageData);
      
      // Update conversation status if it's a human response
      if (isHuman) {
        await storage.updateConversationStatus(conversationId, 'human_active');
      }
      
      // Broadcast message to connected widget user via WebSocket
      chatConnections.forEach((connection, wsKey) => {
        if (connection.conversationId === conversationId) {
          try {
            connection.ws.send(JSON.stringify({
              type: 'message',
              content: message,
              isHuman: isHuman || false
            }));
            console.log('Broadcasted admin message to widget user');
          } catch (broadcastError) {
            console.error('Failed to broadcast message:', broadcastError);
          }
          return;
        }
      });
      
      res.json(newMessage);
    } catch (error) {
      console.error("Error sending reply:", error);
      res.status(500).json({ message: "Failed to send reply" });
    }
  });

  app.patch('/api/conversations/:id/status', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      await storage.updateConversationStatus(id, status);
      res.json({ message: "Conversation status updated" });
    } catch (error) {
      console.error("Error updating conversation status:", error);
      res.status(500).json({ message: "Failed to update conversation status" });
    }
  });

  // Toggle auto-response mode for business
  app.patch('/api/businesses/:id/auto-response', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { autoResponseEnabled } = req.body;
      const userId = req.user.claims.sub;
      
      // Verify user owns this business
      const business = await storage.getBusinessById(id);
      if (!business || business.ownerId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      await storage.updateBusiness(id, { autoResponseEnabled });
      res.json({ message: "Auto-response setting updated" });
    } catch (error) {
      console.error("Error updating auto-response setting:", error);
      res.status(500).json({ message: "Failed to update auto-response setting" });
    }
  });

  // Chat API for widget
  app.get('/api/chat/:widgetId/conversations/:conversationId/messages', async (req, res) => {
    try {
      const { conversationId } = req.params;
      const messages = await storage.getMessages(conversationId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  // Plan request routes
  app.post('/api/plan-request', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const business = await storage.getBusiness(userId);
      if (!business) {
        return res.status(404).json({ message: "Business not found" });
      }

      // Check if there's already a pending request
      const existingRequest = await storage.getPendingPlanRequest(business.id);
      if (existingRequest) {
        return res.status(400).json({ message: "You already have a pending plan request" });
      }

      const requestData = insertPlanRequestSchema.parse({
        ...req.body,
        businessId: business.id,
        currentPlan: business.currentPlan || 'free'
      });
      
      const planRequest = await storage.createPlanRequest(requestData);
      res.json(planRequest);
    } catch (error) {
      console.error("Error creating plan request:", error);
      res.status(500).json({ message: "Failed to create plan request" });
    }
  });

  app.get('/api/plan-requests', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const currentUser = await storage.getUser(userId);
      
      if (currentUser?.role === 'super_admin') {
        // Super admin sees all requests
        const requests = await storage.getPlanRequests();
        res.json(requests);
      } else {
        // Regular users see only their business requests
        const business = await storage.getBusiness(userId);
        if (!business) {
          return res.json([]);
        }
        const requests = await storage.getBusinessPlanRequests(business.id);
        res.json(requests);
      }
    } catch (error) {
      console.error("Error fetching plan requests:", error);
      res.status(500).json({ message: "Failed to fetch plan requests" });
    }
  });

  // Super admin routes
  app.get('/api/admin/users', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.get('/api/admin/businesses', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const businesses = await storage.getAllBusinesses();
      res.json(businesses);
    } catch (error) {
      console.error("Error fetching businesses:", error);
      res.status(500).json({ message: "Failed to fetch businesses" });
    }
  });

  app.get('/api/admin/plan-requests', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const requests = await storage.getPlanRequests();
      res.json(requests);
    } catch (error) {
      console.error("Error fetching plan requests:", error);
      res.status(500).json({ message: "Failed to fetch plan requests" });
    }
  });

  app.post('/api/admin/approve-plan/:requestId', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const { requestId } = req.params;
      const { responseMessage } = req.body;
      
      const request = await storage.approvePlanRequest(requestId, user.id, responseMessage);
      res.json(request);
    } catch (error) {
      console.error("Error approving plan request:", error);
      res.status(500).json({ message: "Failed to approve plan request" });
    }
  });

  app.post('/api/admin/reject-plan/:requestId', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const { requestId } = req.params;
      const { responseMessage } = req.body;
      
      const request = await storage.rejectPlanRequest(requestId, user.id, responseMessage);
      res.json(request);
    } catch (error) {
      console.error("Error rejecting plan request:", error);
      res.status(500).json({ message: "Failed to reject plan request" });
    }
  });

  // API key management routes
  app.post('/api/business/api-key', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let business = await storage.getBusiness(userId);
      
      // Auto-create business if it doesn't exist
      if (!business) {
        const user = await storage.getUser(userId);
        const businessData = {
          ownerId: userId,
          name: `${user?.firstName || 'User'}'s Business`,
          description: 'My AI customer support business',
          currentPlan: 'free'
        };
        business = await storage.createBusiness(businessData);
      }

      const { apiKey } = req.body;
      if (!apiKey) {
        return res.status(400).json({ message: "API key is required" });
      }
      
      const updatedBusiness = await storage.updateBusinessApiKey(business.id, apiKey);
      res.json({ message: "API key updated successfully" });
    } catch (error) {
      console.error("Error updating API key:", error);
      res.status(500).json({ message: "Failed to update API key" });
    }
  });

  // User role management route
  app.patch('/api/admin/users/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = await storage.getUser(req.user.claims.sub);
      if (currentUser?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const { userId } = req.params;
      const { role, isApproved } = req.body;
      
      const updatedUser = await storage.updateUserRole(userId, role, isApproved);
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  // Platform Settings routes
  app.get('/api/admin/platform-settings', isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = await storage.getUser(req.user.claims.sub);
      if (currentUser?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const settings = await storage.getPlatformSettings();
      res.json(settings);
    } catch (error) {
      console.error("Error fetching platform settings:", error);
      res.status(500).json({ message: "Failed to fetch platform settings" });
    }
  });

  app.put('/api/admin/platform-settings', isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = await storage.getUser(req.user.claims.sub);
      if (currentUser?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const { key, value, type } = req.body;
      const setting = await storage.upsertPlatformSetting({ key, value, type });
      
      // Log the action
      await storage.createAuditLog({
        userId: req.user.claims.sub,
        action: 'update',
        entity: 'settings',
        entityId: setting.id,
        details: { key, previousValue: null, newValue: value },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      
      res.json(setting);
    } catch (error) {
      console.error("Error updating platform setting:", error);
      res.status(500).json({ message: "Failed to update platform setting" });
    }
  });

  // Audit Logs routes
  app.get('/api/admin/audit-logs', isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = await storage.getUser(req.user.claims.sub);
      if (currentUser?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const logs = await storage.getAuditLogs();
      res.json(logs);
    } catch (error) {
      console.error("Error fetching audit logs:", error);
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });

  // System Statistics
  app.get('/api/admin/system-stats', isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = await storage.getUser(req.user.claims.sub);
      if (currentUser?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const stats = await storage.getSystemStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching system stats:", error);
      res.status(500).json({ message: "Failed to fetch system stats" });
    }
  });

  // Order Request endpoints
  app.get('/api/order-requests', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const businessId = req.query.businessId as string;
      
      // Get user's business if no specific businessId provided
      if (!businessId) {
        const businesses = await storage.getBusinessesByUser(userId);
        if (businesses.length === 0) {
          return res.json([]);
        }
        
        // Get requests for user's businesses
        const allRequests = [];
        for (const business of businesses) {
          const requests = await storage.getOrderRequests(business.id);
          allRequests.push(...requests);
        }
        return res.json(allRequests);
      }
      
      // Verify user owns the business
      const business = await storage.getBusinessById(businessId);
      if (!business || business.ownerId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      
      const requests = await storage.getOrderRequests(businessId);
      res.json(requests);
    } catch (error) {
      console.error('Error fetching order requests:', error);
      res.status(500).json({ message: 'Failed to fetch order requests' });
    }
  });

  app.put('/api/order-requests/:id/status', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const { status, adminNotes } = req.body;
      
      // Get the order request
      const orderRequest = await storage.getOrderRequest(id);
      if (!orderRequest) {
        return res.status(404).json({ message: 'Order request not found' });
      }
      
      // Verify user owns the business
      const business = await storage.getBusinessById(orderRequest.businessId);
      if (!business || business.ownerId !== userId) {
        return res.status(403).json({ message: 'Access denied' });
      }
      
      const updatedRequest = await storage.updateOrderRequestStatus(id, status, adminNotes, userId);
      res.json(updatedRequest);
    } catch (error) {
      console.error('Error updating order request:', error);
      res.status(500).json({ message: 'Failed to update order request' });
    }
  });

  // System Notifications routes
  app.get('/api/admin/system-notifications', isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = await storage.getUser(req.user.claims.sub);
      if (currentUser?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const notifications = await storage.getSystemNotifications();
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching system notifications:", error);
      res.status(500).json({ message: "Failed to fetch system notifications" });
    }
  });

  app.post('/api/admin/system-notifications', isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = await storage.getUser(req.user.claims.sub);
      if (currentUser?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const notificationData = insertSystemNotificationSchema.parse(req.body);
      const notification = await storage.createSystemNotification(notificationData);
      
      // Log the action
      await storage.createAuditLog({
        userId: req.user.claims.sub,
        action: 'create',
        entity: 'notification',
        entityId: notification.id,
        details: { title: notification.title, type: notification.type },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      
      res.json(notification);
    } catch (error) {
      console.error("Error creating system notification:", error);
      res.status(500).json({ message: "Failed to create system notification" });
    }
  });

  app.delete('/api/admin/system-notifications/:id', isAuthenticated, async (req: any, res) => {
    try {
      const currentUser = await storage.getUser(req.user.claims.sub);
      if (currentUser?.role !== 'super_admin') {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const { id } = req.params;
      await storage.deleteSystemNotification(id);
      
      // Log the action
      await storage.createAuditLog({
        userId: req.user.claims.sub,
        action: 'delete',
        entity: 'notification',
        entityId: id,
        details: {},
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      
      res.json({ message: "Notification deleted successfully" });
    } catch (error) {
      console.error("Error deleting system notification:", error);
      res.status(500).json({ message: "Failed to delete system notification" });
    }
  });

  // Debug route to check all widgets
  app.get('/api/debug/widgets', async (req, res) => {
    try {
      const { chatWidgets } = await import("../shared/schema");
      const { db } = await import("./db");
      const allWidgets = await db.select().from(chatWidgets);
      res.json({ widgets: allWidgets });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Test page for widget
  app.get('/test-widget', (req, res) => {
    const testPageHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Chat Widget Test</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            padding: 20px;
            background: #f5f5f5;
        }
        .container {
            max-width: 800px;
            margin: 0 auto;
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1 {
            color: #333;
            text-align: center;
        }
        .status {
            padding: 10px;
            margin: 10px 0;
            border-radius: 5px;
            font-weight: bold;
        }
        .success { background: #d4edda; color: #155724; }
        .info { background: #d1ecf1; color: #0c5460; }
    </style>
</head>
<body>
    <div class="container">
        <h1>🤖 Chat Widget Test Page</h1>
        <div class="status info">
            This page tests your AI chat widget. The blue chat button should appear in the bottom-right corner.
        </div>
        <div class="status success">
            ✅ Widget Loading...
        </div>
        
        <h2>Instructions:</h2>
        <ol>
            <li>Look for the blue chat button in the bottom-right corner</li>
            <li>Click it to open the chat window</li>
            <li>Type "hello" and press enter</li>
            <li>Wait for the AI response</li>
        </ol>

        <h2>Debug Info:</h2>
        <div id="debug-info">
            <p><strong>Widget ID:</strong> 531f01a7-c7b2-4570-9990-bef5e4332888</p>
            <p><strong>Status:</strong> <span id="status">Loading...</span></p>
        </div>
    </div>

    <!-- Chat Widget Embed Code -->
    <div id="chatbot-531f01a7-c7b2-4570-9990-bef5e4332888"></div>
    <script>
      console.log('🚀 Starting widget test...');
      
      (function() {
        var script = document.createElement('script');
        script.src = 'https://14d2ba21-4abf-4772-b4b4-dbaf6e5db8ad-00-2c1hg7v23sqer.picard.replit.dev/widget/531f01a7-c7b2-4570-9990-bef5e4332888.js';
        script.async = true;
        
        script.onload = function() {
          console.log('✅ Widget script loaded successfully');
          document.getElementById('status').textContent = 'Widget script loaded';
        };
        
        script.onerror = function() {
          console.error('❌ Failed to load widget script');
          document.getElementById('status').textContent = 'Failed to load widget script';
        };
        
        document.head.appendChild(script);
        console.log('📜 Widget script tag added to page');
      })();

      // Check for widget after 3 seconds
      setTimeout(() => {
        console.log('🔍 Checking for widget elements...');
        const chatButton = document.querySelector('[data-testid="chat-button"]');
        const chatWindow = document.querySelector('[data-testid="chat-window"]');
        
        if (chatButton) {
          console.log('✅ Chat button found!');
          document.getElementById('status').textContent = 'Widget loaded successfully!';
        } else {
          console.log('❌ Chat button not found');
          document.getElementById('status').textContent = 'Widget not found';
        }
      }, 3000);
    </script>
</body>
</html>`;
    
    res.setHeader('Content-Type', 'text/html');
    res.send(testPageHtml);
  });

  // Widget embed script
  app.get('/widget/:widgetId.js', async (req, res) => {
    const { widgetId } = req.params;
    console.log('Widget request for ID:', widgetId);
    
    const widget = await storage.getChatWidget(widgetId);
    console.log('Found widget:', widget ? { id: widget.id, isActive: widget.isActive } : 'null');
    
    if (!widget || !widget.isActive) {
      return res.status(404).send('// Widget not found or inactive');
    }

    // Set proper headers for JavaScript content
    res.setHeader('Content-Type', 'application/javascript');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    const protocol = req.headers['x-forwarded-proto'] || 'http';
    const host = req.headers.host;
    
    // Generate the widget JavaScript with proper structure
    const positionStyle = widget.position?.includes('right') ? 'right: 20px;' : 'left: 20px;';
    const verticalStyle = widget.position?.includes('top') ? 'top: 20px;' : 'bottom: 20px;';
    const safeName = widget.name?.replace(/'/g, "\\'") || 'Chat Support';
    const safeWelcome = widget.welcomeMessage?.replace(/'/g, "\\'") || 'Hi! How can I help you today?';
    
    const widgetScript = `
(function() {
  console.log('Widget script loaded for ID: ${widgetId}');
  
  function createWidget() {
    console.log('Creating widget...');
    
    // Widget state
    let isOpen = false;
    let conversationId = null;
    let ws = null;
    let messages = [];
    
    // Create main container
    const widgetContainer = document.createElement('div');
    widgetContainer.id = 'chatbot-widget-${widgetId}';
    widgetContainer.style.cssText = 
      'position: fixed;' +
      '${positionStyle}' +
      '${verticalStyle}' +
      'z-index: 10000;' +
      'font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;';

    // Create chat button
    const chatButton = document.createElement('div');
  chatButton.setAttribute('data-testid', 'chat-button');
  chatButton.style.cssText = 
    'width: 60px;' +
    'height: 60px;' +
    'background-color: ` + widget.themeColor + `;' +
    'border-radius: 50%;' +
    'display: flex;' +
    'align-items: center;' +
    'justify-content: center;' +
    'cursor: pointer;' +
    'box-shadow: 0 4px 12px rgba(0,0,0,0.15);' +
    'transition: transform 0.2s;';
  chatButton.innerHTML = '💬';
  chatButton.onclick = function() { toggleChat(); };

  const chatWindow = document.createElement('div');
  chatWindow.setAttribute('data-testid', 'chat-window');
  chatWindow.style.cssText = 
    'width: 350px;' +
    'height: 500px;' +
    'background: white;' +
    'border-radius: 10px;' +
    'box-shadow: 0 8px 30px rgba(0,0,0,0.12);' +
    'margin-bottom: 10px;' +
    'display: none;' +
    'flex-direction: column;';

  const chatHeader = document.createElement('div');
  chatHeader.style.cssText = 
    'background-color: ` + widget.themeColor + `;' +
    'color: white;' +
    'padding: 15px;' +
    'border-radius: 10px 10px 0 0;';
  chatHeader.innerHTML = 
    '<h3 style="margin: 0; font-size: 16px;">` + safeName + `</h3>' +
    '<p style="margin: 5px 0 0 0; font-size: 14px; opacity: 0.9;">` + safeWelcome + `</p>';

  const chatMessages = document.createElement('div');
  chatMessages.setAttribute('data-testid', 'chat-messages');
  chatMessages.style.cssText = 
    'flex: 1;' +
    'padding: 15px;' +
    'overflow-y: auto;' +
    'background: #f9fafb;';

  const chatInput = document.createElement('div');
  chatInput.style.cssText = 
    'padding: 15px;' +
    'border-top: 1px solid #e5e7eb;' +
    'background: white;' +
    'border-radius: 0 0 10px 10px;';

  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = 'Type your message...';
  input.setAttribute('data-testid', 'chat-input');
  input.style.cssText = 
    'width: 100%;' +
    'padding: 10px;' +
    'border: 1px solid #d1d5db;' +
    'border-radius: 6px;' +
    'font-size: 14px;' +
    'outline: none;';

  input.onkeypress = function(e) {
    if (e.key === 'Enter' && input.value.trim()) {
      sendMessage(input.value.trim());
      input.value = '';
    }
  };

  chatInput.appendChild(input);
  chatWindow.appendChild(chatHeader);
  chatWindow.appendChild(chatMessages);
  chatWindow.appendChild(chatInput);
  widgetContainer.appendChild(chatWindow);
  widgetContainer.appendChild(chatButton);
  document.body.appendChild(widgetContainer);


  // Load conversation state from localStorage
  function loadConversationState() {
    try {
      const saved = localStorage.getItem('chatbot-` + widgetId + `-conversation');
      if (saved) {
        const state = JSON.parse(saved);
        conversationId = state.conversationId;
        messages = state.messages || [];
        // Restore messages in UI
        messages.forEach(msg => addMessage(msg.content, msg.isUser, false));
      }
    } catch (e) {
      console.log('Failed to load conversation state:', e);
    }
  }

  // Save conversation state to localStorage
  function saveConversationState() {
    try {
      const state = {
        conversationId,
        messages: messages.slice(-50), // Keep last 50 messages
        timestamp: Date.now()
      };
      localStorage.setItem('chatbot-` + widgetId + `-conversation', JSON.stringify(state));
    } catch (e) {
      console.log('Failed to save conversation state:', e);
    }
  }

  function toggleChat() {
    isOpen = !isOpen;
    chatWindow.style.display = isOpen ? 'flex' : 'none';
    if (isOpen) {
      loadConversationState(); // Load previous messages
      if (!conversationId) {
        initializeChat();
      } else {
        // Reconnect to existing conversation
        initializeChat();
      }
    }
  }

  function initializeChat() {
    // Connect to WebSocket (always connect to the widget server, not the host site)
    const wsUrl = '` + (protocol === 'https://' ? 'wss://' : 'ws://') + host + `/ws';
    ws = new WebSocket(wsUrl);
    
    ws.onopen = () => {
      ws.send(JSON.stringify({
        type: 'join',
        widgetId: '` + widgetId + `',
        visitorId: getVisitorId()
      }));
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'message') {
        addMessage(data.content, false);
      } else if (data.type === 'conversation_created') {
        conversationId = data.conversationId;
      } else if (data.type === 'show_human_support') {
        addHumanSupportOption();
      } else if (data.type === 'request_email') {
        addMessage(data.content, false);
        showEmailForm();
      }
    };
  }

  function sendMessage(content) {
    addMessage(content, true);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'message',
        content,
        conversationId
      }));
    }
  }

  function addMessage(content, isUser, shouldSave = true) {
    const messageDiv = document.createElement('div');
    messageDiv.style.cssText = 
      'margin-bottom: 10px;' +
      'display: flex;' +
      (isUser ? 'justify-content: flex-end;' : 'justify-content: flex-start;');
    
    const messageBubble = document.createElement('div');
    messageBubble.style.cssText = 
      'max-width: 70%;' +
      'padding: 8px 12px;' +
      'border-radius: 12px;' +
      'font-size: 14px;' +
      (isUser 
        ? 'background-color: ` + widget.themeColor + `; color: white;'
        : 'background-color: white; color: #374151; border: 1px solid #e5e7eb;'
      );
    messageBubble.textContent = content;
    
    messageDiv.appendChild(messageBubble);
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    
    // Save message to state
    if (shouldSave) {
      messages.push({ content: content, isUser: isUser, timestamp: Date.now() });
      saveConversationState();
    }
  }

  // Add human support button
  function addHumanSupportOption() {
    const supportDiv = document.createElement('div');
    supportDiv.style.cssText = 
      'margin: 10px 0;' +
      'text-align: center;';
    
    const supportButton = document.createElement('button');
    supportButton.textContent = '🙋 Talk to Human Agent';
    supportButton.style.cssText = 
      'background: #f3f4f6;' +
      'border: 1px solid #d1d5db;' +
      'padding: 8px 16px;' +
      'border-radius: 20px;' +
      'font-size: 12px;' +
      'cursor: pointer;' +
      'color: #374151;';
    
    supportButton.onclick = function() { requestHumanSupport(); };
    supportDiv.appendChild(supportButton);
    chatMessages.appendChild(supportDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function requestHumanSupport() {
    addMessage('I would like to speak with a human agent please.', true);
    addMessage('I have notified our support team. A human agent will be with you shortly. Please describe your issue and we will help you as soon as possible.', false);
    
    // Send human support request to server
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'human_support_request',
        conversationId,
        message: 'Customer requested human support'
      }));
    }
  }

  function showEmailForm() {
    const emailFormDiv = document.createElement('div');
    emailFormDiv.style.cssText = 
      'margin: 10px 0;' +
      'padding: 10px;' +
      'border: 1px solid #e5e7eb;' +
      'border-radius: 8px;' +
      'background: #f9fafb;';
    
    const emailLabel = document.createElement('div');
    emailLabel.textContent = 'Email address:';
    emailLabel.style.cssText = 
      'font-size: 12px;' +
      'margin-bottom: 5px;' +
      'color: #374151;' +
      'font-weight: 500;';
    
    const emailInput = document.createElement('input');
    emailInput.type = 'email';
    emailInput.placeholder = 'Enter your email';
    emailInput.style.cssText = 
      'width: 100%;' +
      'padding: 8px;' +
      'border: 1px solid #d1d5db;' +
      'border-radius: 4px;' +
      'font-size: 14px;' +
      'margin-bottom: 8px;';
    
    const submitButton = document.createElement('button');
    submitButton.textContent = 'Submit';
    submitButton.style.cssText = 
      'background: ` + widget.themeColor + `;' +
      'color: white;' +
      'border: none;' +
      'padding: 6px 12px;' +
      'border-radius: 4px;' +
      'font-size: 12px;' +
      'cursor: pointer;' +
      'width: 100%;';
    
    submitButton.onclick = function() {
      const email = emailInput.value.trim();
      if (email && email.includes('@')) {
        // Send email to server
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: 'customer_email',
            email: email,
            conversationId
          }));
        }
        
        emailFormDiv.remove();
        addMessage('Thank you! Our team has your email (' + email + ') and will respond soon.', false);
      } else {
        emailInput.style.borderColor = '#ef4444';
        emailInput.placeholder = 'Please enter a valid email';
      }
    };
    
    emailFormDiv.appendChild(emailLabel);
    emailFormDiv.appendChild(emailInput);
    emailFormDiv.appendChild(submitButton);
    chatMessages.appendChild(emailFormDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    
    emailInput.focus();
  }

  function getVisitorId() {
    let visitorId = localStorage.getItem('chatbot-visitor-id');
    if (!visitorId) {
      visitorId = 'visitor_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('chatbot-visitor-id', visitorId);
    }
    return visitorId;
  }
  
  } // End of createWidget function
  
  // Initialize widget when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createWidget);
  } else {
    createWidget();
  }
})();
    `;

    res.setHeader('Content-Type', 'application/javascript');
    res.send(widgetScript);
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time chat
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  console.log('🔌 WebSocket server started on path /ws');

  wss.on('connection', (ws, req) => {
    console.log('🔗 New WebSocket connection from:', req.headers.origin || 'unknown origin');
    console.log('🔗 Connection headers:', JSON.stringify(req.headers, null, 2));
    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'join') {
          const { widgetId, visitorId } = message;
          
          // Create or get conversation
          let conversation = await storage.createConversation({
            chatWidgetId: widgetId,
            visitorId,
            status: 'active'
          });

          chatConnections.set(ws.toString(), {
            ws,
            conversationId: conversation.id,
            chatWidgetId: widgetId
          });

          ws.send(JSON.stringify({
            type: 'conversation_created',
            conversationId: conversation.id
          }));

          // Send welcome message
          const widget = await storage.getChatWidget(widgetId);
          if (widget) {
            ws.send(JSON.stringify({
              type: 'message',
              content: widget.welcomeMessage
            }));
            
            // Send human support option after welcome message
            ws.send(JSON.stringify({
              type: 'show_human_support'
            }));
          }
        } 
        else if (message.type === 'message') {
          console.log('Received message:', message);
          const connection = chatConnections.get(ws.toString());
          if (!connection) {
            console.log('No connection found for websocket');
            return;
          }

          console.log('Processing message for conversation:', connection.conversationId);

          // Save user message and increment unread count
          await storage.createMessage({
            conversationId: connection.conversationId!,
            content: message.content,
            isFromUser: true
          });
          
          // Increment unread count for admin dashboard
          await storage.incrementUnreadCount(connection.conversationId!);

          // Get knowledge base for AI response
          const widget = await storage.getChatWidget(connection.chatWidgetId);
          if (!widget) {
            console.log('Widget not found:', connection.chatWidgetId);
            return;
          }

          const business = await storage.getBusinessById(widget.businessId);
          if (!business) {
            console.log('Business not found:', widget.businessId);
            return;
          }

          console.log('Business found, API key available:', !!business.openaiApiKey);
          console.log('Auto-response enabled:', business.autoResponseEnabled);

          // Check if auto-response is disabled - if so, check if we need email first
          if (!business.autoResponseEnabled) {
            console.log('Auto-response disabled, checking if email is needed');
            
            // Get current conversation to check if email already exists
            const conversation = await storage.getConversation(connection.conversationId!);
            
            // If conversation doesn't have email, request it once
            if (!conversation?.customerEmail) {
              console.log('No email found, requesting email for human support');
              
              // Update conversation to need human support
              await storage.updateConversationStatus(connection.conversationId!, 'human_needed');
              
              // Send email collection request
              ws.send(JSON.stringify({
                type: 'request_email',
                content: 'Our team will respond to you personally. Please provide your email address so we can assist you better.'
              }));
              return;
            } else {
              console.log('Email already exists:', conversation.customerEmail);
              // Email exists, just update status and let human agents respond
              await storage.updateConversationStatus(connection.conversationId!, 'human_needed');
              
              // Send confirmation that message was received
              ws.send(JSON.stringify({
                type: 'message',
                content: 'Thank you for your message! Our team will respond to you shortly.',
                isFromUser: false
              }));
              return;
            }
          }

          const knowledgeDocs = await storage.getKnowledgeDocuments(business.id);
          const knowledgeBase = knowledgeDocs.map(doc => `${doc.title}: ${doc.content}`);

          // Get conversation history
          const messages = await storage.getMessages(connection.conversationId!);
          const conversationHistory = messages.slice(-10).map(msg => ({
            role: msg.isFromUser ? "user" as const : "assistant" as const,
            content: msg.content
          }));

          // Generate AI response
          if (!business.openaiApiKey) {
            console.log('No OpenAI API key configured for business');
            ws.send(JSON.stringify({
              type: 'error',
              message: 'AI service is not configured. Please contact support.'
            }));
            return;
          }

          console.log('Generating AI response...');
          try {
            const aiResponse = await generateChatResponse(
              message.content,
              knowledgeBase,
              business.openaiApiKey,
              conversationHistory,
              business,
              connection.conversationId
            );

            console.log('AI response generated:', aiResponse);

            // Save AI response
            await storage.createMessage({
              conversationId: connection.conversationId!,
              content: aiResponse,
              isFromUser: false
            });

            // Send AI response to client
            ws.send(JSON.stringify({
              type: 'message',
              content: aiResponse
            }));
          } catch (error) {
            console.error('Error generating AI response:', error);
            const errorMessage = error instanceof Error ? error.message : 'Sorry, I encountered an error. Please try again.';
            ws.send(JSON.stringify({
              type: 'message',
              content: 'I apologize, but I\'m having trouble generating a response right now. Please try again.'
            }));
          }
        }
        else if (message.type === 'human_support_request') {
          console.log('Human support requested for conversation:', message.conversationId);
          const connection = chatConnections.get(ws.toString());
          if (connection) {
            // Update conversation status to require human support
            try {
              await storage.updateConversation(connection.conversationId!, {
                status: 'human_needed',
                humanSupportRequested: true
              });
              
              // Save support request message
              await storage.createMessage({
                conversationId: connection.conversationId!,
                content: message.message || 'Customer requested human support',
                isFromUser: false,
                isSystemMessage: true
              });
              
              console.log('Conversation marked for human support:', connection.conversationId);
            } catch (error) {
              console.error('Error processing human support request:', error);
            }
          }
        }
        else if (message.type === 'customer_email') {
          console.log('Customer email received:', message.email);
          const connection = chatConnections.get(ws.toString());
          if (connection && message.email) {
            try {
              // Store the customer email in the conversation
              await storage.updateConversation(connection.conversationId!, {
                customerEmail: message.email
              });
              
              // Save system message about email collection
              await storage.createMessage({
                conversationId: connection.conversationId!,
                content: `Customer provided email: ${message.email}`,
                isFromUser: false,
                isSystemMessage: true
              });
              
              console.log('Customer email stored for conversation:', connection.conversationId);
            } catch (error) {
              console.error('Error storing customer email:', error);
            }
          }
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      chatConnections.delete(ws.toString());
    });
  });

  return httpServer;
}
