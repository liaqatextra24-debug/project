import {
  users,
  businesses,
  chatWidgets,
  conversations,
  messages,
  knowledgeDocuments,
  planRequests,
  platformSettings,
  auditLogs,
  systemNotifications,
  orderRequests,
  type User,
  type UpsertUser,
  type Business,
  type InsertBusiness,
  type ChatWidget,
  type InsertChatWidget,
  type Conversation,
  type InsertConversation,
  type Message,
  type InsertMessage,
  type KnowledgeDocument,
  type InsertKnowledgeDocument,
  type PlanRequest,
  type InsertPlanRequest,
  type PlatformSetting,
  type InsertPlatformSetting,
  type AuditLog,
  type InsertAuditLog,
  type SystemNotification,
  type InsertSystemNotification,
  type OrderRequest,
  type InsertOrderRequest,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, count } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserRole(userId: string, role: string, isApproved: boolean): Promise<User>;
  getAllUsers(): Promise<User[]>;
  
  // Business operations
  getBusiness(userId: string): Promise<Business | undefined>; // Keep for backward compatibility
  getBusinessesByUser(userId: string): Promise<Business[]>;
  getBusinessById(businessId: string): Promise<Business | undefined>;
  createBusiness(business: InsertBusiness): Promise<Business>;
  updateBusiness(id: string, updates: Partial<InsertBusiness>): Promise<Business>;
  updateBusinessApiKey(businessId: string, apiKey: string): Promise<Business>;
  updateBusinessPlan(businessId: string, plan: string, status: string): Promise<Business>;
  deleteBusiness(id: string): Promise<void>;
  getAllBusinesses(): Promise<Business[]>;
  
  // Chat widget operations
  getChatWidgets(businessId: string): Promise<ChatWidget[]>;
  getChatWidget(id: string): Promise<ChatWidget | undefined>;
  createChatWidget(widget: InsertChatWidget): Promise<ChatWidget>;
  updateChatWidget(id: string, updates: Partial<InsertChatWidget>): Promise<ChatWidget>;
  deleteChatWidget(id: string): Promise<void>;
  fixAllWidgetEmbedCodes(): Promise<void>;
  
  // Conversation operations
  getConversations(chatWidgetId: string): Promise<Conversation[]>;
  getAllConversationsForBusiness(businessId: string): Promise<Conversation[]>;
  getConversation(id: string): Promise<Conversation | undefined>;
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  updateConversation(id: string, updates: Partial<InsertConversation>): Promise<Conversation>;
  updateConversationStatus(id: string, status: string): Promise<void>;
  markConversationAsRead(id: string): Promise<void>;
  incrementUnreadCount(id: string): Promise<void>;
  resolveConversation(id: string): Promise<void>;
  
  // Message operations
  getMessages(conversationId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  
  // Knowledge base operations
  getKnowledgeDocuments(businessId: string): Promise<KnowledgeDocument[]>;
  getKnowledgeDocument(id: string): Promise<KnowledgeDocument | undefined>;
  createKnowledgeDocument(document: InsertKnowledgeDocument): Promise<KnowledgeDocument>;
  updateKnowledgeDocument(id: string, updates: Partial<InsertKnowledgeDocument>): Promise<KnowledgeDocument>;
  deleteKnowledgeDocument(id: string): Promise<void>;
  
  // Analytics operations
  getBusinessStats(businessId: string): Promise<{
    totalConversations: number;
    activeWidgets: number;
    avgResponseTime: number;
    resolutionRate: number;
  }>;
  
  // Plan request operations
  getPlanRequests(): Promise<PlanRequest[]>;
  getBusinessPlanRequests(businessId: string): Promise<PlanRequest[]>;
  getPendingPlanRequest(businessId: string): Promise<PlanRequest | undefined>;
  createPlanRequest(request: InsertPlanRequest): Promise<PlanRequest>;
  updatePlanRequest(id: string, updates: Partial<InsertPlanRequest>): Promise<PlanRequest>;
  approvePlanRequest(id: string, reviewerId: string, responseMessage?: string): Promise<PlanRequest>;
  rejectPlanRequest(id: string, reviewerId: string, responseMessage?: string): Promise<PlanRequest>;

  // Platform Settings operations
  getPlatformSettings(): Promise<PlatformSetting[]>;
  getPlatformSetting(key: string): Promise<PlatformSetting | undefined>;
  upsertPlatformSetting(setting: InsertPlatformSetting): Promise<PlatformSetting>;

  // Audit Log operations
  getAuditLogs(): Promise<AuditLog[]>;
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;

  // System Notification operations
  getSystemNotifications(): Promise<SystemNotification[]>;
  createSystemNotification(notification: InsertSystemNotification): Promise<SystemNotification>;
  deleteSystemNotification(id: string): Promise<void>;

  // System Statistics
  getSystemStats(): Promise<{
    activeUsers: number;
    totalConversations: number;
    totalBusinesses: number;
    totalWidgets: number;
  }>;

  // Order Request operations
  getOrderRequests(businessId?: string): Promise<OrderRequest[]>;
  createOrderRequest(request: InsertOrderRequest): Promise<OrderRequest>;
  updateOrderRequestStatus(id: string, status: string, adminNotes?: string, processedBy?: string): Promise<OrderRequest | undefined>;
  getOrderRequest(id: string): Promise<OrderRequest | undefined>;

}

