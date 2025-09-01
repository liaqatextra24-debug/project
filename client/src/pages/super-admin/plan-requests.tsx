import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import Sidebar from "@/components/sidebar";
import { FileText, CheckCircle, XCircle, Clock } from "lucide-react";

export default function SuperAdminPlanRequests() {
  const { toast } = useToast();
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [responseMessage, setResponseMessage] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [actionType, setActionType] = useState<"approve" | "reject">("approve");
  
  const { data: requests, isLoading } = useQuery({
    queryKey: ["/api/admin/plan-requests"],
  });

  const approveMutation = useMutation({
    mutationFn: async ({ requestId, message }: { requestId: string; message: string }) => {
      await apiRequest("POST", `/api/admin/approve-plan/${requestId}`, { responseMessage: message });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Plan request approved successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/plan-requests"] });
      setDialogOpen(false);
      setResponseMessage("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ requestId, message }: { requestId: string; message: string }) => {
      await apiRequest("POST", `/api/admin/reject-plan/${requestId}`, { responseMessage: message });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Plan request rejected",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/plan-requests"] });
      setDialogOpen(false);
      setResponseMessage("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAction = (request: any, type: "approve" | "reject") => {
    setSelectedRequest(request);
    setActionType(type);
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!selectedRequest) return;
    
    if (actionType === "approve") {
      approveMutation.mutate({ requestId: selectedRequest.id, message: responseMessage });
    } else {
      rejectMutation.mutate({ requestId: selectedRequest.id, message: responseMessage });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="outline"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case "approved":
        return <Badge variant="default"><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
      case "rejected":
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPlanBadge = (plan: string) => {
    const colors: Record<string, string> = {
      free: "outline",
      basic: "secondary", 
      pro: "default",
      enterprise: "destructive"
    };
    return <Badge variant={colors[plan] as any || "outline"}>{plan.toUpperCase()}</Badge>;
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
            <FileText className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold text-foreground">Plan Requests</h1>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>All Plan Requests</CardTitle>
            </CardHeader>
            <CardContent>
              {!requests || requests.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No plan requests found</p>
              ) : (
                <div className="space-y-4">
                  {requests.map((request: any) => (
                    <div
                      key={request.id}
                      className="p-6 border rounded-lg space-y-4"
                      data-testid={`request-card-${request.id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center space-x-3">
                            <h3 className="font-medium text-foreground">
                              Plan Upgrade Request
                            </h3>
                            {getStatusBadge(request.status)}
                          </div>
                          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                            <span>From: {getPlanBadge(request.currentPlan)}</span>
                            <span>→</span>
                            <span>To: {getPlanBadge(request.requestedPlan)}</span>
                          </div>
                          {request.requestMessage && (
                            <div className="mt-2">
                              <p className="text-sm font-medium text-foreground mb-1">Message:</p>
                              <p className="text-sm text-muted-foreground bg-muted p-2 rounded">
                                {request.requestMessage}
                              </p>
                            </div>
                          )}
                          {request.responseMessage && (
                            <div className="mt-2">
                              <p className="text-sm font-medium text-foreground mb-1">Admin Response:</p>
                              <p className="text-sm text-muted-foreground bg-muted p-2 rounded">
                                {request.responseMessage}
                              </p>
                            </div>
                          )}
                          <p className="text-xs text-muted-foreground">
                            Requested: {new Date(request.requestedAt).toLocaleDateString()}
                          </p>
                        </div>
                        
                        {request.status === "pending" && (
                          <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => handleAction(request, "approve")}
                              data-testid={`button-approve-request-${request.id}`}
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleAction(request, "reject")}
                              data-testid={`button-reject-request-${request.id}`}
                            >
                              <XCircle className="w-4 h-4 mr-1" />
                              Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === "approve" ? "Approve" : "Reject"} Plan Request
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedRequest && (
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm">
                  <strong>Request:</strong> {selectedRequest.currentPlan} → {selectedRequest.requestedPlan}
                </p>
                {selectedRequest.requestMessage && (
                  <p className="text-sm mt-2">
                    <strong>Message:</strong> {selectedRequest.requestMessage}
                  </p>
                )}
              </div>
            )}
            <div>
              <label className="text-sm font-medium text-foreground">
                Response Message (Optional)
              </label>
              <Textarea
                value={responseMessage}
                onChange={(e) => setResponseMessage(e.target.value)}
                placeholder="Add a message to the user..."
                className="mt-1"
                data-testid="textarea-response-message"
              />
            </div>
            <div className="flex items-center space-x-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setDialogOpen(false)}
                data-testid="button-cancel-action"
              >
                Cancel
              </Button>
              <Button
                variant={actionType === "approve" ? "default" : "destructive"}
                onClick={handleSubmit}
                disabled={approveMutation.isPending || rejectMutation.isPending}
                data-testid={`button-confirm-${actionType}`}
              >
                {actionType === "approve" ? "Approve" : "Reject"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}