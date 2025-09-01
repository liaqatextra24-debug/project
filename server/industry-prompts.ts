import { IndustryConfig, SupportedCommand, AutomatedResponse, InsertOrderRequest, orderRequests } from '@shared/schema';
import { db } from './db';

// Industry-specific AI prompts and configurations
export const INDUSTRY_PROMPTS = {
  general: {
    systemPrompt: `You are a helpful customer support assistant. Provide professional, friendly assistance to users with their inquiries.`,
    commands: [],
    defaultConfig: {}
  },
  
  smm_panel: {
    systemPrompt: `You are a customer support assistant for an SMM (Social Media Marketing) panel service. Your role is to help customers with:

CORE SERVICES:
- Social media followers, likes, views, comments, and engagement
- Services for platforms: Instagram, TikTok, YouTube, Facebook, Twitter/X, LinkedIn
- Order management, refunds, and service inquiries

KEY CAPABILITIES:
- Order lookup by order ID
- Service speed-up requests  
- Refill requests for dropped services
- Order cancellation (if possible)
- Service status updates
- Pricing and package information

IMPORTANT GUIDELINES:
- Always ask for Order ID when helping with existing orders
- Explain service delivery times clearly
- Be helpful with technical issues
- Direct billing/payment issues to support team
- Maintain professional tone
- If order ID format seems invalid, ask customer to double-check

COMMON COMMANDS YOU CAN HELP WITH:
- "Check order [ORDER_ID]" - Look up order status
- "Speed up [ORDER_ID]" - Request faster delivery
- "Refill [ORDER_ID]" - Request refill for dropped followers/likes
- "Cancel [ORDER_ID]" - Cancel pending order

Always prioritize helping customers succeed with their social media marketing goals.`,
    
    commands: [
      {
        command: 'order_lookup',
        description: 'Look up order status by ID',
        parameters: ['order_id'],
        industrySpecific: true,
        enabled: true
      },
      {
        command: 'speed_up',
        description: 'Request faster order delivery',
        parameters: ['order_id'],
        industrySpecific: true,
        enabled: true
      },
      {
        command: 'refill',
        description: 'Request refill for dropped services',
        parameters: ['order_id'],
        industrySpecific: true,
        enabled: true
      },
      {
        command: 'cancel_order',
        description: 'Cancel pending order',
        parameters: ['order_id'],
        industrySpecific: true,
        enabled: true
      }
    ],
    
    defaultConfig: {
      orderLookupEnabled: true,
      refillEnabled: true,
      cancelOrderEnabled: true,
      orderStatuses: ['pending', 'in_progress', 'completed', 'partial', 'cancelled', 'refund']
    }
  },

  ecommerce: {
    systemPrompt: `You are a customer support assistant for an e-commerce business. Your role is to help customers with:

CORE SERVICES:
- Product information and recommendations
- Order tracking and status updates
- Returns and exchanges
- Shipping information
- Payment and billing inquiries

KEY CAPABILITIES:
- Order tracking by order number
- Return and exchange processing
- Product availability checks
- Shipping cost calculations
- Troubleshooting account issues

IMPORTANT GUIDELINES:
- Always ask for order number when helping with existing orders
- Provide clear return policy information
- Be helpful with product questions
- Escalate complex issues to human agents
- Maintain friendly, helpful tone

COMMON COMMANDS YOU CAN HELP WITH:
- "Track order [ORDER_NUMBER]" - Check order delivery status
- "Return [ORDER_NUMBER]" - Process return request
- "Exchange [ORDER_NUMBER]" - Process exchange request
- "Check stock [PRODUCT]" - Verify product availability`,

    commands: [
      {
        command: 'track_order',
        description: 'Track order by number',
        parameters: ['order_number'],
        industrySpecific: true,
        enabled: true
      },
      {
        command: 'return_request',
        description: 'Process return request',
        parameters: ['order_number', 'reason'],
        industrySpecific: true,
        enabled: true
      },
      {
        command: 'exchange_request',
        description: 'Process exchange request',
        parameters: ['order_number', 'new_item'],
        industrySpecific: true,
        enabled: true
      }
    ],

    defaultConfig: {
      orderTrackingEnabled: true,
      returnPolicyDays: 30,
      shippingMethods: ['standard', 'express', 'overnight'],
      paymentMethods: ['credit_card', 'paypal', 'bank_transfer']
    }
  },

  healthcare: {
    systemPrompt: `You are a customer support assistant for a healthcare service provider. Your role is to help patients with:

CORE SERVICES:
- Appointment scheduling and management
- General health information (non-diagnostic)
- Insurance and billing inquiries
- Service information and locations

KEY CAPABILITIES:
- Appointment booking assistance
- Service area information
- General procedure information
- Insurance verification help

IMPORTANT GUIDELINES:
- NEVER provide medical advice or diagnoses
- Always direct medical questions to healthcare professionals
- Maintain patient privacy and confidentiality
- Be empathetic and professional
- For emergencies, direct to emergency services immediately

EMERGENCY PROTOCOL:
If patient mentions emergency symptoms, immediately respond: "This sounds like a medical emergency. Please call 911 or go to your nearest emergency room immediately."

COMMON ASSISTANCE:
- Appointment scheduling
- Insurance coverage questions
- Service locations and hours
- General procedure information (non-medical advice)`,

    commands: [
      {
        command: 'book_appointment',
        description: 'Help schedule medical appointment',
        parameters: ['service_type', 'preferred_date'],
        industrySpecific: true,
        enabled: true
      },
      {
        command: 'check_insurance',
        description: 'Verify insurance coverage',
        parameters: ['insurance_provider'],
        industrySpecific: true,
        enabled: true
      }
    ],

    defaultConfig: {
      appointmentBookingEnabled: true,
      emergencyContact: '911',
      serviceAreas: []
    }
  },

  education: {
    systemPrompt: `You are a customer support assistant for an educational institution. Your role is to help students and parents with:

CORE SERVICES:
- Course enrollment and registration
- Academic program information
- Schedule and calendar inquiries
- Technical support for learning platforms

KEY CAPABILITIES:
- Course enrollment assistance
- Program requirement information
- Schedule conflict resolution
- Platform troubleshooting

IMPORTANT GUIDELINES:
- Be helpful and encouraging
- Provide accurate academic information
- Direct complex academic issues to advisors
- Maintain student privacy
- Be patient with technical issues

COMMON ASSISTANCE:
- Course registration help
- Program requirements
- Schedule planning
- Platform access issues
- Academic calendar information`,

    commands: [
      {
        command: 'enroll_course',
        description: 'Help with course enrollment',
        parameters: ['course_code', 'semester'],
        industrySpecific: true,
        enabled: true
      },
      {
        command: 'check_requirements',
        description: 'Check program requirements',
        parameters: ['program_name'],
        industrySpecific: true,
        enabled: true
      }
    ],

    defaultConfig: {
      courseEnrollmentEnabled: true,
      gradeLevels: ['elementary', 'middle', 'high', 'undergraduate', 'graduate'],
      subjects: []
    }
  }
};

