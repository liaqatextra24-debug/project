import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { useNotificationSound } from "@/hooks/useNotificationSound";
import { MessageCircle, User, Bot, Send, Clock, CheckCircle, AlertCircle, Menu, ArrowLeft } from "lucide-react";

export default function ChatSupport() {
  const { toast } = useToast();
  const { playNotificationSound, playMessageSound, initAudioContext } = useNotificationSound();
  const [selectedConversation, setSelectedConversation] = useState<any>(null);
  const [messageInput, setMessageInput] = useState("");
  const [selectedBusiness, setSelectedBusiness] = useState<string>("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showConversationsList, setShowConversationsList] = useState(true);
  const previousMessagesCount = useRef<{ [conversationId: string]: number }>({});
  const previousConversationsCount = useRef<number>(0);


  // Fetch businesses
  const { data: businesses } = useQuery({
    queryKey: ["/api/businesses"],
    retry: false,
  });

  // Fetch conversations that need human support or are active
  const { data: conversations, isLoading } = useQuery({
    queryKey: ["/api/conversations"],
    refetchInterval: 5000, // Refresh every 5 seconds for real-time updates
    retry: false,
    staleTime: 0, // Force fresh data fetch
  });

  // Fetch messages for selected conversation
  const { data: messages } = useQuery({
    queryKey: ["/api/conversations", selectedConversation?.id, "messages"],
    enabled: !!selectedConversation?.id,
    refetchInterval: 2000, // Refresh every 2 seconds for real-time chat
    retry: false,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: { conversationId: string; message: string; isHuman: boolean }) => {
      await apiRequest("POST", "/api/conversations/reply", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations", selectedConversation?.id, "messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      setMessageInput("");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
      });
    },
  });

  const updateConversationStatusMutation = useMutation({
    mutationFn: async (data: { conversationId: string; status: string }) => {
      await apiRequest("PATCH", `/api/conversations/${data.conversationId}/status`, { status: data.status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      toast({
        title: "Success",
        description: "Conversation status updated",
      });
    },
  });

  const toggleAutoResponseMutation = useMutation({
    mutationFn: async (data: { businessId: string; autoResponseEnabled: boolean }) => {
      await apiRequest("PATCH", `/api/businesses/${data.businessId}/auto-response`, { 
        autoResponseEnabled: data.autoResponseEnabled 
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/businesses"] });
      toast({
        title: "Success",
        description: "Auto-response setting updated",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update auto-response setting",
        variant: "destructive",
      });
    },
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (conversationId: string) => {
      await apiRequest("PATCH", `/api/conversations/${conversationId}/read`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
    },
  });

  const resolveConversationMutation = useMutation({
    mutationFn: async (conversationId: string) => {
      await apiRequest("PATCH", `/api/conversations/${conversationId}/resolve`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      setSelectedConversation(null);
      toast({
        title: "Success",
        description: "Conversation marked as resolved",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to resolve conversation",
        variant: "destructive",
      });
    },
  });

  // Initialize audio context on user interaction
  useEffect(() => {
    const enableAudio = () => {
      initAudioContext();
      document.removeEventListener('click', enableAudio);
    };
    document.addEventListener('click', enableAudio);
    return () => document.removeEventListener('click', enableAudio);
  }, [initAudioContext]);

  // Sound notification for new conversations
  useEffect(() => {
    if (conversations && conversations.length > previousConversationsCount.current) {
      if (previousConversationsCount.current > 0) {
        playNotificationSound();
      }
      previousConversationsCount.current = conversations.length;
    }
  }, [conversations, playNotificationSound]);

  // Sound notification for new messages in selected conversation
  useEffect(() => {
    if (messages && selectedConversation) {
      const currentCount = messages.length;
      const previousCount = previousMessagesCount.current[selectedConversation.id] || 0;
      
      if (currentCount > previousCount && previousCount > 0) {
        // Check if the latest message is from customer (not admin)
        const latestMessage = messages[messages.length - 1];
        if (latestMessage && !latestMessage.isHuman) {
          playMessageSound();
        }
      }
      
      previousMessagesCount.current[selectedConversation.id] = currentCount;
    }
  }, [messages, selectedConversation, playMessageSound]);

  const handleSendMessage = () => {
    if (!messageInput.trim() || !selectedConversation) return;

    sendMessageMutation.mutate({
      conversationId: selectedConversation.id,
      message: messageInput.trim(),
      isHuman: true
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ai_handled': return 'bg-green-500';
      case 'human_needed': return 'bg-yellow-500';
      case 'human_active': return 'bg-blue-500';
      case 'resolved': return 'bg-green-600';
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ai_handled': return <Bot className="w-3 h-3" />;
      case 'human_needed': return <AlertCircle className="w-3 h-3" />;
      case 'human_active': return <User className="w-3 h-3" />;
      case 'resolved': return <CheckCircle className="w-3 h-3" />;
      default: return <Clock className="w-3 h-3" />;
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar isOpen={isSidebarOpen} onToggle={() => setIsSidebarOpen(!isSidebarOpen)} />
      
      <main className="flex-1 overflow-hidden lg:ml-0">
        <header className="bg-card border-b border-border px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                data-testid="button-mobile-menu"
              >
                <Menu className="w-5 h-5" />
              </Button>
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">Chat Support</h2>
                <p className="text-sm text-muted-foreground hidden sm:block">Manage customer conversations and provide human support</p>
              </div>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4">
              <div className="flex items-center space-x-2">
                <Label className="text-sm font-medium hidden sm:block">Business:</Label>
                <Select value={selectedBusiness} onValueChange={setSelectedBusiness}>
                  <SelectTrigger className="w-32 sm:w-48" data-testid="select-business">
                    <SelectValue placeholder="Select business" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.isArray(businesses) && businesses.map((business: any) => (
                      <SelectItem key={business.id} value={business.id}>
                        {business.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {selectedBusiness && (
                <Card className="p-3">
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center space-x-2">
                      <Bot className="w-4 h-4 text-blue-500" />
                      <span className="text-sm font-medium">AI</span>
                    </div>
                    <Switch 
                      id="auto-response"
                      checked={Array.isArray(businesses) ? businesses.find((b: any) => b.id === selectedBusiness)?.autoResponseEnabled ?? true : true}
                      onCheckedChange={(checked) => {
                        if (selectedBusiness) {
                          toggleAutoResponseMutation.mutate({
                            businessId: selectedBusiness,
                            autoResponseEnabled: checked
                          });
                        }
                      }}
                      disabled={toggleAutoResponseMutation.isPending}
                      data-testid="switch-auto-response"
                    />
                    <div className="flex items-center space-x-2">
                      <User className="w-4 h-4 text-green-500" />
                      <span className="text-sm font-medium">Manual</span>
                    </div>
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {Array.isArray(businesses) && businesses.find((b: any) => b.id === selectedBusiness)?.autoResponseEnabled 
                      ? 'AI automatically responds to customer messages' 
                      : 'Human agents handle all customer messages'}
                  </div>
                </Card>
              )}
            </div>
          </div>
        </header>

        <div className="flex flex-col lg:flex-row h-[calc(100vh-120px)]">
          {/* Conversations List */}
          <div className={cn(
            "w-full lg:w-1/3 border-b lg:border-b-0 lg:border-r border-border overflow-y-auto",
            showConversationsList ? "block" : "hidden lg:block"
          )}>
            <div className="p-4 border-b border-border">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-foreground">Active Conversations</h3>
                  <p className="text-sm text-muted-foreground">
                    {Array.isArray(conversations) ? conversations.length : 0} total conversations
                  </p>
                </div>
                {selectedConversation && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="lg:hidden"
                    onClick={() => setShowConversationsList(false)}
                    data-testid="button-view-chat"
                  >
                    View Chat →
                  </Button>
                )}
              </div>
            </div>
            
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin w-6 h-6 border-4 border-primary border-t-transparent rounded-full" />
              </div>
            ) : (
              <div className="space-y-2 p-4">
                {Array.isArray(conversations) && conversations.map((conversation: any) => (
                  <Card 
                    key={conversation.id}
                    className={`cursor-pointer transition-colors ${
                      selectedConversation?.id === conversation.id ? 'ring-2 ring-primary' : ''
                    }`}
                    onClick={() => {
                      setSelectedConversation(conversation);
                      // Auto mark as read when conversation is selected
                      if (conversation.unreadCount > 0) {
                        markAsReadMutation.mutate(conversation.id);
                      }
                      // On mobile, hide conversations list and show chat
                      if (window.innerWidth < 1024) {
                        setShowConversationsList(false);
                      }
                    }}
                    data-testid={`card-conversation-${conversation.id}`}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <div className={`w-3 h-3 rounded-full ${getStatusColor(conversation.status)}`} />
                          {getStatusIcon(conversation.status)}
                          <span className="text-sm font-medium">
                            {conversation.status.replace('_', ' ').toUpperCase()}
                          </span>
                          {conversation.unreadCount > 0 && (
                            <Badge variant="destructive" className="text-xs px-2 py-0.5">
                              {conversation.unreadCount} new
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline" className="text-xs">
                            {conversation.widgetName || 'Widget'}
                          </Badge>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {conversation.lastMessage || 'No messages yet'}
                      </p>
                      <div className="flex justify-between items-center mt-1">
                        <p className="text-xs text-muted-foreground">
                          {new Date(conversation.updatedAt).toLocaleString()}
                        </p>
                        {conversation.customerEmail && (
                          <p className="text-xs text-blue-600 font-medium">
                            📧 {conversation.customerEmail}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
                
                {(!Array.isArray(conversations) || conversations.length === 0) && (
                  <div className="text-center py-12">
                    <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-foreground mb-2">No active conversations</h3>
                    <p className="text-muted-foreground">Customer conversations will appear here when they need help</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Chat Interface */}
          <div className={cn(
            "flex-1 flex flex-col",
            !showConversationsList ? "block" : "hidden lg:flex"
          )}>
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <div className="p-4 border-b border-border bg-card">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="lg:hidden"
                        onClick={() => setShowConversationsList(true)}
                        data-testid="button-back-to-conversations"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </Button>
                      <div>
                        <h3 className="font-semibold text-foreground">
                          #{selectedConversation.id.slice(-8)}
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground">
                          {selectedConversation.widgetName}
                          <span className="hidden sm:inline"> • Status: {selectedConversation.status.replace('_', ' ')}</span>
                          {selectedConversation.customerEmail && (
                            <span className="block sm:inline">
                              <span className="hidden sm:inline"> • </span>
                              Email: <span className="text-blue-600 font-medium">{selectedConversation.customerEmail}</span>
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedConversation.unreadCount > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => markAsReadMutation.mutate(selectedConversation.id)}
                          disabled={markAsReadMutation.isPending}
                          data-testid="button-mark-read"
                          className="text-xs sm:text-sm"
                        >
                          <span className="hidden sm:inline">Mark as Read ({selectedConversation.unreadCount})</span>
                          <span className="sm:hidden">Read ({selectedConversation.unreadCount})</span>
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateConversationStatusMutation.mutate({
                          conversationId: selectedConversation.id,
                          status: 'human_active'
                        })}
                        disabled={selectedConversation.status === 'human_active' || selectedConversation.status === 'resolved'}
                        data-testid="button-take-conversation"
                        className="text-xs sm:text-sm"
                      >
                        <span className="hidden sm:inline">{selectedConversation.status === 'human_active' ? 'Active' : 'Take Conversation'}</span>
                        <span className="sm:hidden">{selectedConversation.status === 'human_active' ? 'Active' : 'Take'}</span>
                      </Button>
                      {selectedConversation.status !== 'resolved' && (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => resolveConversationMutation.mutate(selectedConversation.id)}
                          disabled={resolveConversationMutation.isPending}
                          className="bg-green-600 hover:bg-green-700 text-xs sm:text-sm"
                          data-testid="button-resolve"
                        >
                          <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                          <span className="hidden sm:inline">Resolve Issue</span>
                          <span className="sm:hidden">Resolve</span>
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateConversationStatusMutation.mutate({
                          conversationId: selectedConversation.id,
                          status: 'ai_handled'
                        })}
                        disabled={selectedConversation.status === 'resolved'}
                        data-testid="button-return-to-ai"
                        className="text-xs sm:text-sm hidden sm:flex"
                      >
                        Return to AI
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {Array.isArray(messages) && messages.map((message: any) => (
                    <div
                      key={message.id}
                      className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
                      data-testid={`message-${message.id}`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-[70%] p-3 rounded-lg ${
                          message.isUser
                            ? 'bg-primary text-primary-foreground'
                            : message.isHuman
                            ? 'bg-blue-500 text-white'
                            : 'bg-muted text-foreground'
                        }`}
                      >
                        <div className="flex items-center space-x-2 mb-1">
                          {message.isUser ? (
                            <User className="w-3 h-3" />
                          ) : message.isHuman ? (
                            <User className="w-3 h-3" />
                          ) : (
                            <Bot className="w-3 h-3" />
                          )}
                          <span className="text-xs opacity-75">
                            {message.isUser ? 'Customer' : message.isHuman ? 'Agent' : 'AI'}
                          </span>
                          <span className="text-xs opacity-75">
                            {new Date(message.createdAt).toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="text-sm">{message.content}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Message Input */}
                <div className="p-4 border-t border-border bg-card">
                  <div className="flex space-x-2">
                    <Input
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Type your response..."
                      className="flex-1"
                      data-testid="input-agent-message"
                    />
                    <Button
                      onClick={handleSendMessage}
                      disabled={!messageInput.trim() || sendMessageMutation.isPending}
                      data-testid="button-send-message"
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Press Enter to send • Shift+Enter for new line
                  </p>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <MessageCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-foreground mb-2">Select a Conversation</h3>
                  <p className="text-muted-foreground">
                    Choose a conversation from the left to start providing human support
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}