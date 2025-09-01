import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { ClipboardList, Clock, CheckCircle, XCircle, AlertCircle, MessageSquare } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface OrderRequest {
  id: string;
  businessId: string;
  conversationId: string;
  orderId: string;
  requestType: string;
  industry: string;
  status: string;
  customerMessage: string;
  adminNotes?: string;
  processedBy?: string;
  processedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export default function OrderRequests() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [selectedRequest, setSelectedRequest] = useState<OrderRequest | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isUpdateDialogOpen, setIsUpdateDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [adminNotes, setAdminNotes] = useState("");

  // Fetch user's businesses to check if they have SMM businesses
  const { data: businesses = [], isLoading: businessesLoading } = useQuery({
    queryKey: ["/api/businesses"],
    retry: false,
  });

  // Check if user has any SMM panel businesses
  const smmBusinesses = businesses.filter((business: any) => business.industry === 'smm_panel');
  const hasSmmBusiness = smmBusinesses.length > 0;

  const { data: orderRequests = [], isLoading } = useQuery<OrderRequest[]>({
    queryKey: ["/api/order-requests"],
    retry: false,
    enabled: hasSmmBusiness, // Only fetch if user has SMM businesses
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, adminNotes }: { id: string; status: string; adminNotes: string }) => {
      await apiRequest("PUT", `/api/order-requests/${id}/status`, { status, adminNotes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/order-requests"] });
      setIsUpdateDialogOpen(false);
      setSelectedRequest(null);
      toast({
        title: "Success",
        description: "Order request status updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleUpdateStatus = () => {
    if (!selectedRequest || !newStatus) return;
    updateStatusMutation.mutate({
      id: selectedRequest.id,
      status: newStatus,
      adminNotes: adminNotes || selectedRequest.adminNotes || ""
    });
  };

  const openUpdateDialog = (request: OrderRequest) => {
    setSelectedRequest(request);
    setNewStatus(request.status);
    setAdminNotes(request.adminNotes || "");
    setIsUpdateDialogOpen(true);
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-yellow-100 text-yellow-800";
      case "in_progress": return "bg-blue-100 text-blue-800";
      case "completed": return "bg-green-100 text-green-800";
      case "rejected": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending": return <Clock className="w-4 h-4" />;
      case "in_progress": return <AlertCircle className="w-4 h-4" />;
      case "completed": return <CheckCircle className="w-4 h-4" />;
      case "rejected": return <XCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const getRequestTypeDisplay = (type: string) => {
    switch (type) {
      case "speed_up": return "Speed Up";
      case "refill": return "Refill";
      case "cancel_order": return "Cancel Order";
      case "order_lookup": return "Order Lookup";
      default: return type.replace("_", " ");
    }
  };

  const filteredRequests = orderRequests.filter(request => 
    statusFilter === "all" || request.status === statusFilter
  );

  if (businessesLoading || isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  // Show message for non-SMM businesses
  if (!hasSmmBusiness) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Order Requests</h1>
            <p className="text-gray-600 mt-1">Customer order request tracking</p>
          </div>
        </div>

        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <ClipboardList className="w-12 h-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Order Requests Not Available</h3>
            <p className="text-gray-500 text-center max-w-md mb-4">
              Order request tracking is specifically designed for SMM Panel businesses. 
              This feature helps track customer requests like "speed up order 12345" or "refill order 67890".
            </p>
            <p className="text-sm text-gray-400 text-center max-w-md">
              If you have an SMM Panel business, make sure it's set to the "SMM Panel" industry in your business settings.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Order Requests</h1>
          <p className="text-gray-600 mt-1">Manage customer order requests and support tickets</p>
        </div>
        <div className="flex items-center space-x-4">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48" data-testid="select-status-filter">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Requests</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {filteredRequests.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <ClipboardList className="w-12 h-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Order Requests</h3>
            <p className="text-gray-500 text-center max-w-md">
              {statusFilter === "all" 
                ? "No customer order requests have been submitted yet. When customers use commands like 'speed up order 12345', they'll appear here."
                : `No ${statusFilter} requests found. Try changing the filter or check back later.`
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((request) => (
            <Card key={request.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-3">
                      <CardTitle className="text-lg">Order #{request.orderId}</CardTitle>
                      <Badge className={getStatusBadgeColor(request.status)} data-testid={`badge-status-${request.id}`}>
                        <div className="flex items-center space-x-1">
                          {getStatusIcon(request.status)}
                          <span>{request.status.replace("_", " ")}</span>
                        </div>
                      </Badge>
                    </div>
                    <CardDescription>
                      <strong>{getRequestTypeDisplay(request.requestType)}</strong> • 
                      {request.industry === "smm_panel" ? " SMM Panel" : ` ${request.industry}`} • 
                      {formatDistanceToNow(new Date(request.createdAt))} ago
                    </CardDescription>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => openUpdateDialog(request)}
                    data-testid={`button-update-${request.id}`}
                  >
                    Update Status
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Customer Message:</Label>
                    <div className="flex items-start space-x-2 mt-1">
                      <MessageSquare className="w-4 h-4 text-gray-400 mt-0.5" />
                      <p className="text-sm text-gray-900 bg-gray-50 p-2 rounded">{request.customerMessage}</p>
                    </div>
                  </div>
                  {request.adminNotes && (
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Admin Notes:</Label>
                      <p className="text-sm text-gray-600 mt-1">{request.adminNotes}</p>
                    </div>
                  )}
                  {request.processedAt && (
                    <div className="text-xs text-gray-500">
                      Last updated: {formatDistanceToNow(new Date(request.processedAt))} ago
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Update Status Dialog */}
      <Dialog open={isUpdateDialogOpen} onOpenChange={setIsUpdateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Order Request</DialogTitle>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Order ID: {selectedRequest.orderId}</Label>
                <p className="text-sm text-gray-600">Request Type: {getRequestTypeDisplay(selectedRequest.requestType)}</p>
              </div>
              
              <div>
                <Label htmlFor="status">New Status</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger data-testid="select-new-status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="admin-notes">Admin Notes</Label>
                <Textarea
                  id="admin-notes"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Add notes about this request (optional)"
                  rows={3}
                  data-testid="textarea-admin-notes"
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsUpdateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleUpdateStatus} 
                  disabled={updateStatusMutation.isPending || !newStatus}
                  data-testid="button-save-status"
                >
                  {updateStatusMutation.isPending ? "Updating..." : "Update Request"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}