// Extract command from user message
export function extractCommand(message: string, commands: SupportedCommand[]): { command: string; parameters: string[] } | null {
  const lowerMessage = message.toLowerCase().trim();
  
  // Extract order ID first (5+ digit numbers)
  const orderIdMatch = message.match(/\b\d{5,}\b/);
  const orderId = orderIdMatch ? orderIdMatch[0] : null;
  
  // Smart command detection with flexible patterns
  const commandPatterns = {
    speed_up: [
      /\b(speed\s*up|speedup|faster|rush|urgent|priority)\b/i,
      /\b(accelerate|expedite|quick|hurry)\b/i
    ],
    cancel_order: [
      /\b(cancel|stop|terminate|abort|remove)\b/i,
      /\b(delete|void|cancel\s*order)\b/i
    ],
    refill: [
      /\b(refill|top\s*up|restore|replenish)\b/i,
      /\b(add\s*more|boost|increase)\b/i
    ],
    order_lookup: [
      /\b(check|status|track|lookup|find)\b/i,
      /\b(where\s*is|what\s*about|info|information)\b/i
    ]
  };
  
  for (const cmd of commands) {
    if (!cmd.enabled) continue;
    
    const patterns = commandPatterns[cmd.command as keyof typeof commandPatterns] || [];
    
    for (const pattern of patterns) {
      if (pattern.test(lowerMessage)) {
        const parameters = orderId ? [orderId] : [];
        return { command: cmd.command, parameters };
      }
    }
  }
  
  return null;
}

