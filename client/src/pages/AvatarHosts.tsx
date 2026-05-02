import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  PlusCircle, 
  UserCircle, 
  ChevronRight, 
  Edit, 
  Play, 
  Trash2,
  Filter,
  SearchIcon
} from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
import MainLayout from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import AvatarCreator from "@/components/avatars/AvatarCreator";
import { useCurrentUser } from "@/hooks/useAuth";
import { useEffect } from "react";

export default function AvatarHosts() {
  const [location, navigate] = useLocation();
  const search = useSearch();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");
  const [selectedAvatar, setSelectedAvatar] = useState<any>(null);
  const [isNewAvatarDialogOpen, setIsNewAvatarDialogOpen] = useState(false);
  const [isEditAvatarDialogOpen, setIsEditAvatarDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const { user: currentUser } = useCurrentUser();
  const userId = currentUser?.id;
  
  // Fetch avatars
  const { data: avatars, isLoading } = useQuery({
    queryKey: [`/api/avatars/user/${userId}`],
    enabled: !!userId
  });

  // Delete avatar mutation
  const deleteAvatarMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/avatars/${id}`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/avatars/user/${userId}`] });
      toast({
        title: "Avatar Deleted",
        description: "The avatar has been deleted successfully.",
      });
      setIsDeleteDialogOpen(false);
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete avatar. Please try again.",
      });
    },
  });

  // Avatar status update mutation
  const updateAvatarStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiRequest("PATCH", `/api/avatars/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/avatars/user/${userId}`] });
      toast({
        title: "Status Updated",
        description: "Avatar status has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update avatar status. Please try again.",
      });
    },
  });

  // Open the appropriate dialog based on router search params.
  // Supports ?new=1 (open create) and ?edit=<id> (open edit for that avatar).
  useEffect(() => {
    if (!search) return;
    const params = new URLSearchParams(search);
    if (params.get("new") === "1") {
      setIsNewAvatarDialogOpen(true);
      navigate("/avatar-hosts", { replace: true });
      return;
    }
    const editId = params.get("edit");
    if (editId && Array.isArray(avatars)) {
      const target = (avatars as any[]).find((a) => String(a.id) === editId);
      if (target) {
        setSelectedAvatar(target);
        setIsEditAvatarDialogOpen(true);
        navigate("/avatar-hosts", { replace: true });
      }
    }
  }, [search, avatars, navigate]);

  // Filter avatars based on search and filter
  const filteredAvatars = avatars
    ? avatars.filter((avatar: any) => {
        const matchesSearch = avatar.name
          .toLowerCase()
          .includes(searchQuery.toLowerCase());
        const matchesStatus =
          statusFilter === "all" || avatar.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
    : [];

  // Sort avatars
  const sortedAvatars = [...filteredAvatars].sort((a, b) => {
    if (sortOrder === "newest") {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    } else if (sortOrder === "oldest") {
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    } else if (sortOrder === "name-asc") {
      return a.name.localeCompare(b.name);
    } else if (sortOrder === "name-desc") {
      return b.name.localeCompare(a.name);
    }
    return 0;
  });

  // Handle avatar deletion
  const handleDeleteAvatar = () => {
    if (selectedAvatar) {
      deleteAvatarMutation.mutate(selectedAvatar.id);
    }
  };

  // Handle avatar status change
  const handleStatusChange = (id: number, status: string) => {
    updateAvatarStatusMutation.mutate({ id, status });
  };

  // Get status indicator color
  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-500";
      case "training":
        return "bg-yellow-500";
      default:
        return "bg-gray-500";
    }
  };

  // Format status text
  const formatStatus = (status: string) => {
    switch (status) {
      case "active":
        return "Active";
      case "training":
        return "In Training";
      default:
        return "Inactive";
    }
  };

  const layoutUser = currentUser
    ? {
        displayName: currentUser.displayName || currentUser.username,
        membership: currentUser.membership,
        avatarUrl: currentUser.avatarUrl || undefined,
      }
    : undefined;

  return (
    <MainLayout user={layoutUser}>
      {/* Page Header */}
      <header className="bg-surface border-b border-gray-800 p-4 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Avatar Hosts</h1>
            <p className="text-[#D1D1D1] mt-1">Create and manage your AI avatars</p>
          </div>
          <div className="mt-4 md:mt-0">
            <Button 
              className="hero-gradient rounded-full"
              onClick={() => setIsNewAvatarDialogOpen(true)}
            >
              <PlusCircle className="h-4 w-4 mr-2" />
              Create New Avatar
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-6">
        {/* Filters and Search */}
        <div className="flex flex-col md:flex-row md:items-center gap-4 mb-6">
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search avatars..."
              className="pl-9 bg-background/50"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="flex gap-3">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select
                value={statusFilter}
                onValueChange={setStatusFilter}
              >
                <SelectTrigger className="w-[130px] bg-background/50">
                  <SelectValue placeholder="Filter status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="training">In Training</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <Select
              value={sortOrder}
              onValueChange={setSortOrder}
            >
              <SelectTrigger className="w-[130px] bg-background/50">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest First</SelectItem>
                <SelectItem value="oldest">Oldest First</SelectItem>
                <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                <SelectItem value="name-desc">Name (Z-A)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        
        {/* Avatar Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array(4).fill(0).map((_, i) => (
              <Card key={i} className="bg-surface border-gray-800">
                <CardContent className="p-6">
                  <div className="animate-pulse flex flex-col items-center">
                    <div className="w-24 h-24 rounded-full bg-muted mb-4"></div>
                    <div className="h-4 bg-muted rounded w-2/3 mb-2"></div>
                    <div className="h-3 bg-muted rounded w-1/2 mb-4"></div>
                    <div className="h-8 bg-muted rounded w-full"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : sortedAvatars.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {sortedAvatars.map((avatar) => (
              <Card 
                key={avatar.id} 
                className="bg-surface border-gray-800 card-hover transition-all"
              >
                <CardContent className="p-6">
                  <div className="flex flex-col items-center">
                    {avatar.imageUrl ? (
                      <img
                        src={avatar.imageUrl}
                        alt={avatar.name}
                        className="w-24 h-24 rounded-full object-cover mb-4"
                      />
                    ) : (
                      <div className="w-24 h-24 rounded-full bg-gradient-to-br from-hero to-heroEnd flex items-center justify-center mb-4">
                        <span className="text-white text-2xl font-bold">
                          {avatar.name.charAt(0)}
                        </span>
                      </div>
                    )}
                    
                    <h3 className="text-lg font-medium text-center">{avatar.name}</h3>
                    <p className="text-sm text-muted-foreground mb-1">
                      {avatar.personality || avatar.type || "AI Avatar"}
                    </p>
                    
                    <div className="flex items-center mt-1 mb-4">
                      <span className={`inline-block w-2 h-2 rounded-full ${getStatusColor(avatar.status)} mr-1`}></span>
                      <span className="text-xs text-muted-foreground">
                        {formatStatus(avatar.status)}
                      </span>
                    </div>
                    
                    <div className="flex space-x-2 w-full">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1"
                        onClick={() => {
                          setSelectedAvatar(avatar);
                          setIsEditAvatarDialogOpen(true);
                        }}
                      >
                        <Edit className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                      
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" className="flex-1">
                            <ChevronRight className="h-3 w-3 mr-1" />
                            Actions
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem 
                            onClick={() => handleStatusChange(
                              avatar.id, 
                              avatar.status === "active" ? "inactive" : "active"
                            )}
                          >
                            <Play className="h-4 w-4 mr-2" />
                            {avatar.status === "active" ? "Deactivate" : "Activate"}
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => {
                              setSelectedAvatar(avatar);
                              setIsDeleteDialogOpen(true);
                            }}
                            className="text-red-500 focus:text-red-500"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            
            {/* Create New Avatar Card */}
            <Card 
              className="bg-surface border-dashed border-gray-700 hover:border-gray-500 transition-colors cursor-pointer"
              onClick={() => setIsNewAvatarDialogOpen(true)}
            >
              <CardContent className="p-6 h-full flex flex-col items-center justify-center">
                <UserCircle className="h-16 w-16 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">Create New Avatar</h3>
                <p className="text-sm text-muted-foreground text-center mb-4">
                  Design a new AI host for your streams
                </p>
                <Button variant="outline" className="hero-gradient text-white">
                  <PlusCircle className="h-4 w-4 mr-2" />
                  Create Avatar
                </Button>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="bg-surface rounded-xl border-2 border-dashed border-gray-700 p-10 text-center">
            <UserCircle className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-medium mb-2">No Avatars Yet</h2>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Create your first AI avatar host to use in your streams and shows.
            </p>
            <Button 
              className="hero-gradient"
              onClick={() => setIsNewAvatarDialogOpen(true)}
            >
              <PlusCircle className="h-4 w-4 mr-2" />
              Create Your First Avatar
            </Button>
          </div>
        )}
      </main>
      
      {/* Create Avatar Dialog */}
      <Dialog 
        open={isNewAvatarDialogOpen} 
        onOpenChange={setIsNewAvatarDialogOpen}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Avatar</DialogTitle>
            <DialogDescription>
              Design a new AI host for your streams and shows
            </DialogDescription>
          </DialogHeader>
          
          {userId !== undefined && (
            <AvatarCreator 
              userId={userId} 
              onSuccess={() => setIsNewAvatarDialogOpen(false)} 
            />
          )}
        </DialogContent>
      </Dialog>
      
      {/* Edit Avatar Dialog */}
      <Dialog 
        open={isEditAvatarDialogOpen} 
        onOpenChange={setIsEditAvatarDialogOpen}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Avatar</DialogTitle>
            <DialogDescription>
              Modify your AI avatar's appearance and behavior
            </DialogDescription>
          </DialogHeader>
          
          {selectedAvatar && userId !== undefined && (
            <AvatarCreator 
              userId={userId} 
              editingAvatar={selectedAvatar} 
              onSuccess={() => setIsEditAvatarDialogOpen(false)} 
            />
          )}
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <Dialog 
        open={isDeleteDialogOpen} 
        onOpenChange={setIsDeleteDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Avatar</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this avatar? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex items-center p-4 bg-background/50 rounded-lg">
            {selectedAvatar?.imageUrl ? (
              <img
                src={selectedAvatar.imageUrl}
                alt={selectedAvatar.name}
                className="w-12 h-12 rounded-full object-cover mr-3"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-hero to-heroEnd flex items-center justify-center mr-3">
                <span className="text-white font-bold">
                  {selectedAvatar?.name?.charAt(0)}
                </span>
              </div>
            )}
            <div>
              <p className="font-medium">{selectedAvatar?.name}</p>
              <p className="text-sm text-muted-foreground">
                {formatStatus(selectedAvatar?.status)}
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={handleDeleteAvatar}
              disabled={deleteAvatarMutation.isPending}
            >
              {deleteAvatarMutation.isPending ? "Deleting..." : "Delete Avatar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
