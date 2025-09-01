import OpenAI from "openai";
import { getIndustryPrompt, getIndustryCommands, extractCommand, processIndustryCommand } from './industry-prompts';
import { Business } from '@shared/schema';

// Create OpenAI instance with provided API key
function createOpenAIInstance(apiKey: string): OpenAI {
  if (!apiKey) {
    throw new Error("OpenAI API key is required");
  }
  // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
  return new OpenAI({ apiKey });
}

export async function generateChatResponse(
  userMessage: string,
  knowledgeBase: string[],
  apiKey: string,
  conversationHistory: { role: "user" | "assistant"; content: string }[] = [],
  business?: Business,
  conversationId?: string
): Promise<string> {
  try {
    const openai = createOpenAIInstance(apiKey);
    
    // Get industry-specific prompt and commands
    const industry = business?.industry || 'general';
    const industryPrompt = getIndustryPrompt(industry, business?.customPrompt);
    const supportedCommands = business?.supportedCommands as any[] || getIndustryCommands(industry);
    
    // Check if user message contains an industry-specific command
    const commandMatch = extractCommand(userMessage, supportedCommands);
    
    // If command detected, process it first
    if (commandMatch) {
      const commandResponse = await processIndustryCommand(
        commandMatch.command,
        commandMatch.parameters,
        industry,
        business?.industryConfig,
        {
          businessId: business?.id,
          conversationId: conversationId || 'unknown-conversation',
          customerMessage: userMessage
        }
      );
      
      // Return command response directly
      return commandResponse;
    }
    
    const knowledgeSection = knowledgeBase.length > 0 
      ? `\n\nKNOWLEDGE BASE:\n${knowledgeBase.join('\n\n')}` 
      : '\n\nNo specific knowledge base provided.';
    
    const commandsSection = supportedCommands.length > 0 
      ? `\n\nAVAILABLE COMMANDS:\n${supportedCommands.map(cmd => `- ${cmd.description}: ${cmd.command.replace('_', ' ')}`).join('\n')}` 
      : '';
    
    const businessSection = business ? `\n\nBUSINESS INFO:\n- Name: ${business.name}\n- Website: ${business.website || 'Not specified'}\n- Industry: ${industry}` : '';
    
    const systemPrompt = `${industryPrompt}${knowledgeSection}${commandsSection}${businessSection}

Additional Guidelines:
- Be helpful, professional, and friendly
- If you don't know something, say so politely
- Keep responses concise but informative
- Always try to be helpful even if you can't provide a specific answer
- If user mentions specific commands, help them use the proper format`;

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...conversationHistory,
      { role: "user", content: userMessage }
    ];

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages,
      max_tokens: 500,
      temperature: 0.7,
    });

    return response.choices[0].message.content || "I apologize, but I'm having trouble generating a response right now. Please try again.";
  } catch (error) {
    console.error("OpenAI API error details:", {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : null,
      error: error,
      business: business ? { id: business.id, industry: business.industry } : null
    });
    
    if (error instanceof Error) {
      if (error.message.includes('API key') || error.message.includes('401')) {
        throw new Error("Invalid OpenAI API key. Please check your API key configuration.");
      }
      if (error.message.includes('model') || error.message.includes('404')) {
        throw new Error("OpenAI model not found. The model may not be available.");
      }
      if (error.message.includes('quota') || error.message.includes('billing')) {
        throw new Error("OpenAI quota exceeded. Please check your billing settings.");
      }
    }
    
    throw new Error("Failed to generate AI response. Please check your OpenAI API configuration.");
  }
}

export async function summarizeConversation(
  messages: { content: string; isFromUser: boolean }[],
  apiKey: string
): Promise<string> {
  try {
    const openai = createOpenAIInstance(apiKey);
    
    const conversationText = messages
      .map(m => `${m.isFromUser ? 'Customer' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "Summarize this customer support conversation in 1-2 sentences, focusing on the main issue and resolution."
        },
        {
          role: "user",
          content: conversationText
        }
      ],
      max_tokens: 100,
      temperature: 0.7,
    });

    return response.choices[0].message.content || "Conversation summary unavailable.";
  } catch (error) {
    console.error("OpenAI summarization error:", error);
    if (error instanceof Error && error.message.includes('API key')) {
      return "Unable to generate summary - invalid API key.";
    }
    return "Unable to generate conversation summary.";
  }
}