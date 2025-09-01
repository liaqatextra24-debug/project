import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  boolean,
  integer,
  real
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (required for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").default("user"), // user, admin, super_admin
  isApproved: boolean("is_approved").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Business/tenant table for multi-tenancy
export const businesses = pgTable("businesses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  website: varchar("website"),
  description: text("description"),
  ownerId: varchar("owner_id").notNull().references(() => users.id),
  openaiApiKey: varchar("openai_api_key"), // User-provided API key
  currentPlan: varchar("current_plan").default("free"), // free, basic, pro, enterprise
  planStatus: varchar("plan_status").default("pending"), // pending, approved, rejected
  requestedPlan: varchar("requested_plan"),
  planRequestedAt: timestamp("plan_requested_at"),
  planApprovedAt: timestamp("plan_approved_at"),
  // Industry-specific fields
  industry: varchar("industry").default("general"), // general, ecommerce, healthcare, smm_panel, education, real_estate, finance, food_service, technology, consulting
  industryConfig: jsonb("industry_config"), // Industry-specific configuration and settings
  customPrompt: text("custom_prompt"), // Custom AI instructions for this business
  supportedCommands: jsonb("supported_commands"), // Industry-specific commands (e.g., order lookup, refill, cancel)
  businessHours: jsonb("business_hours"), // Operating hours for different time zones
  automatedResponses: jsonb("automated_responses"), // Pre-configured responses for common queries
  autoResponseEnabled: boolean("auto_response_enabled").default(true), // Whether AI automatically responds to messages
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Chat widgets table
export const chatWidgets = pgTable("chat_widgets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  businessId: varchar("business_id").notNull().references(() => businesses.id),
  website: varchar("website"),
  themeColor: varchar("theme_color").default("#3b82f6"),
  position: varchar("position").default("bottom-right"),
  welcomeMessage: text("welcome_message").default("Hi! How can I help you today?"),
  isActive: boolean("is_active").default(true),
  embedCode: text("embed_code"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Conversations table
export const conversations = pgTable("conversations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  chatWidgetId: varchar("chat_widget_id").notNull().references(() => chatWidgets.id),
  visitorId: varchar("visitor_id").notNull(), // Anonymous visitor identifier
  status: varchar("status").default("active"), // active, resolved, closed, human_needed, human_active
  humanSupportRequested: boolean("human_support_requested").default(false),
  assignedAgentId: varchar("assigned_agent_id").references(() => users.id),
  customerEmail: varchar("customer_email"), // Email provided for manual support
  summary: text("summary"),
  satisfactionRating: integer("satisfaction_rating"), // 1-5 stars
  unreadCount: integer("unread_count").default(0), // Number of unread messages from customer
  lastReadAt: timestamp("last_read_at"), // When agent last read the conversation
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Messages table
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  conversationId: varchar("conversation_id").notNull().references(() => conversations.id),
  content: text("content").notNull(),
  isFromUser: boolean("is_from_user").notNull(),
  isSystemMessage: boolean("is_system_message").default(false),
  sentByAgentId: varchar("sent_by_agent_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Knowledge base documents
export const knowledgeDocuments = pgTable("knowledge_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessId: varchar("business_id").notNull().references(() => businesses.id),
  title: varchar("title").notNull(),
  content: text("content").notNull(),
  type: varchar("type").default("faq"), // faq, guide, policy
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Plan requests table for managing user plan requests
export const planRequests = pgTable("plan_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessId: varchar("business_id").notNull().references(() => businesses.id),
  requestedPlan: varchar("requested_plan").notNull(), // basic, pro, enterprise
  currentPlan: varchar("current_plan").notNull(),
  status: varchar("status").default("pending"), // pending, approved, rejected
  requestMessage: text("request_message"),
  responseMessage: text("response_message"),
  requestedAt: timestamp("requested_at").defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
  reviewedBy: varchar("reviewed_by").references(() => users.id),
});

// Platform settings table for Super Admin configuration
export const platformSettings = pgTable("platform_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: varchar("key").notNull().unique(),
  value: text("value"),
  type: varchar("type").default("string"), // string, boolean, number, json
  category: varchar("category").default("general"), // general, seo, branding, email, security
  description: text("description"),
  isPublic: boolean("is_public").default(false), // Can be accessed by non-admin users
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// System audit logs
export const auditLogs = pgTable("audit_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  action: varchar("action").notNull(), // login, logout, create, update, delete
  entity: varchar("entity"), // user, business, widget, settings
  entityId: varchar("entity_id"),
  details: jsonb("details"), // Additional data about the action
  ipAddress: varchar("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow(),
});

// System notifications for admins
export const systemNotifications = pgTable("system_notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  message: text("message").notNull(),
  type: varchar("type").default("info"), // info, warning, error, success
  targetRole: varchar("target_role").default("super_admin"), // user, admin, super_admin
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Order requests table for SMM panel and other industry-specific requests
export const orderRequests = pgTable("order_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessId: varchar("business_id").notNull().references(() => businesses.id),
  conversationId: varchar("conversation_id").notNull().references(() => conversations.id),
  orderId: varchar("order_id").notNull(), // Customer's order ID
  requestType: varchar("request_type").notNull(), // speed_up, refill, cancel_order, order_lookup, etc.
  industry: varchar("industry").notNull(), // smm_panel, ecommerce, healthcare, etc.
  status: varchar("status").default("pending"), // pending, in_progress, completed, rejected
  customerMessage: text("customer_message"), // Original customer message
  adminNotes: text("admin_notes"), // Admin's internal notes
  processedBy: varchar("processed_by").references(() => users.id),
  processedAt: timestamp("processed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  business: one(businesses, {
    fields: [users.id],
    references: [businesses.ownerId],
  }),
}));

export const businessesRelations = relations(businesses, ({ one, many }) => ({
  owner: one(users, {
    fields: [businesses.ownerId],
    references: [users.id],
  }),
  chatWidgets: many(chatWidgets),
  knowledgeDocuments: many(knowledgeDocuments),
  planRequests: many(planRequests),
}));

export const chatWidgetsRelations = relations(chatWidgets, ({ one, many }) => ({
  business: one(businesses, {
    fields: [chatWidgets.businessId],
    references: [businesses.id],
  }),
  conversations: many(conversations),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  chatWidget: one(chatWidgets, {
    fields: [conversations.chatWidgetId],
    references: [chatWidgets.id],
  }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
}));

export const knowledgeDocumentsRelations = relations(knowledgeDocuments, ({ one }) => ({
  business: one(businesses, {
    fields: [knowledgeDocuments.businessId],
    references: [businesses.id],
  }),
}));

export const planRequestsRelations = relations(planRequests, ({ one }) => ({
  business: one(businesses, {
    fields: [planRequests.businessId],
    references: [businesses.id],
  }),
  reviewer: one(users, {
    fields: [planRequests.reviewedBy],
    references: [users.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, updatedAt: true });
export const insertBusinessSchema = createInsertSchema(businesses).omit({ id: true, createdAt: true, updatedAt: true });
export const insertChatWidgetSchema = createInsertSchema(chatWidgets).omit({ id: true, createdAt: true, updatedAt: true, embedCode: true });
export const insertConversationSchema = createInsertSchema(conversations).omit({ id: true, createdAt: true, updatedAt: true });
export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, createdAt: true });
export const insertKnowledgeDocumentSchema = createInsertSchema(knowledgeDocuments).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPlanRequestSchema = createInsertSchema(planRequests).omit({ id: true, requestedAt: true, reviewedAt: true, reviewedBy: true });
export const insertPlatformSettingSchema = createInsertSchema(platformSettings).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ id: true, createdAt: true });
export const insertSystemNotificationSchema = createInsertSchema(systemNotifications).omit({ id: true, createdAt: true });
export const insertOrderRequestSchema = createInsertSchema(orderRequests).omit({ id: true, createdAt: true, updatedAt: true });

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Order request types
export type InsertOrderRequest = typeof orderRequests.$inferInsert;
export type OrderRequest = typeof orderRequests.$inferSelect;
export type InsertBusiness = z.infer<typeof insertBusinessSchema>;
export type Business = typeof businesses.$inferSelect;
export type InsertChatWidget = z.infer<typeof insertChatWidgetSchema>;
export type ChatWidget = typeof chatWidgets.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Conversation = typeof conversations.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertKnowledgeDocument = z.infer<typeof insertKnowledgeDocumentSchema>;
export type KnowledgeDocument = typeof knowledgeDocuments.$inferSelect;
export type InsertPlanRequest = z.infer<typeof insertPlanRequestSchema>;
export type PlanRequest = typeof planRequests.$inferSelect;
export type InsertPlatformSetting = z.infer<typeof insertPlatformSettingSchema>;
export type PlatformSetting = typeof platformSettings.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertSystemNotification = z.infer<typeof insertSystemNotificationSchema>;
export type SystemNotification = typeof systemNotifications.$inferSelect;

// Industry-specific types
export interface IndustryConfig {
  // SMM Panel specific
  orderLookupEnabled?: boolean;
  refillEnabled?: boolean;
  cancelOrderEnabled?: boolean;
  orderStatuses?: string[];
  
  // E-commerce specific
  orderTrackingEnabled?: boolean;
  returnPolicyDays?: number;
  shippingMethods?: string[];
  paymentMethods?: string[];
  
  // Healthcare specific
  appointmentBookingEnabled?: boolean;
  emergencyContact?: string;
  serviceAreas?: string[];
  
  // Education specific
  courseEnrollmentEnabled?: boolean;
  gradeLevels?: string[];
  subjects?: string[];
  
  // General settings
  ticketSystemEnabled?: boolean;
  liveAgentHandoff?: boolean;
  workflowAutomation?: boolean;
}

export interface SupportedCommand {
  command: string;
  description: string;
  parameters?: string[];
  industrySpecific: boolean;
  enabled: boolean;
}

export interface BusinessHours {
  timezone: string;
  schedule: {
    [key: string]: { // day of week
      open: string;
      close: string;
      closed: boolean;
    };
  };
}

export interface AutomatedResponse {
  trigger: string;
  response: string;
  conditions?: string[];
  priority: number;
}
