import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import Sidebar from "@/components/sidebar";
import { Building2, Edit, Trash2, Plus, Key, CreditCard, Menu } from "lucide-react";
import { insertBusinessSchema } from "@shared/schema";
import { z } from "zod";

const businessFormSchema = insertBusinessSchema.omit({ ownerId: true }).extend({
  openaiApiKey: z.string().optional(),
  industry: z.string().default("general")
});

type BusinessFormData = z.infer<typeof businessFormSchema>;

export default function Businesses() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingBusiness, setEditingBusiness] = useState<any>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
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
  }, [isAuthenticated, authLoading, toast]);

  const { data: businesses = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/businesses"],
    retry: false,
  });

  const createForm = useForm<BusinessFormData>({
    resolver: zodResolver(businessFormSchema),
    defaultValues: {
      name: "",
      description: "",
      currentPlan: "free",
      openaiApiKey: "",
      industry: "general"
    }
  });

  const editForm = useForm<BusinessFormData>({
    resolver: zodResolver(businessFormSchema),
    defaultValues: {
      name: "",
      description: "",
      currentPlan: "free",
      openaiApiKey: "",
      industry: "general"
    }
  });

  const createMutation = useMutation({
    mutationFn: async (data: BusinessFormData) => {
      await apiRequest("POST", "/api/business", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/businesses"] });
      setIsCreateDialogOpen(false);
      createForm.reset();
      toast({
        title: "Success",
        description: "Business created successfully",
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

  const updateMutation = useMutation({
    mutationFn: async (data: BusinessFormData) => {
      await apiRequest("PUT", `/api/business/${editingBusiness.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/businesses"] });
      setIsEditDialogOpen(false);
      setEditingBusiness(null);
      editForm.reset();
      toast({
        title: "Success",
        description: "Business updated successfully",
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

  const deleteMutation = useMutation({
    mutationFn: async (businessId: string) => {
      await apiRequest("DELETE", `/api/business/${businessId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/businesses"] });
      toast({
        title: "Success",
        description: "Business deleted successfully",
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

  const handleEdit = (business: any) => {
    setEditingBusiness(business);
    editForm.reset({
      name: business.name || "",
      description: business.description || "",
      currentPlan: business.currentPlan || "free",
      openaiApiKey: business.openaiApiKey || "",
      industry: business.industry || "general"
    });
    setIsEditDialogOpen(true);
  };

  const handleDelete = (businessId: string) => {
    if (confirm("Are you sure you want to delete this business? This action cannot be undone.")) {
      deleteMutation.mutate(businessId);
    }
  };

  const onCreateSubmit = (data: BusinessFormData) => {
    createMutation.mutate(data);
  };

  const onEditSubmit = (data: BusinessFormData) => {
    updateMutation.mutate(data);
  };

  const getPlanBadgeColor = (plan: string) => {
    switch (plan) {
      case "free": return "bg-gray-100 text-gray-800";
      case "basic": return "bg-blue-100 text-blue-800";
      case "premium": return "bg-purple-100 text-purple-800";
      case "enterprise": return "bg-green-100 text-green-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "approved": return "bg-green-100 text-green-800";
      case "pending": return "bg-yellow-100 text-yellow-800";
      case "rejected": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getIndustryBadgeColor = (industry: string) => {
    switch (industry) {
      case "general": return "bg-gray-100 text-gray-800";
      case "ecommerce": return "bg-emerald-100 text-emerald-800";
      case "smm_panel": return "bg-blue-100 text-blue-800";
      case "healthcare": return "bg-red-100 text-red-800";
      case "education": return "bg-purple-100 text-purple-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getIndustryDisplayName = (industry: string) => {
    switch (industry) {
      case "general": return "General";
      case "ecommerce": return "E-commerce";
      case "smm_panel": return "SMM Panel";
      case "healthcare": return "Healthcare";
      case "education": return "Education";
      default: return "General";
    }
  };

  if (authLoading || !isAuthenticated) {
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
                data-testid="button-toggle-sidebar"
              >
                <Menu className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground">My Businesses</h1>
                <p className="text-muted-foreground hidden sm:block">Manage your business profiles and API configurations</p>
              </div>
            </div>
          </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-8">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
            </div>
          ) : (
            <>
              <div className="flex justify-between items-center mb-6">
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-business">
              <Plus className="w-4 h-4 mr-2" />
              Create Business
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Business</DialogTitle>
              <DialogDescription>
                Set up a new business profile to start using the AI chatbot platform.
              </DialogDescription>
            </DialogHeader>
            <Form {...createForm}>
              <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4">
                <FormField
                  control={createForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Enter business name" data-testid="input-business-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea {...field} placeholder="Describe your business" data-testid="textarea-business-description" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createForm.control}
                  name="industry"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Industry Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-industry">
                            <SelectValue placeholder="Select your industry" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="general">General Business</SelectItem>
                          <SelectItem value="ecommerce">E-commerce</SelectItem>
                          <SelectItem value="smm_panel">SMM Panel</SelectItem>
                          <SelectItem value="healthcare">Healthcare</SelectItem>
                          <SelectItem value="education">Education</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createForm.control}
                  name="openaiApiKey"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>OpenAI API Key (Optional)</FormLabel>
                      <FormControl>
                        <Input {...field} type="password" placeholder="sk-..." data-testid="input-openai-key" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-create">
                    {createMutation.isPending ? "Creating..." : "Create Business"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {businesses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {businesses.map((business: any) => (
            <Card key={business.id} className="relative">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex items-center space-x-3">
                    <Building2 className="w-6 h-6 text-primary" />
                    <div>
                      <CardTitle className="text-lg">{business.name}</CardTitle>
                      <CardDescription className="text-sm">{business.description}</CardDescription>
                    </div>
                  </div>
                  <div className="flex space-x-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(business)}
                      data-testid={`button-edit-business-${business.id}`}
                    >
                      <Edit className="w-3 h-3" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(business.id)}
                      className="text-red-600 hover:text-red-700"
                      data-testid={`button-delete-business-${business.id}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <Label className="text-xs font-medium text-muted-foreground">Plan</Label>
                    <Badge className={getPlanBadgeColor(business.currentPlan)} data-testid={`badge-plan-${business.id}`}>
                      {business.currentPlan}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <Label className="text-xs font-medium text-muted-foreground">Status</Label>
                    <Badge className={getStatusBadgeColor(business.planStatus || 'pending')} data-testid={`badge-status-${business.id}`}>
                      {business.planStatus || 'pending'}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <Label className="text-xs font-medium text-muted-foreground">Industry</Label>
                    <Badge className={getIndustryBadgeColor(business.industry || 'general')} data-testid={`badge-industry-${business.id}`}>
                      {getIndustryDisplayName(business.industry || 'general')}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <Label className="text-xs font-medium text-muted-foreground">API Key</Label>
                    <div className="flex items-center space-x-1">
                      <Key className="w-3 h-3 text-muted-foreground" />
                      <span className="text-xs" data-testid={`text-api-key-${business.id}`}>
                        {business.openaiApiKey ? "Configured" : "Not configured"}
                      </span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-border">
                    <Label className="text-xs font-medium text-muted-foreground">Created</Label>
                    <p className="text-xs text-foreground mt-1" data-testid={`text-created-${business.id}`}>
                      {new Date(business.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <Building2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No Businesses Found</h3>
            <p className="text-muted-foreground mb-4">
              Create your first business profile to start using the AI chatbot platform.
            </p>
            <Button onClick={() => setIsCreateDialogOpen(true)} data-testid="button-create-business-empty">
              <Plus className="w-4 h-4 mr-2" />
              Create Business
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Business</DialogTitle>
            <DialogDescription>
              Update your business information and settings.
            </DialogDescription>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Business Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter business name" data-testid="input-edit-business-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="Describe your business" data-testid="textarea-edit-business-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="industry"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Industry Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-industry">
                          <SelectValue placeholder="Select your industry" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="general">General Business</SelectItem>
                        <SelectItem value="ecommerce">E-commerce</SelectItem>
                        <SelectItem value="smm_panel">SMM Panel</SelectItem>
                        <SelectItem value="healthcare">Healthcare</SelectItem>
                        <SelectItem value="education">Education</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="openaiApiKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>OpenAI API Key</FormLabel>
                    <FormControl>
                      <Input {...field} type="password" placeholder="sk-..." data-testid="input-edit-openai-key" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updateMutation.isPending} data-testid="button-submit-edit">
                  {updateMutation.isPending ? "Updating..." : "Update Business"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
              </>
            )}
        </div>
      </main>
    </div>
  );
}