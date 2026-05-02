import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PlusCircle } from 'lucide-react';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import MainLayout from '@/components/layout/MainLayout';
import StreamPreview from '@/components/dashboard/StreamPreview';
import StreamStats from '@/components/dashboard/StreamStats';
import UpcomingShows from '@/components/dashboard/UpcomingShows';
import HighlightClips from '@/components/dashboard/HighlightClips';
import AvatarShowcase from '@/components/dashboard/AvatarShowcase';
import MembershipSection from '@/components/dashboard/MembershipSection';
import { useToast } from '@/hooks/use-toast';
import { useSocket } from '@/hooks/useSocket';
import { useCurrentUser } from '@/hooks/useAuth';

export default function Home() {
  const { toast } = useToast();
  const { user: currentUser } = useCurrentUser();
  const userId = currentUser?.id;
  const [currentStream, setCurrentStream] = useState<number | undefined>();
  
  // Connect to WebSocket for real-time updates
  const { lastMessage } = useSocket({
    onMessage: (data) => {
      if (data.type === 'stream_started' && data.userId === userId) {
        toast({
          title: "Stream Started",
          description: `"${data.title}" is now live!`
        });
        setCurrentStream(data.streamId);
      }
      
      if (data.type === 'stream_status_changed' && data.status === 'ended') {
        if (currentStream === data.streamId) {
          setCurrentStream(undefined);
        }
      }
    }
  });
  
  // Fetch active stream if any
  const { data: activeStream } = useQuery<any>({
    queryKey: userId ? [`/api/streams/user/${userId}/active`] : ['no-active-stream'],
    enabled: !!userId,
    refetchInterval: 15_000,
  });

  // Set current stream if there's an active one
  useEffect(() => {
    if (activeStream && activeStream.id) {
      setCurrentStream(activeStream.id);
    }
  }, [activeStream]);
  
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
            <h1 className="text-2xl md:text-3xl font-bold">Broadcast Command Center</h1>
            <p className="text-[#D1D1D1] mt-1">Manage your streams and content</p>
          </div>
          <div className="mt-4 md:mt-0 flex space-x-3">
            <Link href="/create-show">
              <Button className="hero-gradient btn-glow rounded-full">
                <PlusCircle className="h-4 w-4 mr-1" />
                New Stream
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-6 grid-animation">
        {/* Stream Preview & Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <StreamPreview
              streamId={currentStream}
              title={activeStream?.title}
              isLive={!!currentStream}
              viewCount={activeStream?.viewCount ?? 0}
              commentCount={activeStream?.commentCount ?? 0}
              onEndStream={() => setCurrentStream(undefined)}
            />
          </div>
          <StreamStats streamId={currentStream} />
        </div>
        
        {/* Upcoming Shows */}
        <div className="mt-6">
          <UpcomingShows userId={userId} />
        </div>
        
        {/* Highlight Clips & Avatar Showcase */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <HighlightClips userId={userId} />
          <AvatarShowcase userId={userId} />
        </div>
        
        {/* Membership Section */}
        <div className="mt-6">
          <MembershipSection userId={userId} />
        </div>
      </main>
    </MainLayout>
  );
}
