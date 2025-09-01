import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import Sidebar from "@/components/sidebar";
import { Users, CheckCircle, XCircle } from "lucide-react";

export default function SuperAdminUsers() {
  const { toast } = useToast();
  
  const { data: users, isLoading } = useQuery({
    queryKey: ["/api/admin/users"],
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ userId, role, isApproved }: { userId: string; role: string; isApproved: boolean }) => {
      await apiRequest("PATCH", `/api/admin/users/${userId}`, { role, isApproved });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "User updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleApproveUser = (userId: string) => {
    updateUserMutation.mutate({ userId, role: "user", isApproved: true });
  };

  const handleRejectUser = (userId: string) => {
    updateUserMutation.mutate({ userId, role: "user", isApproved: false });
  };

  const handleMakeAdmin = (userId: string) => {
    updateUserMutation.mutate({ userId, role: "admin", isApproved: true });
  };

  if (isLoading) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar />
        <main className="flex-1 p-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-1/4"></div>
            <div className="h-32 bg-muted rounded"></div>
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
          <div className="flex items-center space-x-3">
            <Users className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold text-foreground">User Management</h1>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>All Users</CardTitle>
            </CardHeader>
            <CardContent>
              {!users || users.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No users found</p>
              ) : (
                <div className="space-y-4">
                  {users.map((user: any) => (
                    <div
                      key={user.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                      data-testid={`user-card-${user.id}`}
                    >
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-primary">
                            {user.firstName?.[0] || user.email?.[0] || "U"}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-medium text-foreground">
                            {user.firstName && user.lastName 
                              ? `${user.firstName} ${user.lastName}`
                              : user.email || "Unknown User"
                            }
                          </h3>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                          <div className="flex items-center space-x-2 mt-1">
                            <Badge variant={user.role === "super_admin" ? "default" : user.role === "admin" ? "secondary" : "outline"}>
                              {user.role || "user"}
                            </Badge>
                            <Badge variant={user.isApproved ? "default" : "destructive"}>
                              {user.isApproved ? "Approved" : "Pending"}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      
                      {user.role !== "super_admin" && (
                        <div className="flex items-center space-x-2">
                          {!user.isApproved && (
                            <>
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => handleApproveUser(user.id)}
                                disabled={updateUserMutation.isPending}
                                data-testid={`button-approve-${user.id}`}
                              >
                                <CheckCircle className="w-4 h-4 mr-1" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleRejectUser(user.id)}
                                disabled={updateUserMutation.isPending}
                                data-testid={`button-reject-${user.id}`}
                              >
                                <XCircle className="w-4 h-4 mr-1" />
                                Reject
                              </Button>
                            </>
                          )}
                          {user.isApproved && user.role !== "admin" && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleMakeAdmin(user.id)}
                              disabled={updateUserMutation.isPending}
                              data-testid={`button-make-admin-${user.id}`}
                            >
                              Make Admin
                            </Button>
                          )}
                        </div>
                      )}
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