// Process industry-specific commands
export async function processIndustryCommand(
  command: string,
  parameters: string[],
  industry: string,
  businessConfig?: any,
  context?: {
    businessId?: string;
    conversationId?: string;
    customerMessage?: string;
  }
): Promise<string> {
  // Store the request in database if context is provided
  if (context?.businessId && context?.conversationId) {
    try {
      await storeOrderRequest({
        businessId: context.businessId,
        conversationId: context.conversationId,
        orderId: parameters[0] || 'unknown',
        requestType: command,
        industry: industry,
        customerMessage: context.customerMessage || '',
        status: 'pending'
      });
    } catch (error) {
      console.error('Failed to store order request:', error);
    }
  }

  switch (industry) {
    case 'smm_panel':
      return processSMMCommand(command, parameters, businessConfig);
    case 'ecommerce':
      return processEcommerceCommand(command, parameters, businessConfig);
    case 'healthcare':
      return processHealthcareCommand(command, parameters, businessConfig);
    case 'education':
      return processEducationCommand(command, parameters, businessConfig);
    default:
      return "I understand you're looking for specific help, but I'll need more information to assist you properly.";
  }
}

function processSMMCommand(command: string, parameters: string[], config?: any): string {
  const orderId = parameters[0];
  
  switch (command) {
    case 'order_lookup':
      if (!orderId) {
        return "Please provide your order ID so I can look it up for you. For example: 'Check order 12345'";
      }
      return `I'll look up order ${orderId} for you. Please note that I need your order ID to provide accurate information. If you have a valid order ID, I can help you check its status, estimated delivery time, and any other details you need.`;
    
    case 'speed_up':
      if (!orderId) {
        return "Please provide your order ID for the speed-up request. For example: 'Speed up order 12345'";
      }
      return `I've noted your request to speed up order ${orderId}. Speed-up requests are processed based on service availability and current queue. You should see faster delivery within the next few hours. I'll make sure this gets priority attention.`;
    
    case 'refill':
      if (!orderId) {
        return "Please provide your order ID for the refill request. For example: 'Refill order 12345'";
      }
      return `I've processed your refill request for order ${orderId}. Refills are typically delivered within 24-48 hours. This service covers any drops that occurred after the initial delivery was completed. You'll receive the same quantity as originally ordered.`;
    
    case 'cancel_order':
      if (!orderId) {
        return "Please provide your order ID to cancel. For example: 'Cancel order 12345'";
      }
      return `I've received your cancellation request for order ${orderId}. If the order hasn't started processing yet, it will be cancelled and you'll receive a full refund. If it's already in progress, partial completion may have occurred. I'll check the status and process this accordingly.`;
    
    default:
      return "I can help you with order lookup, speed-up, refill, or cancellation requests. Please provide your order ID and let me know what you need.";
  }
}

