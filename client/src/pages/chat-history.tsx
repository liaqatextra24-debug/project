import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MessageCircle, Search, Filter, Eye, Download, Calendar } from "lucide-react";

export default function ChatHistory() {
  const [selectedConversation, setSelectedConversation] = useState<any>(null);
  const [isConversationOpen, setIsConversationOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: chatWidgets, isLoading: widgetsLoading } = useQuery({
    queryKey: ["/api/chat-widgets"],
    retry: false,
  });

  const { data: conversations, isLoading: conversationsLoading } = useQuery({
    queryKey: ["/api/conversations"],
    retry: false,
  });

  const { data: messages, isLoading: messagesLoading } = useQuery({
    queryKey: ["/api/conversations", selectedConversation?.id, "messages"],
    enabled: !!selectedConversation?.id,
    retry: false,
  });

  const viewConversation = async (conversation: any) => {
    setSelectedConversation(conversation);
    setIsConversationOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800";
      case "resolved": return "bg-blue-100 text-blue-800";
      case "closed": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const filteredConversations = conversations?.filter((conv: any) => {
    const matchesSearch = searchTerm === "" || 
      conv.visitorId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.summary?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || conv.status === statusFilter;
    return matchesSearch && matchesStatus;
  }) || [];

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      
      <main className="flex-1 overflow-hidden">
        <header className="bg-card border-b border-border px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Chat History</h2>
              <p className="text-muted-foreground">View and manage all customer conversations</p>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="outline" data-testid="button-export-history">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </header>

        <div className="p-8">
          {/* Filters */}
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                    <Input
                      placeholder="Search conversations..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                      data-testid="input-search-conversations"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[150px]" data-testid="select-status-filter">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Conversations List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <MessageCircle className="w-5 h-5" />
                <span>Conversations</span>
                <Badge variant="secondary">{filteredConversations.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {conversationsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="text-center py-12">
                  <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">No conversations found</h3>
                  <p className="text-muted-foreground">
                    {searchTerm || statusFilter !== "all" 
                      ? "Try adjusting your filters" 
                      : "Conversations will appear here once customers start chatting"}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-4 font-medium text-muted-foreground">Visitor</th>
                        <th className="text-left py-3 px-4 font-medium text-muted-foreground">Widget</th>
                        <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                        <th className="text-left py-3 px-4 font-medium text-muted-foreground">Started</th>
                        <th className="text-left py-3 px-4 font-medium text-muted-foreground">Rating</th>
                        <th className="text-right py-3 px-4 font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredConversations.map((conversation: any) => (
                        <tr key={conversation.id} className="border-b border-border last:border-b-0" data-testid={`row-conversation-${conversation.id}`}>
                          <td className="py-4 px-4">
                            <div>
                              <p className="font-medium text-foreground">{conversation.visitorId}</p>
                              {conversation.summary && (
                                <p className="text-sm text-muted-foreground line-clamp-1">{conversation.summary}</p>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-4 text-muted-foreground">
                            {chatWidgets?.find((w: any) => w.id === conversation.chatWidgetId)?.name || 'Unknown'}
                          </td>
                          <td className="py-4 px-4">
                            <Badge className={getStatusColor(conversation.status)}>
                              {conversation.status}
                            </Badge>
                          </td>
                          <td className="py-4 px-4 text-muted-foreground">
                            {new Date(conversation.createdAt).toLocaleDateString()} at {new Date(conversation.createdAt).toLocaleTimeString()}
                          </td>
                          <td className="py-4 px-4">
                            {conversation.satisfactionRating ? (
                              <div className="flex items-center space-x-1">
                                <span className="text-sm font-medium">{conversation.satisfactionRating}</span>
                                <span className="text-amber-500">★</span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-sm">-</span>
                            )}
                          </td>
                          <td className="py-4 px-4 text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => viewConversation(conversation)}
                              data-testid={`button-view-${conversation.id}`}
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              View
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Conversation Detail Dialog */}
        <Dialog open={isConversationOpen} onOpenChange={setIsConversationOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden">
            <DialogHeader>
              <DialogTitle>Conversation Details</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col h-full">
              {selectedConversation && (
                <div className="mb-4 p-4 bg-muted/30 rounded-lg">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Visitor:</span>
                      <p className="text-muted-foreground">{selectedConversation.visitorId}</p>
                    </div>
                    <div>
                      <span className="font-medium">Status:</span>
                      <Badge className={`ml-2 ${getStatusColor(selectedConversation.status)}`}>
                        {selectedConversation.status}
                      </Badge>
                    </div>
                    <div>
                      <span className="font-medium">Started:</span>
                      <p className="text-muted-foreground">
                        {new Date(selectedConversation.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <span className="font-medium">Rating:</span>
                      <p className="text-muted-foreground">
                        {selectedConversation.satisfactionRating ? 
                          `${selectedConversation.satisfactionRating} ★` : 'Not rated'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="flex-1 overflow-y-auto border border-border rounded-lg p-4 space-y-4">
                {messagesLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin w-6 h-6 border-4 border-primary border-t-transparent rounded-full" />
                  </div>
                ) : messages?.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No messages in this conversation</p>
                ) : (
                  messages?.map((message: any) => (
                    <div 
                      key={message.id} 
                      className={`flex ${message.isFromUser ? 'justify-end' : 'justify-start'}`}
                      data-testid={`message-${message.id}`}
                    >
                      <div 
                        className={`max-w-[70%] p-3 rounded-lg ${
                          message.isFromUser 
                            ? 'bg-primary text-primary-foreground' 
                            : 'bg-muted text-foreground'
                        }`}
                      >
                        <p className="text-sm">{message.content}</p>
                        <p className={`text-xs mt-1 ${
                          message.isFromUser ? 'text-primary-foreground/70' : 'text-muted-foreground'
                        }`}>
                          {new Date(message.createdAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
