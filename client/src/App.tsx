import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import ChatWidget from "@/pages/chat-widget";
import ChatSupport from "@/pages/chat-support";
import KnowledgeBase from "@/pages/knowledge-base";
import ChatHistory from "@/pages/chat-history";
import Analytics from "@/pages/analytics";
import Billing from "@/pages/billing";
import Settings from "@/pages/settings";
import Businesses from "@/pages/businesses";
import OrderRequests from "@/pages/order-requests";
import SuperAdminDashboard from "@/pages/super-admin/dashboard";
import SuperAdminUsers from "@/pages/super-admin/users";
import SuperAdminPlanRequests from "@/pages/super-admin/plan-requests";
import SuperAdminSettings from "@/pages/super-admin/settings";
import SuperAdminSystemLogs from "@/pages/super-admin/system-logs";
import SuperAdminNotifications from "@/pages/super-admin/notifications";

function Router() {
  const { isAuthenticated, isLoading, user } = useAuth();

  return (
    <Switch>
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          {/* Super Admin Routes */}
          {(user as any)?.role === 'super_admin' ? (
            <>
              <Route path="/" component={SuperAdminDashboard} />
              <Route path="/super-admin/dashboard" component={SuperAdminDashboard} />
              <Route path="/admin/users" component={SuperAdminUsers} />
              <Route path="/admin/plan-requests" component={SuperAdminPlanRequests} />
              <Route path="/super-admin/settings" component={SuperAdminSettings} />
              <Route path="/super-admin/system-logs" component={SuperAdminSystemLogs} />
              <Route path="/super-admin/notifications" component={SuperAdminNotifications} />
            </>
          ) : (
            <>
              {/* Regular User Routes */}
              <Route path="/" component={Dashboard} />
              <Route path="/chat-widget" component={ChatWidget} />
              <Route path="/chat-support" component={ChatSupport} />
              <Route path="/knowledge-base" component={KnowledgeBase} />
              <Route path="/chat-history" component={ChatHistory} />
              <Route path="/analytics" component={Analytics} />
              <Route path="/billing" component={Billing} />
              <Route path="/businesses" component={Businesses} />
              <Route path="/order-requests" component={OrderRequests} />
              <Route path="/settings" component={Settings} />
            </>
          )}
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
