import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  CreditCard, 
  Check, 
  Star, 
  ArrowRight, 
  Clock, 
  FileText,
  Zap,
  Users,
  Shield
} from "lucide-react";

export default function Billing() {
  const { toast } = useToast();
  const [selectedPlan, setSelectedPlan] = useState<string>("");
  const [requestMessage, setRequestMessage] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: user } = useQuery({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  const { data: business } = useQuery({
    queryKey: ["/api/business"],
    retry: false,
  });

  const { data: planRequests = [] } = useQuery({
    queryKey: ["/api/plan-requests"],
    retry: false,
  });

  const requestPlanMutation = useMutation({
    mutationFn: async ({ plan, message }: { plan: string; message: string }) => {
      await apiRequest("POST", "/api/plan-request", {
        requestedPlan: plan,
        requestMessage: message
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Plan upgrade request submitted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/plan-requests"] });
      setDialogOpen(false);
      setRequestMessage("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handlePlanRequest = () => {
    if (!selectedPlan) return;
    requestPlanMutation.mutate({ plan: selectedPlan, message: requestMessage });
  };

  const plans = [
    {
      id: "free",
      name: "Free",
      price: 0,
      period: "month",
      description: "Perfect for getting started",
      features: [
        "Up to 100 conversations/month",
        "1 chat widget",
        "Basic knowledge base",
        "Community support"
      ],
      icon: Users,
      current: (business as any)?.currentPlan === "free",
      recommended: false
    },
    {
      id: "basic",
      name: "Basic",
      price: 29,
      period: "month", 
      description: "For growing businesses",
      features: [
        "Up to 1,000 conversations/month",
        "3 chat widgets",
        "Advanced knowledge base",
        "Email support",
        "Basic analytics"
      ],
      icon: Zap,
      current: (business as any)?.currentPlan === "basic",
      recommended: true
    },
    {
      id: "pro",
      name: "Professional",
      price: 79,
      period: "month",
      description: "For established companies",
      features: [
        "Up to 10,000 conversations/month",
        "Unlimited chat widgets",
        "Advanced knowledge base",
        "Priority support",
        "Advanced analytics",
        "Custom branding"
      ],
      icon: Shield,
      current: (business as any)?.currentPlan === "pro",
      recommended: false
    },
    {
      id: "enterprise",
      name: "Enterprise",
      price: 199,
      period: "month",
      description: "For large organizations",
      features: [
        "Unlimited conversations",
        "Unlimited chat widgets",
        "Advanced knowledge base",
        "24/7 phone support",
        "Advanced analytics",
        "Custom branding",
        "API access",
        "Dedicated account manager"
      ],
      icon: Star,
      current: (business as any)?.currentPlan === "enterprise",
      recommended: false
    }
  ];

  const currentPlanRequest = planRequests.find((req: any) => req.status === "pending");

  const getPlanStatusBadge = (plan: any) => {
    if (plan.current) {
      return <Badge variant="default">Current Plan</Badge>;
    }
    if (currentPlanRequest?.requestedPlan === plan.id) {
      return <Badge variant="outline"><Clock className="w-3 h-3 mr-1" />Pending Approval</Badge>;
    }
    return null;
  };

  const canRequestPlan = (planId: string) => {
    return !plans.find(p => p.id === planId)?.current && 
           (!currentPlanRequest || currentPlanRequest.requestedPlan !== planId);
  };

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      
      <main className="flex-1 overflow-hidden">
        <header className="bg-card border-b border-border px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold text-foreground">Billing & Plans</h2>
              <p className="text-muted-foreground mt-1">Manage your subscription and upgrade your plan</p>
            </div>
          </div>
        </header>

        <div className="p-8 overflow-y-auto">
          {/* Current Plan Status */}
          <div className="mb-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <CreditCard className="w-5 h-5" />
                  <span>Current Plan Status</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground capitalize">
                      {(business as any)?.currentPlan || "Free"} Plan
                    </h3>
                    <p className="text-muted-foreground">
                      {(business as any)?.planStatus === "active" ? "Active subscription" : "No active subscription"}
                    </p>
                  </div>
                  <Badge variant={(business as any)?.planStatus === "active" ? "default" : "outline"}>
                    {(business as any)?.planStatus || "free"}
                  </Badge>
                </div>
                
                {currentPlanRequest && (
                  <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                    <div className="flex items-start space-x-3">
                      <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                      <div>
                        <h4 className="font-medium text-blue-800 dark:text-blue-200">Pending Plan Request</h4>
                        <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                          Your request to upgrade to <strong>{currentPlanRequest?.requestedPlan}</strong> plan is pending approval.
                        </p>
                        {currentPlanRequest?.requestMessage && (
                          <p className="text-sm text-blue-600 dark:text-blue-400 mt-2 italic">
                            "{currentPlanRequest.requestMessage}"
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Available Plans */}
          <div className="space-y-6">
            <h3 className="text-2xl font-bold text-foreground">Available Plans</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {plans.map((plan) => {
                const IconComponent = plan.icon;
                return (
                  <Card 
                    key={plan.id} 
                    className={`relative ${plan.recommended ? 'ring-2 ring-primary' : ''}`}
                    data-testid={`card-plan-${plan.id}`}
                  >
                    {plan.recommended && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <Badge variant="default" className="bg-primary text-primary-foreground">
                          Recommended
                        </Badge>
                      </div>
                    )}
                    
                    <CardHeader className="text-center pb-4">
                      <div className="flex justify-center mb-4">
                        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                          plan.current ? 'bg-primary' : 'bg-muted'
                        }`}>
                          <IconComponent className={`w-6 h-6 ${
                            plan.current ? 'text-primary-foreground' : 'text-muted-foreground'
                          }`} />
                        </div>
                      </div>
                      
                      <CardTitle className="text-xl">{plan.name}</CardTitle>
                      <div className="space-y-1">
                        <div className="text-3xl font-bold text-foreground">
                          ${plan.price}
                          <span className="text-sm font-normal text-muted-foreground">/{plan.period}</span>
                        </div>
                        <p className="text-sm text-muted-foreground">{plan.description}</p>
                      </div>
                      
                      {getPlanStatusBadge(plan)}
                    </CardHeader>
                    
                    <CardContent className="pt-0">
                      <ul className="space-y-2 mb-6">
                        {plan.features.map((feature, index) => (
                          <li key={index} className="flex items-start space-x-2 text-sm">
                            <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                            <span className="text-muted-foreground">{feature}</span>
                          </li>
                        ))}
                      </ul>
                      
                      {plan.current ? (
                        <Button disabled className="w-full" data-testid={`button-current-${plan.id}`}>
                          Current Plan
                        </Button>
                      ) : canRequestPlan(plan.id) ? (
                        <Dialog open={dialogOpen && selectedPlan === plan.id} onOpenChange={(open) => {
                          setDialogOpen(open);
                          if (!open) setSelectedPlan("");
                        }}>
                          <DialogTrigger asChild>
                            <Button 
                              className="w-full" 
                              variant={plan.recommended ? "default" : "outline"}
                              onClick={() => setSelectedPlan(plan.id)}
                              data-testid={`button-request-${plan.id}`}
                            >
                              Request Upgrade
                              <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Request Plan Upgrade</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div className="p-4 bg-muted rounded-lg">
                                <h4 className="font-medium text-foreground">
                                  Upgrade to {plan.name} Plan
                                </h4>
                                <p className="text-sm text-muted-foreground mt-1">
                                  ${plan.price}/{plan.period} - {plan.description}
                                </p>
                              </div>
                              
                              <div>
                                <Label htmlFor="requestMessage">
                                  Message (Optional)
                                </Label>
                                <Textarea
                                  id="requestMessage"
                                  value={requestMessage}
                                  onChange={(e) => setRequestMessage(e.target.value)}
                                  placeholder="Tell us why you need this upgrade..."
                                  className="mt-1"
                                  data-testid="textarea-request-message"
                                />
                              </div>
                              
                              <div className="flex items-center space-x-2 justify-end">
                                <Button
                                  variant="outline"
                                  onClick={() => setDialogOpen(false)}
                                  data-testid="button-cancel-request"
                                >
                                  Cancel
                                </Button>
                                <Button
                                  onClick={handlePlanRequest}
                                  disabled={requestPlanMutation.isPending}
                                  data-testid="button-submit-request"
                                >
                                  <FileText className="w-4 h-4 mr-2" />
                                  Submit Request
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      ) : (
                        <Button disabled className="w-full" data-testid={`button-pending-${plan.id}`}>
                          <Clock className="w-4 h-4 mr-2" />
                          Pending Approval
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Plan Request History */}
          {planRequests.length > 0 && (
            <div className="mt-8">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <FileText className="w-5 h-5" />
                    <span>Request History</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {planRequests.map((request: any) => (
                      <div
                        key={request.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                        data-testid={`request-history-${request.id}`}
                      >
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className="font-medium text-foreground">
                              {request.currentPlan} → {request.requestedPlan}
                            </h4>
                            <Badge variant={
                              request.status === "approved" ? "default" : 
                              request.status === "rejected" ? "destructive" : "outline"
                            }>
                              {request.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            Requested: {new Date(request.requestedAt).toLocaleDateString()}
                          </p>
                          {request.responseMessage && (
                            <p className="text-sm text-muted-foreground mt-1 italic">
                              Admin response: "{request.responseMessage}"
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}