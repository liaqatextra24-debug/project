import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/sidebar";
import { Settings, Globe, Palette, Mail, Shield, Save } from "lucide-react";

interface PlatformSetting {
  id: string;
  key: string;
  value: string;
  type: string;
  category: string;
  description: string;
  isPublic: boolean;
}

export default function SuperAdminSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("general");

  const { data: settings, isLoading } = useQuery({
    queryKey: ["/api/admin/platform-settings"],
  });

  const updateSettingMutation = useMutation({
    mutationFn: async ({ key, value, type }: { key: string; value: string; type: string }) => {
      return apiRequest("PUT", "/api/admin/platform-settings", { key, value, type });
    },
    onSuccess: () => {
      toast({
        title: "Setting Updated",
        description: "Platform setting has been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/platform-settings"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update setting",
        variant: "destructive",
      });
    },
  });

  const getSettingValue = (key: string) => {
    const setting = settings?.find((s: PlatformSetting) => s.key === key);
    return setting?.value || "";
  };

  const getSettingType = (key: string) => {
    const setting = settings?.find((s: PlatformSetting) => s.key === key);
    return setting?.type || "string";
  };

  const handleSaveSetting = (key: string, value: string, type: string = "string") => {
    updateSettingMutation.mutate({ key, value, type });
  };

  const SettingField = ({ 
    label, 
    settingKey, 
    type = "string", 
    placeholder = "", 
    description = "" 
  }: {
    label: string;
    settingKey: string;
    type?: string;
    placeholder?: string;
    description?: string;
  }) => {
    const [value, setValue] = useState(getSettingValue(settingKey));

    const handleSave = () => {
      handleSaveSetting(settingKey, value, type);
    };

    if (type === "boolean") {
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">{label}</Label>
              {description && (
                <p className="text-xs text-muted-foreground mt-1">{description}</p>
              )}
            </div>
            <Switch
              checked={value === "true"}
              onCheckedChange={(checked) => {
                const newValue = checked.toString();
                setValue(newValue);
                handleSaveSetting(settingKey, newValue, type);
              }}
            />
          </div>
        </div>
      );
    }

    if (type === "textarea") {
      return (
        <div className="space-y-2">
          <Label className="text-sm font-medium">{label}</Label>
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
          <Textarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            rows={3}
          />
          <Button 
            onClick={handleSave} 
            size="sm" 
            disabled={updateSettingMutation.isPending}
            className="mt-2"
          >
            <Save className="w-4 h-4 mr-2" />
            Save
          </Button>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        <Label className="text-sm font-medium">{label}</Label>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
        <div className="flex gap-2">
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            className="flex-1"
          />
          <Button 
            onClick={handleSave} 
            size="sm" 
            disabled={updateSettingMutation.isPending}
          >
            <Save className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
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
          <div className="flex items-center space-x-3">
            <Settings className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold text-foreground">Platform Settings</h1>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="general" className="flex items-center gap-2">
                <Settings className="w-4 h-4" />
                General
              </TabsTrigger>
              <TabsTrigger value="seo" className="flex items-center gap-2">
                <Globe className="w-4 h-4" />
                SEO
              </TabsTrigger>
              <TabsTrigger value="branding" className="flex items-center gap-2">
                <Palette className="w-4 h-4" />
                Branding
              </TabsTrigger>
              <TabsTrigger value="email" className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Email
              </TabsTrigger>
              <TabsTrigger value="security" className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Security
              </TabsTrigger>
            </TabsList>

            <TabsContent value="general" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>General Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <SettingField
                    label="Platform Name"
                    settingKey="platform_name"
                    placeholder="AI Customer Support Platform"
                    description="The name of your platform displayed throughout the application"
                  />
                  <SettingField
                    label="Platform Description"
                    settingKey="platform_description"
                    type="textarea"
                    placeholder="Create intelligent chatbots for customer support..."
                    description="Brief description of your platform"
                  />
                  <SettingField
                    label="Support Email"
                    settingKey="support_email"
                    placeholder="support@yourplatform.com"
                    description="Email address for customer support inquiries"
                  />
                  <SettingField
                    label="Max Businesses Per User"
                    settingKey="max_businesses_per_user"
                    type="number"
                    placeholder="5"
                    description="Maximum number of businesses a user can create"
                  />
                  <SettingField
                    label="Maintenance Mode"
                    settingKey="maintenance_mode"
                    type="boolean"
                    description="Enable maintenance mode to restrict access"
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="seo" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>SEO Configuration</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <SettingField
                    label="Meta Title"
                    settingKey="seo_meta_title"
                    placeholder="AI Customer Support Platform - Build Intelligent Chatbots"
                    description="Default title tag for your website (60 characters recommended)"
                  />
                  <SettingField
                    label="Meta Description"
                    settingKey="seo_meta_description"
                    type="textarea"
                    placeholder="Create and deploy AI-powered customer support chatbots. Easy setup, real-time chat, and intelligent responses."
                    description="Default meta description (160 characters recommended)"
                  />
                  <SettingField
                    label="Meta Keywords"
                    settingKey="seo_meta_keywords"
                    placeholder="AI chatbot, customer support, live chat, automation"
                    description="Comma-separated keywords for SEO"
                  />
                  <SettingField
                    label="Open Graph Title"
                    settingKey="seo_og_title"
                    placeholder="Build AI Customer Support Chatbots"
                    description="Title for social media sharing"
                  />
                  <SettingField
                    label="Open Graph Description"
                    settingKey="seo_og_description"
                    type="textarea"
                    placeholder="Transform your customer support with intelligent AI chatbots. Easy to setup and deploy."
                    description="Description for social media sharing"
                  />
                  <SettingField
                    label="Google Analytics ID"
                    settingKey="google_analytics_id"
                    placeholder="G-XXXXXXXXXX"
                    description="Google Analytics measurement ID"
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="branding" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Branding & Visual Identity</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <SettingField
                    label="Company Logo URL"
                    settingKey="brand_logo_url"
                    placeholder="https://yourcdn.com/logo.png"
                    description="URL to your company logo (recommended: 200x50px)"
                  />
                  <SettingField
                    label="Favicon URL"
                    settingKey="brand_favicon_url"
                    placeholder="https://yourcdn.com/favicon.ico"
                    description="URL to your favicon (32x32px ICO or PNG)"
                  />
                  <SettingField
                    label="Primary Brand Color"
                    settingKey="brand_primary_color"
                    placeholder="#3b82f6"
                    description="Main brand color in hex format"
                  />
                  <SettingField
                    label="Secondary Brand Color"
                    settingKey="brand_secondary_color"
                    placeholder="#1e40af"
                    description="Secondary brand color in hex format"
                  />
                  <SettingField
                    label="Footer Text"
                    settingKey="brand_footer_text"
                    placeholder="© 2025 Your Company. All rights reserved."
                    description="Copyright text displayed in the footer"
                  />
                  <SettingField
                    label="Custom CSS"
                    settingKey="brand_custom_css"
                    type="textarea"
                    placeholder=".custom-style { color: #333; }"
                    description="Additional CSS for custom styling"
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="email" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Email Configuration</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <SettingField
                    label="SMTP Host"
                    settingKey="email_smtp_host"
                    placeholder="smtp.gmail.com"
                    description="SMTP server hostname"
                  />
                  <SettingField
                    label="SMTP Port"
                    settingKey="email_smtp_port"
                    type="number"
                    placeholder="587"
                    description="SMTP server port (usually 587 or 465)"
                  />
                  <SettingField
                    label="SMTP Username"
                    settingKey="email_smtp_username"
                    placeholder="your-email@gmail.com"
                    description="SMTP authentication username"
                  />
                  <SettingField
                    label="From Email Address"
                    settingKey="email_from_address"
                    placeholder="noreply@yourplatform.com"
                    description="Email address used as sender"
                  />
                  <SettingField
                    label="From Name"
                    settingKey="email_from_name"
                    placeholder="AI Support Platform"
                    description="Name displayed as sender"
                  />
                  <SettingField
                    label="Enable Email Notifications"
                    settingKey="email_notifications_enabled"
                    type="boolean"
                    description="Send email notifications for important events"
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="security" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Security Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <SettingField
                    label="Max Login Attempts"
                    settingKey="security_max_login_attempts"
                    type="number"
                    placeholder="5"
                    description="Maximum failed login attempts before account lockout"
                  />
                  <SettingField
                    label="Session Timeout (minutes)"
                    settingKey="security_session_timeout"
                    type="number"
                    placeholder="1440"
                    description="User session timeout in minutes"
                  />
                  <SettingField
                    label="Force HTTPS"
                    settingKey="security_force_https"
                    type="boolean"
                    description="Redirect all HTTP traffic to HTTPS"
                  />
                  <SettingField
                    label="Enable API Rate Limiting"
                    settingKey="security_api_rate_limiting"
                    type="boolean"
                    description="Limit API requests to prevent abuse"
                  />
                  <SettingField
                    label="API Rate Limit (requests/hour)"
                    settingKey="security_api_rate_limit"
                    type="number"
                    placeholder="1000"
                    description="Maximum API requests per hour per user"
                  />
                  <SettingField
                    label="Enable Audit Logging"
                    settingKey="security_audit_logging"
                    type="boolean"
                    description="Log all user actions for security auditing"
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}