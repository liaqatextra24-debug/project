import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  User, 
  Bell, 
  Shield, 
  Key,
  Save,
  AlertTriangle,
  Eye,
  EyeOff
} from "lucide-react";

export default function Settings() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("profile");
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKeyValue, setApiKeyValue] = useState("");

  const { data: user } = useQuery({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  const { data: business } = useQuery({
    queryKey: ["/api/business"],
    retry: false,
  });



  const updateApiKeyMutation = useMutation({
    mutationFn: async (apiKey: string) => {
      await apiRequest("POST", "/api/business/api-key", { apiKey });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/business"] });
      toast({
        title: "Success", 
        description: "OpenAI API key updated successfully",
      });
      setApiKeyValue("");
      setShowApiKey(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update API key",
        variant: "destructive",
      });
    },
  });

  const handleApiKeyUpdate = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!apiKeyValue.trim()) {
      toast({
        title: "Error",
        description: "Please enter a valid API key",
        variant: "destructive",
      });
      return;
    }
    updateApiKeyMutation.mutate(apiKeyValue);
  };


  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "api-keys", label: "API Keys", icon: Key },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: Shield },
  ];

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      
      <main className="flex-1 overflow-hidden">
        <header className="bg-card border-b border-border px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Settings</h2>
              <p className="text-muted-foreground">Manage your account and business preferences</p>
            </div>
          </div>
        </header>

        <div className="flex">
          {/* Settings Navigation */}
          <aside className="w-64 bg-card border-r border-border p-6">
            <nav className="space-y-2">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-md text-left transition-colors ${
                    activeTab === tab.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
                  data-testid={`tab-${tab.id}`}
                >
                  <tab.icon className="w-5 h-5" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </aside>

          {/* Settings Content */}
          <div className="flex-1 p-8 overflow-y-auto">
            {activeTab === "profile" && (
              <div className="max-w-2xl">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <User className="w-5 h-5" />
                      <span>Profile Information</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="firstName">First Name</Label>
                        <Input
                          id="firstName"
                          defaultValue={(user as any)?.firstName || ""}
                          disabled
                          data-testid="input-first-name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="lastName">Last Name</Label>
                        <Input
                          id="lastName"
                          defaultValue={(user as any)?.lastName || ""}
                          disabled
                          data-testid="input-last-name"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        id="email"
                        type="email"
                        defaultValue={(user as any)?.email || ""}
                        disabled
                        data-testid="input-email"
                      />
                    </div>
                    <div className="p-4 bg-muted/30 rounded-lg">
                      <div className="flex items-start space-x-3">
                        <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
                        <div>
                          <h4 className="font-medium text-foreground">Profile managed by authentication provider</h4>
                          <p className="text-sm text-muted-foreground mt-1">
                            Your profile information is managed by your authentication provider and cannot be edited here.
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}


            {activeTab === "api-keys" && (
              <div className="max-w-2xl">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Key className="w-5 h-5" />
                      <span>OpenAI API Key</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                        <div className="flex items-start space-x-3">
                          <AlertTriangle className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                          <div>
                            <h4 className="font-medium text-blue-800 dark:text-blue-200">API Key Required</h4>
                            <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                              Your business needs an OpenAI API key to power the AI chatbot responses. 
                              Get your API key from{" "}
                              <a 
                                href="https://platform.openai.com/api-keys" 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="underline hover:no-underline"
                              >
                                OpenAI Platform
                              </a>
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Show current API key if exists */}
                      {(business as any)?.openaiApiKey ? (
                        <div className="space-y-4">
                          <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-start space-x-3">
                                <Key className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5" />
                                <div>
                                  <h4 className="font-medium text-green-800 dark:text-green-200">API Key Configured</h4>
                                  <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                                    {showApiKey 
                                      ? (business as any).openaiApiKey 
                                      : `${'*'.repeat(8)}...${(business as any).openaiApiKey.slice(-4)}`
                                    }
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                <button
                                  type="button"
                                  onClick={() => setShowApiKey(!showApiKey)}
                                  className="text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
                                  data-testid="button-toggle-api-key-visibility"
                                >
                                  {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="flex space-x-3">
                            <Button 
                              variant="outline"
                              onClick={() => {
                                setApiKeyValue((business as any).openaiApiKey);
                                setShowApiKey(true);
                              }}
                              data-testid="button-edit-api-key"
                            >
                              Edit API Key
                            </Button>
                            <Button 
                              variant="destructive"
                              onClick={() => updateApiKeyMutation.mutate("")}
                              disabled={updateApiKeyMutation.isPending}
                              data-testid="button-delete-api-key"
                            >
                              Delete API Key
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <form onSubmit={handleApiKeyUpdate} className="space-y-4">
                          <div>
                            <Label htmlFor="apiKey">OpenAI API Key</Label>
                            <div className="relative mt-1">
                              <Input
                                id="apiKey"
                                type={showApiKey ? "text" : "password"}
                                value={apiKeyValue}
                                onChange={(e) => setApiKeyValue(e.target.value)}
                                placeholder="sk-..."
                                className="pr-12"
                                data-testid="input-api-key"
                              />
                              <button
                                type="button"
                                onClick={() => setShowApiKey(!showApiKey)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                data-testid="button-toggle-api-key-visibility"
                              >
                                {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              Enter your OpenAI API key to enable AI responses
                            </p>
                          </div>

                          <Button 
                            type="submit" 
                            disabled={updateApiKeyMutation.isPending}
                            data-testid="button-save-api-key"
                          >
                            <Save className="w-4 h-4 mr-2" />
                            {updateApiKeyMutation.isPending ? "Saving..." : "Save API Key"}
                          </Button>
                        </form>
                      )}

                      {/* Update form when editing */}
                      {apiKeyValue && !(business as any)?.openaiApiKey && (
                        <form onSubmit={handleApiKeyUpdate} className="space-y-4 mt-4">
                          <div>
                            <Label htmlFor="newApiKey">New OpenAI API Key</Label>
                            <div className="relative mt-1">
                              <Input
                                id="newApiKey"
                                type={showApiKey ? "text" : "password"}
                                value={apiKeyValue}
                                onChange={(e) => setApiKeyValue(e.target.value)}
                                placeholder="sk-..."
                                className="pr-12"
                                data-testid="input-new-api-key"
                              />
                              <button
                                type="button"
                                onClick={() => setShowApiKey(!showApiKey)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                              >
                                {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                            </div>
                          </div>

                          <div className="flex space-x-3">
                            <Button 
                              type="submit" 
                              disabled={updateApiKeyMutation.isPending}
                              data-testid="button-update-api-key"
                            >
                              <Save className="w-4 h-4 mr-2" />
                              {updateApiKeyMutation.isPending ? "Updating..." : "Update API Key"}
                            </Button>
                            <Button 
                              type="button"
                              variant="outline"
                              onClick={() => setApiKeyValue("")}
                              data-testid="button-cancel-edit"
                            >
                              Cancel
                            </Button>
                          </div>
                        </form>
                      )}

                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === "notifications" && (
              <div className="max-w-2xl space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Bell className="w-5 h-5" />
                      <span>Notification Preferences</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-foreground">Email Notifications</h4>
                        <p className="text-sm text-muted-foreground">Receive email alerts for important events</p>
                      </div>
                      <Switch defaultChecked data-testid="switch-email-notifications" />
                    </div>
                    
                    <Separator />
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-foreground">New Conversation Alerts</h4>
                        <p className="text-sm text-muted-foreground">Get notified when a new conversation starts</p>
                      </div>
                      <Switch defaultChecked data-testid="switch-conversation-alerts" />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-foreground">Weekly Reports</h4>
                        <p className="text-sm text-muted-foreground">Receive weekly performance summaries</p>
                      </div>
                      <Switch defaultChecked data-testid="switch-weekly-reports" />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-foreground">System Updates</h4>
                        <p className="text-sm text-muted-foreground">Get notified about platform updates and maintenance</p>
                      </div>
                      <Switch data-testid="switch-system-updates" />
                    </div>
                    
                    <Separator />
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-foreground">Marketing Communications</h4>
                        <p className="text-sm text-muted-foreground">Receive tips, best practices, and product updates</p>
                      </div>
                      <Switch data-testid="switch-marketing-comms" />
                    </div>
                    
                    <Button data-testid="button-save-notifications">
                      <Save className="w-4 h-4 mr-2" />
                      Save Notification Settings
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === "security" && (
              <div className="max-w-2xl space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Shield className="w-5 h-5" />
                      <span>Security Settings</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <h4 className="font-medium text-foreground mb-2">Account Security</h4>
                      <p className="text-sm text-muted-foreground mb-4">
                        Your account is secured through your authentication provider.
                      </p>
                      <Button variant="outline" data-testid="button-logout-all-devices">
                        Sign Out All Devices
                      </Button>
                    </div>
                    
                    <Separator />
                    
                    <div>
                      <h4 className="font-medium text-foreground mb-2">API Access</h4>
                      <p className="text-sm text-muted-foreground mb-4">
                        Manage API keys for integrating with external services.
                      </p>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                          <div>
                            <p className="font-medium text-foreground">OpenAI API Key</p>
                            <p className="text-sm text-muted-foreground">
                              {process.env.OPENAI_API_KEY ? "Configured" : "Not configured"}
                            </p>
                          </div>
                          <Button variant="outline" size="sm" data-testid="button-manage-openai-key">
                            <Key className="w-4 h-4 mr-1" />
                            Manage
                          </Button>
                        </div>
                        
                        <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                          <div>
                            <p className="font-medium text-foreground">Stripe API Key</p>
                            <p className="text-sm text-muted-foreground">
                              {process.env.STRIPE_SECRET_KEY ? "Configured" : "Not configured"}
                            </p>
                          </div>
                          <Button variant="outline" size="sm" data-testid="button-manage-stripe-key">
                            <Key className="w-4 h-4 mr-1" />
                            Manage
                          </Button>
                        </div>
                      </div>
                    </div>
                    
                    <Separator />
                    
                    <div>
                      <h4 className="font-medium text-foreground mb-2">Data & Privacy</h4>
                      <p className="text-sm text-muted-foreground mb-4">
                        Manage your data and privacy preferences.
                      </p>
                      <div className="space-y-2">
                        <Button variant="outline" data-testid="button-export-data">
                          Export My Data
                        </Button>
                        <Button variant="outline" className="text-destructive hover:text-destructive" data-testid="button-delete-account">
                          Delete Account
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
