import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Send, Minimize2, X } from "lucide-react";

interface ChatWidgetEmbedProps {
  widgetId: string;
  name: string;
  themeColor: string;
  position: string;
  welcomeMessage: string;
  isPreview?: boolean;
}

interface Message {
  id: string;
  content: string;
  isFromUser: boolean;
  timestamp: Date;
}

export default function ChatWidgetEmbed({
  widgetId,
  name,
  themeColor,
  position,
  welcomeMessage,
  isPreview = false
}: ChatWidgetEmbedProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);

  // Get visitor ID from localStorage or create new one
  const getVisitorId = () => {
    let visitorId = localStorage.getItem('chatbot-visitor-id');
    if (!visitorId) {
      visitorId = 'visitor_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('chatbot-visitor-id', visitorId);
    }
    return visitorId;
  };

  // Initialize WebSocket connection
  useEffect(() => {
    if (isOpen && !isPreview) {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const websocket = new WebSocket(wsUrl);
      
      websocket.onopen = () => {
        setIsConnected(true);
        websocket.send(JSON.stringify({
          type: 'join',
          widgetId: widgetId,
          visitorId: getVisitorId()
        }));
      };

      websocket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        
        if (data.type === 'conversation_created') {
          setConversationId(data.conversationId);
        } else if (data.type === 'message') {
          const newMessage: Message = {
            id: Math.random().toString(),
            content: data.content,
            isFromUser: false,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, newMessage]);
        }
      };

      websocket.onclose = () => {
        setIsConnected(false);
      };

      setWs(websocket);

      return () => {
        websocket.close();
      };
    }
  }, [isOpen, isPreview, widgetId]);

  // Send initial welcome message when chat opens
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const welcomeMsg: Message = {
        id: 'welcome',
        content: welcomeMessage,
        isFromUser: false,
        timestamp: new Date()
      };
      setMessages([welcomeMsg]);
    }
  }, [isOpen, welcomeMessage, messages.length]);

  const sendMessage = () => {
    if (!inputValue.trim()) return;

    const userMessage: Message = {
      id: Math.random().toString(),
      content: inputValue,
      isFromUser: true,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);

    // Send to WebSocket if connected and not preview
    if (ws && ws.readyState === WebSocket.OPEN && !isPreview) {
      ws.send(JSON.stringify({
        type: 'message',
        content: inputValue,
        conversationId
      }));
    } else if (isPreview) {
      // For preview, simulate a bot response
      setTimeout(() => {
        const botResponse: Message = {
          id: Math.random().toString(),
          content: "This is a preview response. In the live widget, I would provide real AI-powered assistance based on your knowledge base.",
          isFromUser: false,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botResponse]);
      }, 1000);
    }

    setInputValue("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  };

  const getPositionClasses = () => {
    const base = "fixed z-50";
    switch (position) {
      case "bottom-right":
        return `${base} bottom-6 right-6`;
      case "bottom-left":
        return `${base} bottom-6 left-6`;
      case "top-right":
        return `${base} top-6 right-6`;
      case "top-left":
        return `${base} top-6 left-6`;
      default:
        return `${base} bottom-6 right-6`;
    }
  };

  return (
    <div className={getPositionClasses()} data-testid="chat-widget-embed">
      {/* Chat Button */}
      {!isOpen && (
        <Button
          onClick={() => setIsOpen(true)}
          className="w-14 h-14 rounded-full shadow-lg hover:scale-105 transition-transform"
          style={{ backgroundColor: themeColor }}
          data-testid="chat-button"
        >
          <MessageCircle className="w-6 h-6 text-white" />
        </Button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <Card className={`w-80 shadow-xl border-0 ${isMinimized ? 'h-auto' : 'h-96'}`}>
          {/* Header */}
          <CardHeader 
            className="p-4 text-white rounded-t-lg"
            style={{ backgroundColor: themeColor }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-medium text-sm" data-testid="chat-widget-name">{name}</h3>
                  <div className="flex items-center space-x-1">
                    <div className={`w-2 h-2 rounded-full ${isConnected || isPreview ? 'bg-green-400' : 'bg-red-400'}`} />
                    <span className="text-xs opacity-90">
                      {isConnected || isPreview ? 'Online' : 'Connecting...'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="text-white hover:bg-white/20 w-8 h-8 p-0"
                  data-testid="button-minimize"
                >
                  <Minimize2 className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                  className="text-white hover:bg-white/20 w-8 h-8 p-0"
                  data-testid="button-close"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardHeader>

          {/* Messages */}
          {!isMinimized && (
            <CardContent className="p-0 flex flex-col h-80">
              <div className="flex-1 overflow-y-auto p-4 space-y-3" data-testid="messages-container">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.isFromUser ? 'justify-end' : 'justify-start'}`}
                    data-testid={`message-${message.id}`}
                  >
                    <div
                      className={`max-w-[80%] p-3 rounded-lg text-sm ${
                        message.isFromUser
                          ? 'text-white'
                          : 'bg-muted text-foreground'
                      }`}
                      style={message.isFromUser ? { backgroundColor: themeColor } : {}}
                    >
                      <p>{message.content}</p>
                      <p className={`text-xs mt-1 ${
                        message.isFromUser ? 'text-white/70' : 'text-muted-foreground'
                      }`}>
                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Input */}
              <div className="p-4 border-t border-border">
                <div className="flex space-x-2">
                  <Input
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type your message..."
                    className="flex-1 text-sm"
                    disabled={!isConnected && !isPreview}
                    data-testid="input-message"
                  />
                  <Button
                    onClick={sendMessage}
                    size="sm"
                    disabled={!inputValue.trim() || (!isConnected && !isPreview)}
                    style={{ backgroundColor: themeColor }}
                    className="text-white hover:opacity-90"
                    data-testid="button-send"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          )}
        </Card>
      )}

      {/* Preview Badge */}
      {isPreview && (
        <Badge className="absolute -top-2 -left-2 bg-amber-500 text-white">
          Preview
        </Badge>
      )}
    </div>
  );
}
