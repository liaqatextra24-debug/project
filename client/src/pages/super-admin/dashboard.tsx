import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Sidebar from "@/components/sidebar";
import { Users, Building, FileText, Crown } from "lucide-react";

export default function SuperAdminDashboard() {
  const { data: users } = useQuery({
    queryKey: ["/api/admin/users"],
  });

  const { data: businesses } = useQuery({
    queryKey: ["/api/admin/businesses"],
  });

  const { data: requests } = useQuery({
    queryKey: ["/api/admin/plan-requests"],
  });

  const pendingUsers = users?.filter((user: any) => !user.isApproved).length || 0;
  const pendingRequests = requests?.filter((request: any) => request.status === 'pending').length || 0;

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <main className="flex-1 p-8 overflow-auto">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex items-center space-x-3">
            <Crown className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold text-foreground">Super Admin Dashboard</h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card data-testid="card-total-users">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <Users className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-total-users">
                  {users?.length || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  {pendingUsers > 0 && `${pendingUsers} pending approval`}
                </p>
              </CardContent>
            </Card>

            <Card data-testid="card-total-businesses">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Businesses</CardTitle>
                <Building className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-total-businesses">
                  {businesses?.length || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  Active business accounts
                </p>
              </CardContent>
            </Card>

            <Card data-testid="card-pending-requests">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
                <FileText className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-pending-requests">
                  {pendingRequests}
                </div>
                <p className="text-xs text-muted-foreground">
                  Plan upgrade requests
                </p>
              </CardContent>
            </Card>

            <Card data-testid="card-system-status">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">System Status</CardTitle>
                <div className="w-4 h-4 bg-green-500 rounded-full"></div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">Online</div>
                <p className="text-xs text-muted-foreground">
                  All systems operational
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Recent Users</CardTitle>
              </CardHeader>
              <CardContent>
                {!users || users.length === 0 ? (
                  <p className="text-muted-foreground">No users yet</p>
                ) : (
                  <div className="space-y-3">
                    {users.slice(0, 5).map((user: any) => (
                      <div key={user.id} className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium">
                            {user.firstName && user.lastName 
                              ? `${user.firstName} ${user.lastName}`
                              : user.email || "Unknown User"
                            }
                          </p>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Plan Requests</CardTitle>
              </CardHeader>
              <CardContent>
                {!requests || requests.length === 0 ? (
                  <p className="text-muted-foreground">No plan requests yet</p>
                ) : (
                  <div className="space-y-3">
                    {requests.slice(0, 5).map((request: any) => (
                      <div key={request.id} className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium">
                            {request.currentPlan} → {request.requestedPlan}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Status: {request.status}
                          </p>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(request.requestedAt).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}