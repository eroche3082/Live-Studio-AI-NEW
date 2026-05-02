import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'wouter';
import { PlusCircle, Edit, Play } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface AvatarShowcaseProps {
  userId?: number;
  limit?: number;
}

export default function AvatarShowcase({ userId, limit = 4 }: AvatarShowcaseProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: avatars, isLoading } = useQuery({
    queryKey: userId ? [`/api/avatars/user/${userId}`] : ['no-avatars'],
    enabled: !!userId
  });
  
  // Mutation to update avatar status
  const updateAvatarMutation = useMutation({
    mutationFn: ({ id, status }: { id: number, status: string }) => 
      apiRequest('PATCH', `/api/avatars/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/avatars/user/${userId}`] });
      toast({
        title: "Avatar Updated",
        description: "Avatar status has been updated successfully"
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: "Failed to update avatar status. Please try again."
      });
    }
  });
  
  const handleStatusChange = (id: number, status: string) => {
    updateAvatarMutation.mutate({ id, status });
  };
  
  const getStatusIndicator = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <div className="flex items-center mt-1">
            <span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-1"></span>
            <span className="text-[#D1D1D1] text-xs">Active</span>
          </div>
        );
      case 'training':
        return (
          <div className="flex items-center mt-1">
            <span className="inline-block w-2 h-2 rounded-full bg-yellow-500 mr-1"></span>
            <span className="text-[#D1D1D1] text-xs">In Training</span>
          </div>
        );
      default:
        return (
          <div className="flex items-center mt-1">
            <span className="inline-block w-2 h-2 rounded-full bg-gray-500 mr-1"></span>
            <span className="text-[#D1D1D1] text-xs">Inactive</span>
          </div>
        );
    }
  };

  return (
    <div className="bg-surface rounded-xl shadow-card overflow-hidden">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <h3 className="text-white font-semibold">Avatar Hosts</h3>
        <Link href="/avatar-hosts">
          <Button variant="ghost" size="sm" className="text-[#D1D1D1] hover:text-white">
            Manage Avatars
          </Button>
        </Link>
      </div>
      
      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {isLoading ? (
          // Loading skeletons
          Array(limit - 1).fill(0).map((_, i) => (
            <Skeleton key={i} className="h-24 bg-gray-800 bg-opacity-30 rounded-lg" />
          ))
        ) : avatars && avatars.length > 0 ? (
          <>
            {/* Show available avatars */}
            {avatars.slice(0, limit - 1).map((avatar) => (
              <div key={avatar.id} className="bg-gray-800 bg-opacity-30 rounded-lg p-3 card-hover">
                <div className="flex items-center">
                  {avatar.imageUrl ? (
                    <img
                      src={avatar.imageUrl}
                      alt={avatar.name}
                      className="w-14 h-14 rounded-full object-cover mr-3"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-gradient-to-r from-hero to-heroEnd flex items-center justify-center mr-3">
                      <span className="text-white font-bold">{avatar.name?.[0]}</span>
                    </div>
                  )}
                  <div>
                    <h4 className="text-white text-sm font-medium">{avatar.name}</h4>
                    <p className="text-[#D1D1D1] text-xs">{avatar.personality || 'AI Avatar'}</p>
                    {getStatusIndicator(avatar.status)}
                  </div>
                </div>
                <div className="mt-3 flex">
                  <Link href={`/avatar-hosts?edit=${avatar.id}`}>
                    <Button variant="outline" size="sm" className="text-xs">
                      <Edit className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                  </Link>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-xs ml-2"
                    onClick={() => handleStatusChange(avatar.id, avatar.status === 'active' ? 'inactive' : 'active')}
                  >
                    <Play className="h-3 w-3 mr-1" />
                    {avatar.status === 'active' ? 'Deactivate' : 'Use'}
                  </Button>
                </div>
              </div>
            ))}
            
            {/* Create new avatar card */}
            {avatars.length < limit && (
              <Link href="/avatar-hosts?new=1">
                <div className="bg-gray-800 bg-opacity-30 rounded-lg border-2 border-dashed border-gray-700 p-4 flex items-center justify-center h-full cursor-pointer hover:border-gray-500 transition-colors">
                  <div className="text-center">
                    <PlusCircle className="h-8 w-8 mb-2 mx-auto text-muted-foreground" />
                    <span className="text-[#D1D1D1] text-sm">Create New Avatar</span>
                  </div>
                </div>
              </Link>
            )}
          </>
        ) : (
          // Empty state with create button and placeholder cards
          <>
            <div className="bg-gray-800 bg-opacity-30 rounded-lg border-2 border-dashed border-gray-700 p-6 flex items-center justify-center sm:col-span-2">
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-gradient-to-r from-hero to-heroEnd flex items-center justify-center mx-auto mb-4">
                  <UserCircle className="h-8 w-8 text-white" />
                </div>
                <h4 className="text-white font-medium mb-2">No avatars yet</h4>
                <p className="text-[#D1D1D1] text-sm mb-4">Create your first AI avatar host</p>
                <Link href="/avatar-hosts?new=1">
                  <Button className="hero-gradient text-white">
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Create Avatar
                  </Button>
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Add missing import
import { UserCircle } from 'lucide-react';
