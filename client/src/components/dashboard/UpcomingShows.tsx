import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Clock, CalendarDays, Plus, Trash2 } from 'lucide-react';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';

interface AvatarProps {
  src?: string;
  alt?: string;
}

function Avatar({ src, alt }: AvatarProps) {
  return (
    <div className="w-8 h-8 rounded-full border-2 border-surface overflow-hidden">
      {src ? (
        <img src={src} alt={alt || "Avatar"} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full bg-hero flex items-center justify-center">
          <span className="text-white text-xs">{alt?.[0] || '?'}</span>
        </div>
      )}
    </div>
  );
}

interface UpcomingShowsProps {
  userId?: number;
}

export default function UpcomingShows({ userId }: UpcomingShowsProps) {
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const { toast } = useToast();

  const { data: shows, isLoading } = useQuery({
    queryKey: userId ? [`/api/shows/user/${userId}`] : ['no-shows'],
    enabled: !!userId
  });

  const deleteShowMutation = useMutation({
    mutationFn: (id: number) => apiRequest('DELETE', `/api/shows/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/shows/user/${userId}`] });
      toast({ title: 'Show deleted', description: 'The show has been removed.' });
      setDeleteId(null);
    },
    onError: () => {
      toast({ variant: 'destructive', title: 'Delete failed', description: 'Could not delete the show.' });
    },
  });
  
  const formatDate = (dateString?: string | Date): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.getDate().toString();
  };
  
  const formatTime = (dateString?: string | Date): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const startHours = date.getHours();
    const startMinutes = date.getMinutes();
    
    // If we have end time, calculate duration
    if (shows && shows.length > 0) {
      const show = shows.find(s => new Date(s.scheduledStart).getTime() === date.getTime());
      if (show?.scheduledEnd) {
        const endDate = new Date(show.scheduledEnd);
        const endHours = endDate.getHours();
        const endMinutes = endDate.getMinutes();
        
        return `${startHours}:${startMinutes.toString().padStart(2, '0')} - ${endHours}:${endMinutes.toString().padStart(2, '0')}`;
      }
    }
    
    return `${startHours}:${startMinutes.toString().padStart(2, '0')}`;
  };
  
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ready':
        return <div className="bg-green-500 bg-opacity-20 text-green-500 px-2 py-1 rounded text-xs">Ready</div>;
      case 'draft':
        return <div className="bg-yellow-500 bg-opacity-20 text-yellow-500 px-2 py-1 rounded text-xs">Draft</div>;
      case 'planning':
        return <div className="bg-gray-500 bg-opacity-20 text-gray-400 px-2 py-1 rounded text-xs">Planning</div>;
      default:
        return <div className="bg-gray-500 bg-opacity-20 text-gray-400 px-2 py-1 rounded text-xs">{status}</div>;
    }
  };

  return (
    <div className="bg-surface rounded-xl shadow-card">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <h3 className="text-white font-semibold">Upcoming Shows</h3>
        <div className="flex space-x-2">
          <Link href="/create-show">
            <Button variant="ghost" size="sm" className="text-[#D1D1D1] hover:text-white">
              <Plus className="h-4 w-4 mr-1" />
              Add Show
            </Button>
          </Link>
        </div>
      </div>
      
      <div className="p-4">
        <div className="space-y-4">
          {isLoading ? (
            // Loading skeletons
            Array(3).fill(0).map((_, i) => (
              <div key={i} className="flex items-center py-3 border-b border-gray-800">
                <Skeleton className="w-12 h-12 rounded-lg mr-4" />
                <div className="flex-1">
                  <Skeleton className="h-5 w-48 mb-2" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="ml-4 w-24 h-8 rounded-md" />
              </div>
            ))
          ) : shows && shows.length > 0 ? (
            // Show list of upcoming shows
            shows.map((show, index) => (
              <div key={show.id} className={`flex flex-col md:flex-row items-start md:items-center py-3 ${index < shows.length - 1 ? 'border-b border-gray-800' : ''}`}>
                <div className="flex-shrink-0 w-12 h-12 rounded-lg hero-gradient flex items-center justify-center mb-2 md:mb-0 md:mr-4">
                  <span className="text-white font-bold">{formatDate(show.scheduledStart)}</span>
                </div>
                <div className="flex-grow mr-0 md:mr-4">
                  <h4 className="text-white font-medium">{show.title}</h4>
                  <div className="text-[#D1D1D1] text-sm flex items-center mt-1">
                    <Clock className="h-4 w-4 mr-1" />
                    {formatTime(show.scheduledStart)}
                  </div>
                </div>
                <div className="flex items-center space-x-2 mt-2 md:mt-0">
                  {/* Show avatars used in the stream */}
                  <div className="flex -space-x-2">
                    {show.avatarIds && Array.isArray(show.avatarIds) && show.avatarIds.map((_, i) => (
                      <Avatar key={i} alt={`Host ${i+1}`} />
                    ))}
                  </div>
                  {getStatusBadge(show.status)}
                  <div className="flex space-x-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-red-400 hover:text-red-500"
                      onClick={() => setDeleteId(show.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            // Empty state
            <div className="py-8 text-center">
              <CalendarDays className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
              <h4 className="text-lg font-medium text-muted-foreground">No upcoming shows</h4>
              <p className="text-sm text-muted-foreground mb-4">Schedule your first show to get started</p>
              <Link href="/create-show">
                <Button variant="outline" className="hero-gradient text-white border-0">
                  <Plus className="h-4 w-4 mr-1" />
                  Create a Show
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
      
      {/* Confirmation dialog for deleting shows */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Show</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this show? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteShowMutation.isPending}
              onClick={() => {
                if (deleteId !== null) deleteShowMutation.mutate(deleteId);
              }}
            >
              {deleteShowMutation.isPending ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
