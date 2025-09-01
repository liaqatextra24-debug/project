import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import Sidebar from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import { 
  MessageCircle, 
  Bot, 
  CheckCircle, 
  Clock, 
  Plus,
  Bell,
  Upload,
  BarChart3,
  CreditCard,
  Edit,
  Trash2,
  TrendingUp,
  Menu
} from "lucide-react";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Navigation handlers for quick actions
  const handleCreateWidget = () => setLocation("/chat-widget");
  const handleUploadKnowledge = () => setLocation("/knowledge-base");
  const handleViewAnalytics = () => setLocation("/analytics");
  const handleManageSubscription = () => setLocation("/billing");

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/analytics/stats"],
    retry: false,
    refetchInterval: 30000, // Refresh every 30 seconds for real-time data
    staleTime: 0, // Force fresh data fetch
  });

  const { data: chatWidgets, isLoading: widgetsLoading } = useQuery({
    queryKey: ["/api/chat-widgets"],
    retry: false,
    refetchInterval: 60000, // Refresh every minute
    staleTime: 0, // Force fresh data fetch
  });

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar isOpen={isSidebarOpen} onToggle={() => setIsSidebarOpen(!isSidebarOpen)} />
      
      <main className="flex-1 overflow-hidden lg:ml-0">
        {/* Header */}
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
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">Dashboard</h2>
                <p className="text-sm text-muted-foreground hidden sm:block">Monitor your chatbot performance and manage your business</p>
              </div>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4">
              <Button
                variant="ghost"
                size="sm"
                className="relative"
                data-testid="button-notifications"
              >
                <Bell className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-destructive rounded-full"></span>
              </Button>
              <Button onClick={handleCreateWidget} data-testid="button-new-widget">
                <Plus className="w-4 h-4 mr-2" />
                New Widget
              </Button>
            </div>
          </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-8 overflow-y-auto max-h-[calc(100vh-100px)]">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Conversations</p>
                    <p className="text-2xl font-bold text-foreground" data-testid="text-total-conversations">
                      {statsLoading ? "..." : (stats as any)?.totalConversations || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <MessageCircle className="w-6 h-6 text-primary" />
                  </div>
                </div>
                <div className="mt-4 flex items-center">
                  <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
                  <span className="text-sm text-green-600 font-medium">+12.5%</span>
                  <span className="text-sm text-muted-foreground ml-2">from last month</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Active Widgets</p>
                    <p className="text-2xl font-bold text-foreground" data-testid="text-active-widgets">
                      {statsLoading ? "..." : (stats as any)?.activeWidgets || 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-500/10 rounded-lg flex items-center justify-center">
                    <Bot className="w-6 h-6 text-green-600" />
                  </div>
                </div>
                <div className="mt-4 flex items-center">
                  <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
                  <span className="text-sm text-green-600 font-medium">+2</span>
                  <span className="text-sm text-muted-foreground ml-2">this week</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Resolution Rate</p>
                    <p className="text-2xl font-bold text-foreground" data-testid="text-resolution-rate">
                      {statsLoading ? "..." : `${(stats as any)?.resolutionRate || 0}%`}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
                <div className="mt-4 flex items-center">
                  <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
                  <span className="text-sm text-green-600 font-medium">+3.2%</span>
                  <span className="text-sm text-muted-foreground ml-2">improvement</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Avg Response Time</p>
                    <p className="text-2xl font-bold text-foreground" data-testid="text-avg-response-time">
                      {statsLoading ? "..." : `${(stats as any)?.avgResponseTime || 0}s`}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-amber-500/10 rounded-lg flex items-center justify-center">
                    <Clock className="w-6 h-6 text-amber-600" />
                  </div>
                </div>
                <div className="mt-4 flex items-center">
                  <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
                  <span className="text-sm text-green-600 font-medium">-0.5s</span>
                  <span className="text-sm text-muted-foreground ml-2">faster</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Quick Actions */}
            <div className="lg:col-span-1">
              <Card className="h-fit">
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    variant="outline" 
                    className="w-full justify-between h-auto p-4 bg-primary/5 border-primary/20 hover:bg-primary/10"
                    onClick={handleCreateWidget}
                    data-testid="button-create-widget"
                  >
                    <div className="flex items-center space-x-3">
                      <Plus className="w-5 h-5 text-primary" />
                      <span className="font-medium">Create New Widget</span>
                    </div>
                    <span>→</span>
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    className="w-full justify-between h-auto p-4 bg-green-500/5 border-green-500/20 hover:bg-green-500/10"
                    onClick={handleUploadKnowledge}
                    data-testid="button-upload-knowledge"
                  >
                    <div className="flex items-center space-x-3">
                      <Upload className="w-5 h-5 text-green-600" />
                      <span className="font-medium">Upload Knowledge Base</span>
                    </div>
                    <span>→</span>
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    className="w-full justify-between h-auto p-4 bg-blue-500/5 border-blue-500/20 hover:bg-blue-500/10"
                    onClick={handleViewAnalytics}
                    data-testid="button-view-analytics"
                  >
                    <div className="flex items-center space-x-3">
                      <BarChart3 className="w-5 h-5 text-blue-600" />
                      <span className="font-medium">View Analytics</span>
                    </div>
                    <span>→</span>
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    className="w-full justify-between h-auto p-4 bg-amber-500/5 border-amber-500/20 hover:bg-amber-500/10"
                    onClick={handleManageSubscription}
                    data-testid="button-manage-subscription"
                  >
                    <div className="flex items-center space-x-3">
                      <CreditCard className="w-5 h-5 text-amber-600" />
                      <span className="font-medium">Manage Subscription</span>
                    </div>
                    <span>→</span>
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Recent Activity</CardTitle>
                  <Button variant="link" size="sm" data-testid="button-view-all-activity">
                    View All
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-start space-x-4 p-4 bg-muted/30 rounded-lg">
                    <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">Conversation resolved</p>
                      <p className="text-sm text-muted-foreground">Customer inquiry about pricing was successfully resolved</p>
                      <p className="text-xs text-muted-foreground mt-1">2 minutes ago</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-4 p-4 bg-muted/30 rounded-lg">
                    <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">New widget created</p>
                      <p className="text-sm text-muted-foreground">Support widget for Product Documentation page</p>
                      <p className="text-xs text-muted-foreground mt-1">15 minutes ago</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-4 p-4 bg-muted/30 rounded-lg">
                    <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center flex-shrink-0">
                      <Upload className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">Knowledge base updated</p>
                      <p className="text-sm text-muted-foreground">Added 15 new FAQ entries for product features</p>
                      <p className="text-xs text-muted-foreground mt-1">1 hour ago</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Active Widgets Table */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Active Chat Widgets</CardTitle>
              <Button onClick={handleCreateWidget} data-testid="button-add-widget">
                <Plus className="w-4 h-4 mr-2" />
                Add Widget
              </Button>
            </CardHeader>
            <CardContent>
              {widgetsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin w-6 h-6 border-4 border-primary border-t-transparent rounded-full" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-4 font-medium text-muted-foreground">Widget Name</th>
                        <th className="text-left py-3 px-4 font-medium text-muted-foreground">Website</th>
                        <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                        <th className="text-left py-3 px-4 font-medium text-muted-foreground">Last Active</th>
                        <th className="text-right py-3 px-4 font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(chatWidgets as any)?.map((widget: any) => (
                        <tr key={widget.id} className="border-b border-border last:border-b-0" data-testid={`row-widget-${widget.id}`}>
                          <td className="py-4 px-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                                <Bot className="w-4 h-4 text-primary" />
                              </div>
                              <span className="font-medium text-foreground">{widget.name}</span>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-muted-foreground">{widget.website || 'Not specified'}</td>
                          <td className="py-4 px-4">
                            <Badge variant={widget.isActive ? "default" : "secondary"}>
                              {widget.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </td>
                          <td className="py-4 px-4 text-muted-foreground">
                            {new Date(widget.updatedAt).toLocaleDateString()}
                          </td>
                          <td className="py-4 px-4 text-right">
                            <div className="flex items-center justify-end space-x-2">
                              <Button 
                                variant="ghost" 
                                size="sm"
                                data-testid={`button-edit-${widget.id}`}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                data-testid={`button-analytics-${widget.id}`}
                              >
                                <BarChart3 className="w-4 h-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="text-destructive hover:text-destructive"
                                data-testid={`button-delete-${widget.id}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )) || (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-muted-foreground">
                            No chat widgets found. Create your first widget to get started.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Onboarding Section */}
          <div className="bg-gradient-to-r from-primary/10 to-blue-500/10 p-6 rounded-lg border border-primary/20 mt-8">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-foreground mb-2">Complete Your Setup</h3>
                <p className="text-muted-foreground mb-4">Follow these steps to get the most out of your ChatBot Pro experience</p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center space-x-3 p-3 bg-card rounded-lg border border-border">
                    <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">Account Setup</p>
                      <p className="text-xs text-muted-foreground">Complete</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3 p-3 bg-card rounded-lg border border-border">
                    <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-sm font-bold">2</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">Create Widget</p>
                      <p className="text-xs text-muted-foreground">In Progress</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3 p-3 bg-card rounded-lg border border-border">
                    <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-muted-foreground text-sm font-bold">3</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">Upload Knowledge</p>
                      <p className="text-xs text-muted-foreground">Pending</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <Button onClick={handleCreateWidget} className="ml-6" data-testid="button-continue-setup">
                Continue Setup
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
