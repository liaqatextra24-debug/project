import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import Sidebar from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, BookOpen, Upload, Edit, Trash2, FileText, Building } from "lucide-react";

export default function KnowledgeBase() {
  const { toast } = useToast();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [editingDocument, setEditingDocument] = useState<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const { data: documents, isLoading } = useQuery({
    queryKey: ["/api/knowledge-documents"],
    retry: false,
  });

  const { data: businesses } = useQuery({
    queryKey: ["/api/businesses"],
    retry: false,
  });

  const createDocumentMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/knowledge-documents", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-documents"] });
      setIsCreateDialogOpen(false);
      toast({
        title: "Success",
        description: "Knowledge document created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create knowledge document",
        variant: "destructive",
      });
    },
  });

  const uploadDocumentMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch("/api/knowledge-documents/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!response.ok) throw new Error("Upload failed");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-documents"] });
      setIsUploadDialogOpen(false);
      toast({
        title: "Success",
        description: "File uploaded successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to upload file",
        variant: "destructive",
      });
    },
  });

  const editDocumentMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      await apiRequest("PUT", `/api/knowledge-documents/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-documents"] });
      setIsEditDialogOpen(false);
      setEditingDocument(null);
      toast({
        title: "Success",
        description: "Knowledge document updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update knowledge document",
        variant: "destructive",
      });
    },
  });

  const deleteDocumentMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/knowledge-documents/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/knowledge-documents"] });
      toast({
        title: "Success",
        description: "Knowledge document deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete knowledge document",
        variant: "destructive",
      });
    },
  });

  const handleCreateDocument = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const data = {
      title: formData.get("title"),
      content: formData.get("content"),
      type: formData.get("type"),
      businessId: formData.get("businessId"),
    };
    createDocumentMutation.mutate(data);
  };

  const handleEditDocument = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const data = {
      title: formData.get("title"),
      content: formData.get("content"),
      type: formData.get("type"),
      businessId: formData.get("businessId"),
    };
    editDocumentMutation.mutate({ id: editingDocument.id, data });
  };

  const handleDeleteDocument = (id: string) => {
    if (confirm("Are you sure you want to delete this document?")) {
      deleteDocumentMutation.mutate(id);
    }
  };

  const handleEditClick = (document: any) => {
    setEditingDocument(document);
    setIsEditDialogOpen(true);
  };

  const handleFileUpload = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    uploadDocumentMutation.mutate(formData);
  };

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      
      <main className="flex-1 overflow-hidden">
        <header className="bg-card border-b border-border px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Knowledge Base</h2>
              <p className="text-muted-foreground">Manage your AI chatbot's knowledge and training data</p>
            </div>
            <div className="flex space-x-2">
              <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" data-testid="button-upload-file">
                    <Upload className="w-4 h-4 mr-2" />
                    Upload File
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Upload Knowledge File</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleFileUpload} className="space-y-4">
                    <div>
                      <Label htmlFor="file">Select File (TXT, CSV, JSON)</Label>
                      <Input
                        id="file"
                        name="file"
                        type="file"
                        accept=".txt,.csv,.json"
                        required
                        data-testid="input-file"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="uploadTitle">Document Title</Label>
                        <Input
                          id="uploadTitle"
                          name="title"
                          placeholder="FAQ Document"
                          data-testid="input-upload-title"
                        />
                      </div>
                      <div>
                        <Label htmlFor="uploadType">Document Type</Label>
                        <Select name="type" defaultValue="faq">
                          <SelectTrigger data-testid="select-upload-type">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="faq">FAQ</SelectItem>
                            <SelectItem value="guide">Guide</SelectItem>
                            <SelectItem value="policy">Policy</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="uploadBusinessId">Business</Label>
                      <Select name="businessId" required>
                        <SelectTrigger data-testid="select-upload-business">
                          <SelectValue placeholder="Select business" />
                        </SelectTrigger>
                        <SelectContent>
                          {businesses?.map((business: any) => (
                            <SelectItem key={business.id} value={business.id}>
                              {business.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex justify-end space-x-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsUploadDialogOpen(false)}
                        data-testid="button-cancel-upload"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={uploadDocumentMutation.isPending}
                        data-testid="button-upload"
                      >
                        {uploadDocumentMutation.isPending ? "Uploading..." : "Upload"}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>

              <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button data-testid="button-create-document">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Document
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Create Knowledge Document</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleCreateDocument} className="space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="title">Document Title</Label>
                        <Input
                          id="title"
                          name="title"
                          placeholder="How to reset password"
                          required
                          data-testid="input-document-title"
                        />
                      </div>
                      <div>
                        <Label htmlFor="type">Document Type</Label>
                        <Select name="type" defaultValue="faq">
                          <SelectTrigger data-testid="select-document-type">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="faq">FAQ</SelectItem>
                            <SelectItem value="guide">Guide</SelectItem>
                            <SelectItem value="policy">Policy</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="businessId">Business</Label>
                        <Select name="businessId" required>
                          <SelectTrigger data-testid="select-business">
                            <SelectValue placeholder="Select business" />
                          </SelectTrigger>
                          <SelectContent>
                            {businesses?.map((business: any) => (
                              <SelectItem key={business.id} value={business.id}>
                                {business.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="content">Content</Label>
                      <Textarea
                        id="content"
                        name="content"
                        placeholder="Enter the document content here..."
                        className="min-h-[200px]"
                        required
                        data-testid="textarea-document-content"
                      />
                    </div>
                    <div className="flex justify-end space-x-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsCreateDialogOpen(false)}
                        data-testid="button-cancel-create"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={createDocumentMutation.isPending}
                        data-testid="button-create"
                      >
                        {createDocumentMutation.isPending ? "Creating..." : "Create Document"}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>

              {/* Edit Document Dialog */}
              <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Edit Knowledge Document</DialogTitle>
                  </DialogHeader>
                  {editingDocument && (
                    <form onSubmit={handleEditDocument} className="space-y-4">
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <Label htmlFor="editTitle">Document Title</Label>
                          <Input
                            id="editTitle"
                            name="title"
                            defaultValue={editingDocument.title}
                            required
                            data-testid="input-edit-title"
                          />
                        </div>
                        <div>
                          <Label htmlFor="editType">Document Type</Label>
                          <Select name="type" defaultValue={editingDocument.type}>
                            <SelectTrigger data-testid="select-edit-type">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="faq">FAQ</SelectItem>
                              <SelectItem value="guide">Guide</SelectItem>
                              <SelectItem value="policy">Policy</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="editBusinessId">Business</Label>
                          <Select name="businessId" defaultValue={editingDocument.businessId}>
                            <SelectTrigger data-testid="select-edit-business">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {businesses?.map((business: any) => (
                                <SelectItem key={business.id} value={business.id}>
                                  {business.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="editContent">Content</Label>
                        <Textarea
                          id="editContent"
                          name="content"
                          defaultValue={editingDocument.content}
                          className="min-h-[200px]"
                          required
                          data-testid="textarea-edit-content"
                        />
                      </div>
                      <div className="flex justify-end space-x-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsEditDialogOpen(false)}
                          data-testid="button-cancel-edit"
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={editDocumentMutation.isPending}
                          data-testid="button-save-edit"
                        >
                          {editDocumentMutation.isPending ? "Saving..." : "Save Changes"}
                        </Button>
                      </div>
                    </form>
                  )}
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </header>

        <div className="p-8">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {documents?.map((document: any) => (
                <Card key={document.id} data-testid={`card-document-${document.id}`}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-500/10 rounded-lg flex items-center justify-center">
                          <FileText className="w-4 h-4 text-blue-600" />
                        </div>
                        <div>
                          <CardTitle className="text-lg line-clamp-1">{document.title}</CardTitle>
                          <div className="flex space-x-2 mt-1">
                            <Badge variant="outline">
                              {document.type.toUpperCase()}
                            </Badge>
                            <Badge variant="secondary" className="flex items-center space-x-1">
                              <Building className="w-3 h-3" />
                              <span>{businesses?.find((b: any) => b.id === document.businessId)?.name || 'Unknown'}</span>
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm text-muted-foreground line-clamp-3">
                          {document.content}
                        </p>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Created {new Date(document.createdAt).toLocaleDateString()}
                      </div>
                      <div className="flex space-x-2 pt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditClick(document)}
                          data-testid={`button-edit-${document.id}`}
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDeleteDocument(document.id)}
                          disabled={deleteDocumentMutation.isPending}
                          data-testid={`button-delete-${document.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )) || (
                <div className="col-span-full text-center py-12">
                  <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">No knowledge documents yet</h3>
                  <p className="text-muted-foreground mb-4">Create or upload documents to train your AI chatbot</p>
                  <div className="flex justify-center space-x-2">
                    <Button onClick={() => setIsCreateDialogOpen(true)} data-testid="button-create-first-document">
                      <Plus className="w-4 h-4 mr-2" />
                      Create Document
                    </Button>
                    <Button variant="outline" onClick={() => setIsUploadDialogOpen(true)} data-testid="button-upload-first-file">
                      <Upload className="w-4 h-4 mr-2" />
                      Upload File
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