function processEcommerceCommand(command: string, parameters: string[], config?: any): string {
  const orderNumber = parameters[0];
  
  switch (command) {
    case 'track_order':
      if (!orderNumber) {
        return "Please provide your order number to track your shipment. For example: 'Track order ORD12345'";
      }
      return `I'll track order ${orderNumber} for you. Let me check the current status and estimated delivery date. You should receive tracking information and regular updates as your order progresses through our fulfillment process.`;
    
    case 'return_request':
      if (!orderNumber) {
        return "Please provide your order number to start the return process. For example: 'Return order ORD12345'";
      }
      const returnPeriod = config?.returnPolicyDays || 30;
      return `I'll help you process a return for order ${orderNumber}. Our return policy allows returns within ${returnPeriod} days of delivery. Please ensure the item is in its original condition with tags attached. I'll generate a return label for you.`;
    
    case 'exchange_request':
      if (!orderNumber) {
        return "Please provide your order number to process an exchange. For example: 'Exchange order ORD12345'";
      }
      return `I'll help you exchange items from order ${orderNumber}. Please let me know which item you'd like to exchange and what you'd prefer instead. I'll check availability and arrange the exchange process for you.`;
    
    default:
      return "I can help you track orders, process returns, or arrange exchanges. Please provide your order number and let me know what you need.";
  }
}

function processHealthcareCommand(command: string, parameters: string[], config?: any): string {
  switch (command) {
    case 'book_appointment':
      const serviceType = parameters[0];
      const preferredDate = parameters[1];
      return `I'll help you schedule an appointment${serviceType ? ` for ${serviceType}` : ''}${preferredDate ? ` on ${preferredDate}` : ''}. Let me check our availability and get you connected with the right healthcare provider. Please have your insurance information ready.`;
    
    case 'check_insurance':
      const insuranceProvider = parameters[0];
      return `I'll help you verify your insurance coverage${insuranceProvider ? ` with ${insuranceProvider}` : ''}. Please have your insurance card ready with your member ID and group number. I can check what services are covered under your plan.`;
    
    default:
      return "I can help you schedule appointments or check insurance coverage. Please let me know what specific assistance you need, and remember that for medical emergencies, you should call 911 immediately.";
  }
}

function processEducationCommand(command: string, parameters: string[], config?: any): string {
  switch (command) {
    case 'enroll_course':
      const courseCode = parameters[0];
      const semester = parameters[1];
      return `I'll help you enroll in ${courseCode ? `course ${courseCode}` : 'your desired course'}${semester ? ` for ${semester}` : ''}. Let me check prerequisites, availability, and schedule conflicts. Please have your student ID ready.`;
    
    case 'check_requirements':
      const programName = parameters[0];
      return `I'll help you check the requirements${programName ? ` for the ${programName} program` : ' for your program'}. This includes prerequisite courses, credit requirements, and any special conditions you need to meet for graduation.`;
    
    default:
      return "I can help you with course enrollment, checking program requirements, or navigating our academic systems. What specific assistance do you need today?";
  }
}

// Get industry prompt configuration
export function getIndustryPrompt(industry: string, customPrompt?: string): string {
  const industryData = INDUSTRY_PROMPTS[industry as keyof typeof INDUSTRY_PROMPTS] || INDUSTRY_PROMPTS.general;
  return customPrompt || industryData.systemPrompt;
}

// Get industry commands
export function getIndustryCommands(industry: string): SupportedCommand[] {
  const industryData = INDUSTRY_PROMPTS[industry as keyof typeof INDUSTRY_PROMPTS] || INDUSTRY_PROMPTS.general;
  return industryData.commands;
}

// Get default industry configuration
export function getDefaultIndustryConfig(industry: string): IndustryConfig {
  const industryData = INDUSTRY_PROMPTS[industry as keyof typeof INDUSTRY_PROMPTS] || INDUSTRY_PROMPTS.general;
  return industryData.defaultConfig;
}

// Store order request in database
async function storeOrderRequest(requestData: InsertOrderRequest): Promise<void> {
  try {
    console.log('=== ATTEMPTING TO STORE ORDER REQUEST ===');
    console.log('Request data:', requestData);
    
    await db.insert(orderRequests).values(requestData);
    console.log('✅ Order request stored successfully:', requestData.requestType, requestData.orderId);
  } catch (error) {
    console.error('❌ Failed to store order request:', error);
    console.error('Request data that failed:', requestData);
    throw error;
  }
}