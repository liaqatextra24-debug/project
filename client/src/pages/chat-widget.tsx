import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Bot, Edit, Trash2, Code, Eye, Menu } from "lucide-react";

export default function ChatWidget() {
  const { toast } = useToast();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedWidget, setSelectedWidget] = useState<any>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const { data: chatWidgets, isLoading } = useQuery({
    queryKey: ["/api/chat-widgets"],
    retry: false,
  });

  const { data: businesses } = useQuery({
    queryKey: ["/api/businesses"],
    retry: false,
  });

  const createWidgetMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/chat-widgets", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat-widgets"] });
      setIsCreateDialogOpen(false);
      toast({
        title: "Success",
        description: "Chat widget created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create chat widget",
        variant: "destructive",
      });
    },
  });

  const deleteWidgetMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/chat-widgets/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat-widgets"] });
      toast({
        title: "Success",
        description: "Chat widget deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete chat widget",
        variant: "destructive",
      });
    },
  });

  const handleCreateWidget = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const data = {
      name: formData.get("name"),
      businessId: formData.get("businessId"),
      website: formData.get("website"),
      themeColor: formData.get("themeColor"),
      position: formData.get("position"),
      welcomeMessage: formData.get("welcomeMessage"),
    };
    createWidgetMutation.mutate(data);
  };

  const copyEmbedCode = (embedCode: string) => {
    navigator.clipboard.writeText(embedCode);
    toast({
      title: "Copied!",
      description: "Embed code copied to clipboard",
    });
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
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">Chat Widgets</h2>
                <p className="text-sm text-muted-foreground hidden sm:block">Create and manage your AI-powered chat widgets</p>
              </div>
            </div>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-widget">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Widget
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Create New Chat Widget</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateWidget} className="space-y-4">
                  <div>
                    <Label htmlFor="businessId">Select Business</Label>
                    <Select name="businessId" required>
                      <SelectTrigger data-testid="select-business">
                        <SelectValue placeholder="Choose a business" />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.isArray(businesses) && businesses?.map((business: any) => (
                          <SelectItem key={business.id} value={business.id}>
                            {business.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Widget Name</Label>
                      <Input
                        id="name"
                        name="name"
                        placeholder="Support Chat"
                        required
                        data-testid="input-widget-name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="website">Website URL</Label>
                      <Input
                        id="website"
                        name="website"
                        placeholder="https://example.com"
                        data-testid="input-website-url"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="welcomeMessage">Welcome Message</Label>
                    <Textarea
                      id="welcomeMessage"
                      name="welcomeMessage"
                      placeholder="Hi! How can I help you today?"
                      defaultValue="Hi! How can I help you today?"
                      data-testid="textarea-welcome-message"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="themeColor">Theme Color</Label>
                      <Input
                        id="themeColor"
                        name="themeColor"
                        type="color"
                        defaultValue="#3b82f6"
                        data-testid="input-theme-color"
                      />
                    </div>
                    <div>
                      <Label htmlFor="position">Position</Label>
                      <Select name="position" defaultValue="bottom-right">
                        <SelectTrigger data-testid="select-position">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="bottom-right">Bottom Right</SelectItem>
                          <SelectItem value="bottom-left">Bottom Left</SelectItem>
                          <SelectItem value="top-right">Top Right</SelectItem>
                          <SelectItem value="top-left">Top Left</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsCreateDialogOpen(false)}
                      data-testid="button-cancel"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createWidgetMutation.isPending}
                      data-testid="button-create"
                    >
                      {createWidgetMutation.isPending ? "Creating..." : "Create Widget"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </header>

        <div className="p-8">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.isArray(chatWidgets) && chatWidgets?.map((widget: any) => (
                <Card key={widget.id} className="relative" data-testid={`card-widget-${widget.id}`}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-8 h-8 rounded-lg flex items-center justify-center"
                          style={{ backgroundColor: `${widget.themeColor}20` }}
                        >
                          <Bot className="w-4 h-4" style={{ color: widget.themeColor }} />
                        </div>
                        <div>
                          <CardTitle className="text-lg">{widget.name}</CardTitle>
                          <p className="text-sm text-muted-foreground">Business: {widget.businessName || 'Unknown'}</p>
                          <p className="text-xs text-muted-foreground">{widget.website || 'No website'}</p>
                        </div>
                      </div>
                      <Badge variant={widget.isActive ? "default" : "secondary"}>
                        {widget.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm font-medium text-foreground">Welcome Message</p>
                        <p className="text-sm text-muted-foreground line-clamp-2">{widget.welcomeMessage}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">Position</p>
                        <p className="text-sm text-muted-foreground capitalize">{widget.position.replace('-', ' ')}</p>
                      </div>
                      <div className="flex space-x-2 pt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedWidget(widget);
                            setIsPreviewOpen(true);
                          }}
                          data-testid={`button-preview-${widget.id}`}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          Preview
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => copyEmbedCode(widget.embedCode)}
                          data-testid={`button-embed-${widget.id}`}
                        >
                          <Code className="w-4 h-4 mr-1" />
                          Embed
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => deleteWidgetMutation.mutate(widget.id)}
                          data-testid={`button-delete-${widget.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )) || (
                <div className="col-span-full text-center py-12">
                  <Bot className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">No chat widgets yet</h3>
                  <p className="text-muted-foreground mb-4">Create your first chat widget to get started</p>
                  <Button onClick={() => setIsCreateDialogOpen(true)} data-testid="button-create-first-widget">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Your First Widget
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Preview Dialog */}
        <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Widget Preview - {selectedWidget?.name}</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium mb-3">Widget Settings</h4>
                <div className="space-y-3 text-sm">
                  <div>
                    <span className="font-medium">Theme Color:</span>
                    <div className="flex items-center space-x-2 mt-1">
                      <div 
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: selectedWidget?.themeColor }}
                      />
                      <span>{selectedWidget?.themeColor}</span>
                    </div>
                  </div>
                  <div>
                    <span className="font-medium">Position:</span>
                    <span className="ml-2 capitalize">{selectedWidget?.position?.replace('-', ' ')}</span>
                  </div>
                  <div>
                    <span className="font-medium">Welcome Message:</span>
                    <p className="mt-1 text-muted-foreground">{selectedWidget?.welcomeMessage}</p>
                  </div>
                </div>
              </div>
              <div>
                <h4 className="font-medium mb-3">Live Preview</h4>
                <div className="bg-muted/50 rounded-lg p-8 relative min-h-[300px]">
                  <div 
                    className={`absolute ${
                      selectedWidget?.position?.includes('right') ? 'right-6' : 'left-6'
                    } ${
                      selectedWidget?.position?.includes('top') ? 'top-6' : 'bottom-6'
                    }`}
                  >
                    <div 
                      className="w-14 h-14 rounded-full flex items-center justify-center shadow-lg cursor-pointer hover:scale-105 transition-transform"
                      style={{ backgroundColor: selectedWidget?.themeColor }}
                    >
                      <Bot className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  
                  <div 
                    className={`absolute w-80 bg-card rounded-lg shadow-xl border border-border ${
                      selectedWidget?.position?.includes('right') ? 'right-6' : 'left-6'
                    } ${
                      selectedWidget?.position?.includes('top') ? 'top-24' : 'bottom-24'
                    }`}
                  >
                    <div 
                      className="p-4 rounded-t-lg text-white"
                      style={{ backgroundColor: selectedWidget?.themeColor }}
                    >
                      <h5 className="font-medium">{selectedWidget?.name}</h5>
                      <p className="text-sm opacity-90">{selectedWidget?.welcomeMessage}</p>
                    </div>
                    <div className="p-4 space-y-3 max-h-64 overflow-y-auto">
                      <div className="bg-muted p-3 rounded-lg text-sm">
                        {selectedWidget?.welcomeMessage}
                      </div>
                    </div>
                    <div className="p-4 border-t border-border">
                      <div className="flex space-x-2">
                        <Input placeholder="Type your message..." className="text-sm" />
                        <Button size="sm" style={{ backgroundColor: selectedWidget?.themeColor }}>
                          Send
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
