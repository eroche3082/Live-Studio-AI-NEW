import { useState, useRef, useEffect } from 'react';
import { Clock, Eye, MessageSquare, ThumbsUp, Download, Share, X } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useWebRTC } from '@/hooks/useWebRTC';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

interface StreamPreviewProps {
  streamId?: number;
  title?: string;
  isLive?: boolean;
  viewCount?: number;
  commentCount?: number;
  onEndStream?: () => void;
}

export default function StreamPreview({ 
  streamId, 
  title = "Untitled Stream", 
  isLive = false, 
  viewCount = 0, 
  commentCount = 0,
  onEndStream 
}: StreamPreviewProps) {
  const [duration, setDuration] = useState('00:00:00');
  const [startTime, setStartTime] = useState<Date | null>(null);
  const { toast } = useToast();
  
  const { remoteVideoRef } = useWebRTC({
    streamUrl: streamId ? `/stream/${streamId}` : undefined,
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Stream Error",
        description: error.message
      });
    }
  });

  // Timer for stream duration
  useEffect(() => {
    let intervalId: number;
    
    if (isLive) {
      if (!startTime) {
        setStartTime(new Date());
      }
      
      intervalId = window.setInterval(() => {
        if (startTime) {
          const diff = new Date().getTime() - startTime.getTime();
          const hours = Math.floor(diff / 3600000).toString().padStart(2, '0');
          const minutes = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
          const seconds = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
          setDuration(`${hours}:${minutes}:${seconds}`);
        }
      }, 1000);
    }
    
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isLive, startTime]);

  const handleEndStream = async () => {
    if (!streamId) return;
    
    try {
      await apiRequest('PATCH', `/api/streams/${streamId}/status`, { status: 'ended' });
      toast({
        title: "Stream Ended",
        description: "Your stream has been successfully ended."
      });
      if (onEndStream) onEndStream();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to end stream. Please try again."
      });
    }
  };

  return (
    <div className="bg-surface rounded-xl shadow-card overflow-hidden">
      <div className="relative aspect-video bg-gray-900">
        {/* Video Stream */}
        <video 
          ref={remoteVideoRef}
          className="w-full h-full object-cover"
          autoPlay
          playsInline
          muted
        />
        
        {/* Fallback image if no stream */}
        {!isLive && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
            <div className="text-center">
              <div className="hero-gradient w-16 h-16 rounded-full mx-auto flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="5 3 19 12 5 21 5 3"></polygon>
                </svg>
              </div>
              <p className="mt-4 text-gray-300">Stream offline</p>
              <Button variant="ghost" className="mt-2 bg-hero bg-opacity-20 hover:bg-opacity-30">
                Start Streaming
              </Button>
            </div>
          </div>
        )}
        
        {/* Status indicators */}
        <div className="absolute top-4 left-4 flex items-center space-x-2">
          {isLive && (
            <div className="flex items-center bg-red-600 text-white px-2 py-1 rounded-md text-xs font-medium live-indicator">
              <span className="w-2 h-2 bg-white rounded-full mr-1"></span>
              LIVE
            </div>
          )}
          <div className="bg-black bg-opacity-60 text-white px-2 py-1 rounded-md text-xs flex items-center">
            <Clock className="h-3 w-3 mr-1" />
            {duration}
          </div>
        </div>
        
        {/* Stream title and stats */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-4">
          <h2 className="text-white text-lg font-bold">{title}</h2>
          <div className="flex items-center mt-1">
            <span className="text-[#D1D1D1] text-sm mr-3">
              <Eye className="h-4 w-4 inline mr-1" />
              {viewCount.toLocaleString()} viewers
            </span>
            <span className="text-[#D1D1D1] text-sm">
              <MessageSquare className="h-4 w-4 inline mr-1" />
              {commentCount.toLocaleString()} comments
            </span>
          </div>
        </div>
      </div>
      
      {/* Action buttons */}
      <div className="p-4">
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" size="sm" className="hover:border-gray-600">
            <ThumbsUp className="h-4 w-4 mr-1" />
            Boost Stream
          </Button>
          <Button variant="outline" size="sm" className="hover:border-gray-600">
            <Download className="h-4 w-4 mr-1" />
            Download
          </Button>
          <Button variant="outline" size="sm" className="hover:border-gray-600">
            <Share className="h-4 w-4 mr-1" />
            Share
          </Button>
          {isLive && (
            <Button 
              variant="destructive" 
              size="sm" 
              className="ml-auto"
              onClick={handleEndStream}
            >
              <X className="h-4 w-4 mr-1" />
              End Stream
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
