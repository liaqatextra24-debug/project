import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/sidebar";
import { Bell, Plus, Send, Trash2, MarkAsRead } from "lucide-react";

interface SystemNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  targetRole: string;
  isRead: boolean;
  createdAt: string;
}

export default function SystemNotifications() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newNotification, setNewNotification] = useState({
    title: "",
    message: "",
    type: "info",
    targetRole: "user"
  });

  const { data: notifications, isLoading } = useQuery({
    queryKey: ["/api/admin/system-notifications"],
  });

  const createNotificationMutation = useMutation({
    mutationFn: async (notification: typeof newNotification) => {
      return apiRequest("POST", "/api/admin/system-notifications", notification);
    },
    onSuccess: () => {
      toast({
        title: "Notification Created",
        description: "System notification has been sent successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/system-notifications"] });
      setNewNotification({ title: "", message: "", type: "info", targetRole: "user" });
      setShowCreateForm(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create notification",
        variant: "destructive",
      });
    },
  });

  const deleteNotificationMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/admin/system-notifications/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Notification Deleted",
        description: "System notification has been deleted.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/system-notifications"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete notification",
        variant: "destructive",
      });
    },
  });

  const getNotificationBadgeColor = (type: string) => {
    switch (type) {
      case "info": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "warning": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "error": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "success": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "super_admin": return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300";
      case "admin": return "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300";
      case "user": return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  const handleCreateNotification = () => {
    if (!newNotification.title.trim() || !newNotification.message.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in both title and message fields.",
        variant: "destructive",
      });
      return;
    }
    createNotificationMutation.mutate(newNotification);
  };

  if (isLoading) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar />
        <main className="flex-1 p-8 overflow-auto">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <main className="flex-1 p-8 overflow-auto">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Bell className="w-8 h-8 text-primary" />
              <h1 className="text-3xl font-bold text-foreground">System Notifications</h1>
            </div>
            <Button 
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Create Notification
            </Button>
          </div>

          {/* Create Notification Form */}
          {showCreateForm && (
            <Card>
              <CardHeader>
                <CardTitle>Create System Notification</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Title</Label>
                    <Input
                      value={newNotification.title}
                      onChange={(e) => setNewNotification({ ...newNotification, title: e.target.value })}
                      placeholder="Notification title..."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Type</Label>
                    <Select
                      value={newNotification.type}
                      onValueChange={(value) => setNewNotification({ ...newNotification, type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="info">Info</SelectItem>
                        <SelectItem value="warning">Warning</SelectItem>
                        <SelectItem value="error">Error</SelectItem>
                        <SelectItem value="success">Success</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>Target Role</Label>
                  <Select
                    value={newNotification.targetRole}
                    onValueChange={(value) => setNewNotification({ ...newNotification, targetRole: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">All Users</SelectItem>
                      <SelectItem value="admin">Admins Only</SelectItem>
                      <SelectItem value="super_admin">Super Admins Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Message</Label>
                  <Textarea
                    value={newNotification.message}
                    onChange={(e) => setNewNotification({ ...newNotification, message: e.target.value })}
                    placeholder="Enter notification message..."
                    rows={4}
                  />
                </div>

                <div className="flex justify-end space-x-2">
                  <Button 
                    variant="outline" 
                    onClick={() => setShowCreateForm(false)}
                  >
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleCreateNotification}
                    disabled={createNotificationMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    Send Notification
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Notifications List */}
          <Card>
            <CardHeader>
              <CardTitle>All Notifications</CardTitle>
            </CardHeader>
            <CardContent>
              {!notifications || notifications.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Bell className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No system notifications found</p>
                  <p className="text-sm">Create your first notification to get started</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {notifications.map((notification: SystemNotification) => (
                    <div 
                      key={notification.id}
                      className="border rounded-lg p-4 space-y-3 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center space-x-3">
                            <h3 className="font-semibold text-lg">{notification.title}</h3>
                            <Badge className={getNotificationBadgeColor(notification.type)}>
                              {notification.type.toUpperCase()}
                            </Badge>
                            <Badge className={getRoleBadgeColor(notification.targetRole)}>
                              {notification.targetRole.replace('_', ' ').toUpperCase()}
                            </Badge>
                            {notification.isRead && (
                              <Badge variant="outline" className="text-xs">
                                READ
                              </Badge>
                            )}
                          </div>
                          
                          <p className="text-muted-foreground whitespace-pre-wrap">
                            {notification.message}
                          </p>
                          
                          <p className="text-xs text-muted-foreground">
                            Created: {new Date(notification.createdAt).toLocaleString()}
                          </p>
                        </div>

                        <div className="flex items-center space-x-2 ml-4">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => deleteNotificationMutation.mutate(notification.id)}
                            disabled={deleteNotificationMutation.isPending}
                            className="flex items-center gap-2"
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}