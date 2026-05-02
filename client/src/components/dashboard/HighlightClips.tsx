import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Play, Share, Bookmark, ExternalLink } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface HighlightClipsProps {
  userId?: number;
  limit?: number;
}

export default function HighlightClips({ userId, limit = 3 }: HighlightClipsProps) {
  const { toast } = useToast();
  const [playingId, setPlayingId] = useState<number | null>(null);
  
  const { data: clips, isLoading } = useQuery({
    queryKey: userId ? [`/api/clips/user/${userId}`] : ['no-clips'],
    enabled: !!userId
  });

  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };
  
  const formatViews = (views: number): string => {
    if (views >= 1000000) {
      return `${(views / 1000000).toFixed(1)}M`;
    } else if (views >= 1000) {
      return `${(views / 1000).toFixed(1)}K`;
    }
    return views.toString();
  };
  
  const handleShare = async (clipId: number, clipTitle: string) => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: clipTitle,
          url: `${window.location.origin}/clips/${clipId}`
        });
      } else {
        await navigator.clipboard.writeText(`${window.location.origin}/clips/${clipId}`);
        toast({
          title: "Link copied",
          description: "Clip URL copied to clipboard"
        });
      }
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };
  
  const handleSave = async (clipId: number) => {
    // This would save the clip to user's favorites
    toast({
      title: "Clip saved",
      description: "Added to your saved clips"
    });
  };

  return (
    <div className="bg-surface rounded-xl shadow-card overflow-hidden">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <h3 className="text-white font-semibold">Highlight Clips</h3>
        <Button variant="ghost" size="sm" className="text-[#D1D1D1] hover:text-white">
          <ExternalLink className="h-4 w-4 mr-1" />
          View All
        </Button>
      </div>
      
      <div className="p-4">
        <div className="space-y-4">
          {isLoading ? (
            // Loading skeletons
            Array(limit).fill(0).map((_, i) => (
              <div key={i} className="flex">
                <Skeleton className="flex-shrink-0 w-24 h-16 rounded-lg mr-3" />
                <div className="flex-1">
                  <Skeleton className="h-5 w-full max-w-[12rem] mb-2" />
                  <Skeleton className="h-4 w-24 mb-2" />
                  <div className="flex space-x-2">
                    <Skeleton className="h-6 w-16" />
                    <Skeleton className="h-6 w-16" />
                  </div>
                </div>
              </div>
            ))
          ) : clips && clips.length > 0 ? (
            // List of clips
            clips.slice(0, limit).map((clip) => (
              <div key={clip.id} className="flex">
                <div className="flex-shrink-0 mr-3">
                  <div className="relative w-24 h-16 rounded-lg overflow-hidden">
                    {clip.thumbnailUrl ? (
                      <img 
                        src={clip.thumbnailUrl} 
                        alt={clip.title} 
                        className="w-full h-full object-cover" 
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                        <span className="text-gray-400 text-xs">No thumbnail</span>
                      </div>
                    )}
                    <div 
                      className="absolute inset-0 flex items-center justify-center cursor-pointer"
                      onClick={() => setPlayingId(playingId === clip.id ? null : clip.id)}
                    >
                      <div className="w-8 h-8 rounded-full bg-black bg-opacity-50 flex items-center justify-center">
                        <Play className="h-4 w-4 text-white" />
                      </div>
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="text-white text-sm font-medium">{clip.title}</h4>
                  <p className="text-[#D1D1D1] text-xs mt-1">
                    {formatDuration(clip.duration)} • {formatViews(clip.viewCount)} views
                  </p>
                  <div className="flex items-center mt-2">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-[#D1D1D1] text-xs hover:text-white mr-3 p-0 h-auto"
                      onClick={() => handleShare(clip.id, clip.title)}
                    >
                      <Share className="h-3 w-3 inline mr-1" />
                      Share
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-[#D1D1D1] text-xs hover:text-white p-0 h-auto"
                      onClick={() => handleSave(clip.id)}
                    >
                      <Bookmark className="h-3 w-3 inline mr-1" />
                      Save
                    </Button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            // Empty state
            <div className="text-center py-8">
              <Play className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
              <h4 className="text-white font-medium mb-1">No highlight clips yet</h4>
              <p className="text-muted-foreground text-sm mb-4">Create clips from your streams to highlight the best moments</p>
              <Button variant="outline" className="hero-gradient text-white border-0">
                Create Your First Clip
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