export class DatabaseStorage implements IStorage {
  // User operations (required for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserRole(userId: string, role: string, isApproved: boolean): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        role,
        isApproved,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  // Business operations
  async getBusiness(userId: string): Promise<Business | undefined> {
    const [business] = await db.select().from(businesses).where(eq(businesses.ownerId, userId));
    return business;
  }

  async getBusinessesByUser(userId: string): Promise<Business[]> {
    return await db.select().from(businesses).where(eq(businesses.ownerId, userId)).orderBy(desc(businesses.createdAt));
  }

  async getBusinessById(businessId: string): Promise<Business | undefined> {
    const [business] = await db.select().from(businesses).where(eq(businesses.id, businessId));
    return business;
  }

  async createBusiness(business: InsertBusiness): Promise<Business> {
    const [newBusiness] = await db.insert(businesses).values(business).returning();
    return newBusiness;
  }

  async updateBusiness(id: string, updates: Partial<InsertBusiness>): Promise<Business> {
    const [business] = await db
      .update(businesses)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(businesses.id, id))
      .returning();
    return business;
  }

  async updateBusinessApiKey(businessId: string, apiKey: string): Promise<Business> {
    const [business] = await db
      .update(businesses)
      .set({ openaiApiKey: apiKey, updatedAt: new Date() })
      .where(eq(businesses.id, businessId))
      .returning();
    return business;
  }

  async updateBusinessPlan(businessId: string, plan: string, status: string): Promise<Business> {
    const [business] = await db
      .update(businesses)
      .set({ 
        currentPlan: plan, 
        planStatus: status,
        planApprovedAt: status === 'approved' ? new Date() : null,
        updatedAt: new Date() 
      })
      .where(eq(businesses.id, businessId))
      .returning();
    return business;
  }

  async deleteBusiness(id: string): Promise<void> {
    await db.delete(businesses).where(eq(businesses.id, id));
  }

  async getAllBusinesses(): Promise<Business[]> {
    return await db.select().from(businesses).orderBy(desc(businesses.createdAt));
  }

  // Chat widget operations
  async getChatWidgets(businessId: string): Promise<ChatWidget[]> {
    return await db.select().from(chatWidgets)
      .where(and(eq(chatWidgets.businessId, businessId), eq(chatWidgets.isActive, true)))
      .orderBy(desc(chatWidgets.createdAt));
  }

  async getChatWidget(id: string): Promise<ChatWidget | undefined> {
    console.log('getChatWidget called with ID:', id);
    const widgets = await db.select().from(chatWidgets);
    console.log('All widgets in database:', widgets.map(w => ({ id: w.id, name: w.name, isActive: w.isActive })));
    
    const [widget] = await db.select().from(chatWidgets).where(eq(chatWidgets.id, id));
    console.log('Found specific widget:', widget);
    return widget;
  }

  async createChatWidget(widget: InsertChatWidget): Promise<ChatWidget> {
    const [newWidget] = await db.insert(chatWidgets).values(widget).returning();
    
    // Generate embed code
    const domain = process.env.REPLIT_DOMAINS?.split(',')[0] || 'localhost:5000';
    const protocol = domain.includes('localhost') ? 'http://' : 'https://';
    const embedCode = `<div id="chatbot-${newWidget.id}"></div>
<script>
  (function() {
    var script = document.createElement('script');
    script.src = '${protocol}${domain}/widget/${newWidget.id}.js';
    script.async = true;
    document.head.appendChild(script);
  })();
</script>`;

    const [updatedWidget] = await db
      .update(chatWidgets)
      .set({ embedCode })
      .where(eq(chatWidgets.id, newWidget.id))
      .returning();

    return updatedWidget;
  }

  async updateChatWidget(id: string, updates: Partial<InsertChatWidget>): Promise<ChatWidget> {
    const [widget] = await db
      .update(chatWidgets)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(chatWidgets.id, id))
      .returning();
    return widget;
  }

  async deleteChatWidget(id: string): Promise<void> {
    await db.delete(chatWidgets).where(eq(chatWidgets.id, id));
  }

  async fixAllWidgetEmbedCodes(): Promise<void> {
    const allWidgets = await db.select().from(chatWidgets);
    const domain = process.env.REPLIT_DOMAINS?.split(',')[0] || 'localhost:5000';
    const protocol = domain.includes('localhost') ? 'http://' : 'https://';
    
    for (const widget of allWidgets) {
      const correctEmbedCode = `<div id="chatbot-${widget.id}"></div>
<script>
  (function() {
    var script = document.createElement('script');
    script.src = '${protocol}${domain}/widget/${widget.id}.js';
    script.async = true;
    document.head.appendChild(script);
  })();
</script>`;

      await db
        .update(chatWidgets)
        .set({ embedCode: correctEmbedCode, updatedAt: new Date() })
        .where(eq(chatWidgets.id, widget.id));
    }
  }

  // Conversation operations
  async getConversations(chatWidgetId: string): Promise<Conversation[]> {
    return await db.select().from(conversations).where(eq(conversations.chatWidgetId, chatWidgetId)).orderBy(desc(conversations.createdAt));
  }

  async getAllConversationsForBusiness(businessId: string): Promise<any[]> {
    const result = await db
      .select({
        id: conversations.id,
        visitorId: conversations.visitorId,
        status: conversations.status,
        humanSupportRequested: conversations.humanSupportRequested,
        assignedAgentId: conversations.assignedAgentId,
        customerEmail: conversations.customerEmail,
        summary: conversations.summary,
        satisfactionRating: conversations.satisfactionRating,
        createdAt: conversations.createdAt,
        updatedAt: conversations.updatedAt,
        chatWidgetId: conversations.chatWidgetId,
        widgetName: chatWidgets.name
      })
      .from(conversations)
      .innerJoin(chatWidgets, eq(conversations.chatWidgetId, chatWidgets.id))
      .where(eq(chatWidgets.businessId, businessId))
      .orderBy(desc(conversations.createdAt));

    // Add last message to each conversation
    const conversationsWithLastMessage = await Promise.all(
      result.map(async (conversation) => {
        const lastMessages = await db
          .select()
          .from(messages)
          .where(eq(messages.conversationId, conversation.id))
          .orderBy(desc(messages.createdAt))
          .limit(1);
        
        return {
          ...conversation,
          lastMessage: lastMessages[0]?.content || null
        };
      })
    );

    return conversationsWithLastMessage;
  }

  async getConversation(id: string): Promise<Conversation | undefined> {
    const [conversation] = await db.select().from(conversations).where(eq(conversations.id, id));
    return conversation;
  }

  async createConversation(conversation: InsertConversation): Promise<Conversation> {
    const [newConversation] = await db.insert(conversations).values(conversation).returning();
    return newConversation;
  }

  async updateConversation(id: string, updates: Partial<InsertConversation>): Promise<Conversation> {
    const [conversation] = await db
      .update(conversations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(conversations.id, id))
      .returning();
    return conversation;
  }

  async updateConversationStatus(id: string, status: string): Promise<void> {
    await db
      .update(conversations)
      .set({ status, updatedAt: new Date() })
      .where(eq(conversations.id, id));
  }

  async markConversationAsRead(id: string): Promise<void> {
    await db
      .update(conversations)
      .set({ unreadCount: 0, lastReadAt: new Date(), updatedAt: new Date() })
      .where(eq(conversations.id, id));
  }

  async incrementUnreadCount(id: string): Promise<void> {
    await db
      .update(conversations)
      .set({ 
        unreadCount: sql`COALESCE(${conversations.unreadCount}, 0) + 1`,
        updatedAt: new Date() 
      })
      .where(eq(conversations.id, id));
  }

  async resolveConversation(id: string): Promise<void> {
    await db
      .update(conversations)
      .set({ status: 'resolved', updatedAt: new Date() })
      .where(eq(conversations.id, id));
  }

  // Message operations
  async getMessages(conversationId: string): Promise<Message[]> {
    return await db.select().from(messages).where(eq(messages.conversationId, conversationId)).orderBy(messages.createdAt);
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db.insert(messages).values(message).returning();
    return newMessage;
  }

  // Knowledge base operations
  async getKnowledgeDocuments(businessId: string): Promise<KnowledgeDocument[]> {
    return await db.select().from(knowledgeDocuments).where(and(eq(knowledgeDocuments.businessId, businessId), eq(knowledgeDocuments.isActive, true))).orderBy(desc(knowledgeDocuments.createdAt));
  }

  async getKnowledgeDocument(id: string): Promise<KnowledgeDocument | undefined> {
    const [document] = await db.select().from(knowledgeDocuments).where(and(eq(knowledgeDocuments.id, id), eq(knowledgeDocuments.isActive, true)));
    return document || undefined;
  }

  async createKnowledgeDocument(document: InsertKnowledgeDocument): Promise<KnowledgeDocument> {
    const [newDocument] = await db.insert(knowledgeDocuments).values(document).returning();
    return newDocument;
  }

  async updateKnowledgeDocument(id: string, updates: Partial<InsertKnowledgeDocument>): Promise<KnowledgeDocument> {
    const [document] = await db
      .update(knowledgeDocuments)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(knowledgeDocuments.id, id))
      .returning();
    return document;
  }

  async deleteKnowledgeDocument(id: string): Promise<void> {
    await db.update(knowledgeDocuments).set({ isActive: false }).where(eq(knowledgeDocuments.id, id));
  }

  // Analytics operations
  async getBusinessStats(businessId: string): Promise<{
    totalConversations: number;
    activeWidgets: number;
    avgResponseTime: number;
    resolutionRate: number;
  }> {
    // Get total conversations
    const [conversationCount] = await db
      .select({ count: count() })
      .from(conversations)
      .innerJoin(chatWidgets, eq(conversations.chatWidgetId, chatWidgets.id))
      .where(eq(chatWidgets.businessId, businessId));

    // Get active widgets
    const [widgetCount] = await db
      .select({ count: count() })
      .from(chatWidgets)
      .where(and(eq(chatWidgets.businessId, businessId), eq(chatWidgets.isActive, true)));

    // Get resolution rate (conversations with status 'resolved')
    const [resolvedCount] = await db
      .select({ count: count() })
      .from(conversations)
      .innerJoin(chatWidgets, eq(conversations.chatWidgetId, chatWidgets.id))
      .where(and(eq(chatWidgets.businessId, businessId), eq(conversations.status, "resolved")));

    const totalConversations = conversationCount.count;
    const activeWidgets = widgetCount.count;
    const resolutionRate = totalConversations > 0 ? Math.round((resolvedCount.count / totalConversations) * 100) : 0;
    const avgResponseTime = 2.3; // Mock for now - would need message timestamps to calculate

    return {
      totalConversations,
      activeWidgets,
      avgResponseTime,
      resolutionRate,
    };
  }

  // Plan request operations
  async getPlanRequests(): Promise<PlanRequest[]> {
    return await db.select().from(planRequests).orderBy(desc(planRequests.requestedAt));
  }

  async getBusinessPlanRequests(businessId: string): Promise<PlanRequest[]> {
    return await db.select().from(planRequests)
      .where(eq(planRequests.businessId, businessId))
      .orderBy(desc(planRequests.requestedAt));
  }

  async getPendingPlanRequest(businessId: string): Promise<PlanRequest | undefined> {
    const [request] = await db.select().from(planRequests)
      .where(and(eq(planRequests.businessId, businessId), eq(planRequests.status, 'pending')));
    return request;
  }

  async createPlanRequest(request: InsertPlanRequest): Promise<PlanRequest> {
    const [newRequest] = await db.insert(planRequests).values(request).returning();
    return newRequest;
  }

  async updatePlanRequest(id: string, updates: Partial<InsertPlanRequest>): Promise<PlanRequest> {
    const [request] = await db
      .update(planRequests)
      .set(updates)
      .where(eq(planRequests.id, id))
      .returning();
    return request;
  }

  async approvePlanRequest(id: string, reviewerId: string, responseMessage?: string): Promise<PlanRequest> {
    const [request] = await db
      .update(planRequests)
      .set({
        status: 'approved',
        reviewedBy: reviewerId,
        reviewedAt: new Date(),
        responseMessage,
      })
      .where(eq(planRequests.id, id))
      .returning();
    
    // Update the business plan as well
    if (request) {
      await this.updateBusinessPlan(request.businessId, request.requestedPlan, 'approved');
    }
    
    return request;
  }

  async rejectPlanRequest(id: string, reviewerId: string, responseMessage?: string): Promise<PlanRequest> {
    const [request] = await db
      .update(planRequests)
      .set({
        status: 'rejected',
        reviewedBy: reviewerId,
        reviewedAt: new Date(),
        responseMessage,
      })
      .where(eq(planRequests.id, id))
      .returning();
    
    return request;
  }

  // Platform Settings operations
  async getPlatformSettings(): Promise<PlatformSetting[]> {
    return await db.select().from(platformSettings).orderBy(platformSettings.category, platformSettings.key);
  }

  async getPlatformSetting(key: string): Promise<PlatformSetting | undefined> {
    const [setting] = await db.select().from(platformSettings).where(eq(platformSettings.key, key));
    return setting;
  }

  async upsertPlatformSetting(setting: InsertPlatformSetting): Promise<PlatformSetting> {
    const [upsertedSetting] = await db
      .insert(platformSettings)
      .values({
        ...setting,
        category: setting.category || 'general',
        type: setting.type || 'string',
        isPublic: setting.isPublic || false,
      })
      .onConflictDoUpdate({
        target: platformSettings.key,
        set: {
          value: setting.value,
          type: setting.type || 'string',
          category: setting.category || 'general',
          description: setting.description,
          isPublic: setting.isPublic || false,
          updatedAt: new Date(),
        },
      })
      .returning();
    return upsertedSetting;
  }

  // Audit Log operations
  async getAuditLogs(): Promise<AuditLog[]> {
    return await db.select({
      id: auditLogs.id,
      userId: auditLogs.userId,
      action: auditLogs.action,
      entity: auditLogs.entity,
      entityId: auditLogs.entityId,
      details: auditLogs.details,
      ipAddress: auditLogs.ipAddress,
      userAgent: auditLogs.userAgent,
      createdAt: auditLogs.createdAt,
      user: {
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
      }
    })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.userId, users.id))
    .orderBy(desc(auditLogs.createdAt))
    .limit(100);
  }

  async createAuditLog(log: InsertAuditLog): Promise<AuditLog> {
    const [newLog] = await db.insert(auditLogs).values(log).returning();
    return newLog;
  }

  // System Notification operations
  async getSystemNotifications(): Promise<SystemNotification[]> {
    return await db.select().from(systemNotifications).orderBy(desc(systemNotifications.createdAt));
  }

  async createSystemNotification(notification: InsertSystemNotification): Promise<SystemNotification> {
    const [newNotification] = await db.insert(systemNotifications).values(notification).returning();
    return newNotification;
  }

  async deleteSystemNotification(id: string): Promise<void> {
    await db.delete(systemNotifications).where(eq(systemNotifications.id, id));
  }

  // System Statistics
  async getSystemStats(): Promise<{
    activeUsers: number;
    totalConversations: number;
    totalBusinesses: number;
    totalWidgets: number;
  }> {
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    const [activeUserCount] = await db
      .select({ count: count() })
      .from(auditLogs)
      .where(sql`${auditLogs.createdAt} > ${twentyFourHoursAgo}`);

    const [conversationCount] = await db
      .select({ count: count() })
      .from(conversations);

    const [businessCount] = await db
      .select({ count: count() })
      .from(businesses);

    const [widgetCount] = await db
      .select({ count: count() })
      .from(chatWidgets)
      .where(eq(chatWidgets.isActive, true));

    return {
      activeUsers: activeUserCount.count,
      totalConversations: conversationCount.count,
      totalBusinesses: businessCount.count,
      totalWidgets: widgetCount.count,
    };
  }

  // Order Request operations
  async getOrderRequests(businessId?: string): Promise<OrderRequest[]> {
    const conditions = [];
    if (businessId) {
      conditions.push(eq(orderRequests.businessId, businessId));
    }
    
    return await db
      .select()
      .from(orderRequests)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(orderRequests.createdAt));
  }

  async createOrderRequest(request: InsertOrderRequest): Promise<OrderRequest> {
    const [created] = await db
      .insert(orderRequests)
      .values(request)
      .returning();
    return created;
  }

  async updateOrderRequestStatus(id: string, status: string, adminNotes?: string, processedBy?: string): Promise<OrderRequest | undefined> {
    const [updated] = await db
      .update(orderRequests)
      .set({ 
        status, 
        adminNotes, 
        processedBy,
        processedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(orderRequests.id, id))
      .returning();
    return updated;
  }

  async getOrderRequest(id: string): Promise<OrderRequest | undefined> {
    const [request] = await db
      .select()
      .from(orderRequests)
      .where(eq(orderRequests.id, id));
    return request;
  }

}

export const storage = new DatabaseStorage();