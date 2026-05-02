import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import MainLayout from "@/components/layout/MainLayout";
import { useCurrentUser } from "@/hooks/useAuth";
import type { Stream } from "@shared/schema";
import StreamingPanel from "@/components/streaming/StreamingPanel";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Cast, 
  Clock, 
  Activity, 
  BarChart3, 
  Youtube, 
  Cast as CastIcon,
  Share2
} from "lucide-react";

export default function Streaming() {
  const { user: currentUser } = useCurrentUser();
  const userId = currentUser?.id;
  const [activeTab, setActiveTab] = useState("streaming");
  const [currentStreamId, setCurrentStreamId] = useState<number | undefined>();
  
  // Get user's active streams
  const { data: activeStreams = [] } = useQuery({
    queryKey: [`/api/streams/user/${userId}/active`],
    enabled: !!userId
  });
  
  // Get user's streams
  const { data: streams = [] } = useQuery({
    queryKey: [`/api/streams/user/${userId}`],
    enabled: !!userId
  });
  
  const layoutUser = currentUser
    ? {
        displayName: currentUser.displayName || currentUser.username,
        membership: currentUser.membership,
        avatarUrl: currentUser.avatarUrl || undefined,
      }
    : undefined;
  
  // Quick stats — derived from real stream data
  const streamArr = (streams as Stream[]) || [];
  const totalSeconds = streamArr.reduce((sum, s) => sum + (s.duration || 0), 0);
  const peakViewers = streamArr.reduce((max, s) => Math.max(max, s.viewCount || 0), 0);
  const avgViewers = streamArr.length > 0
    ? Math.round(streamArr.reduce((sum, s) => sum + (s.viewCount || 0), 0) / streamArr.length)
    : 0;
  const formatDuration = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };
  const quickStats = [
    {
      name: "Total Streams",
      value: streamArr.length,
      icon: <Cast className="h-5 w-5 text-primary" />,
    },
    {
      name: "Streaming Time",
      value: totalSeconds > 0 ? formatDuration(totalSeconds) : "—",
      icon: <Clock className="h-5 w-5 text-secondary" />,
    },
    {
      name: "Peak Viewers",
      value: peakViewers || "—",
      icon: <Activity className="h-5 w-5 text-accent" />,
    },
    {
      name: "Avg. Viewers",
      value: avgViewers || "—",
      icon: <BarChart3 className="h-5 w-5 text-hero" />,
    },
  ];

  // Streaming integrations — direct API integrations are pending implementation.
  // For now, all platforms are reachable via the Custom RTMP endpoint generated per stream.
  const platformDefs = [
    { name: "YouTube", icon: (
      <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[#FF0000]">
        <Youtube className="h-4 w-4 text-white" />
      </div>
    )},
    { name: "TikTok", icon: (
      <div className="w-8 h-8 rounded-full flex items-center justify-center bg-black">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" viewBox="0 0 24 24" fill="currentColor">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
        </svg>
      </div>
    )},
    { name: "Twitch", icon: (
      <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[#6441A4]">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" viewBox="0 0 24 24" fill="currentColor">
          <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z" />
        </svg>
      </div>
    )},
    { name: "Custom RTMP", icon: (
      <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[#0047FF]">
        <CastIcon className="h-4 w-4 text-white" />
      </div>
    )},
  ];
  // Mark a platform as "in use" if any past stream listed it in its `platforms` array.
  const usedPlatforms = new Set(streamArr.flatMap(s => s.platforms || []));
  const connectedPlatforms = platformDefs.map(p => ({
    ...p,
    inUse: usedPlatforms.has(p.name) || (p.name === "Custom RTMP" && streamArr.some(s => !!s.rtmpUrl)),
  }));
  
  // Recent streams
  const recentStreams = streamArr.slice(0, 5);
  

  return (
    <MainLayout user={layoutUser}>
      {/* Page Header */}
      <header className="bg-surface border-b border-gray-800 p-4 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Streaming & Integration</h1>
            <p className="text-[#D1D1D1] mt-1">Setup and manage your live streams</p>
          </div>
          <div className="mt-4 md:mt-0">
            <Button 
              className={`rounded-full ${currentStreamId ? 'bg-red-600 hover:bg-red-700' : 'glow-button'}`}
              onClick={() => setActiveTab("streaming")}
            >
              <Cast className="h-4 w-4 mr-2" />
              {currentStreamId ? 'Manage Current Stream' : 'Start Streaming'}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-6">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full space-y-6"
        >
          <div className="flex justify-between items-center">
            <TabsList className="bg-muted">
              <TabsTrigger value="streaming">
                <Cast className="h-4 w-4 mr-2" />
                Streaming
              </TabsTrigger>
              <TabsTrigger value="dashboard">
                <BarChart3 className="h-4 w-4 mr-2" />
                Dashboard
              </TabsTrigger>
              <TabsTrigger value="integrations">
                <Share2 className="h-4 w-4 mr-2" />
                Integrations
              </TabsTrigger>
            </TabsList>
            
            {currentStreamId && (
              <div className="bg-red-600 text-white px-3 py-1 rounded-full text-xs font-medium flex items-center animate-pulse">
                <span className="w-2 h-2 bg-white rounded-full mr-1"></span>
                LIVE
              </div>
            )}
          </div>
          
          {/* Streaming Tab */}
          <TabsContent value="streaming" className="mt-0">
            {userId !== undefined ? (
              <StreamingPanel 
                userId={userId} 
                onStreamStart={(streamId) => setCurrentStreamId(streamId)}
              />
            ) : (
              <div className="p-8 text-center text-[#D1D1D1]">Loading user...</div>
            )}
          </TabsContent>
          
          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="mt-0 space-y-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {quickStats.map((stat, i) => (
                <Card key={i} className="bg-surface border-gray-800">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm text-muted-foreground">{stat.name}</p>
                      {stat.icon}
                    </div>
                    <p className="text-2xl font-bold">{stat.value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
            
            {/* Recent Streams */}
            <Card className="bg-surface border-gray-800">
              <CardContent className="p-6">
                <h3 className="text-lg font-medium mb-4">Recent Streams</h3>
                
                <div className="divide-y divide-gray-800">
                  {recentStreams.length > 0 ? (
                    recentStreams.map((stream: Stream, i: number) => (
                      <div key={i} className="py-4 flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="w-10 h-10 rounded-md app-gradient flex items-center justify-center mr-3">
                            <Cast className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <p className="font-medium">{stream.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(stream.startTime).toLocaleDateString()} • {stream.duration ? `${Math.floor(stream.duration / 60)}m ${stream.duration % 60}s` : 'In progress'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center">
                          <div className="text-sm text-right mr-4">
                            <p className="font-medium">{(stream.viewCount ?? 0).toLocaleString()}</p>
                            <p className="text-xs text-muted-foreground">viewers</p>
                          </div>
                          <Button variant="outline" size="sm" disabled>
                            View Details
                          </Button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-8 text-center">
                      <Cast className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
                      <h4 className="text-lg font-medium mb-1">No streams yet</h4>
                      <p className="text-muted-foreground mb-4">
                        Start streaming to track your performance
                      </p>
                      <Button
                        className="glow-button"
                        onClick={() => setActiveTab("streaming")}
                      >
                        Set Up Stream
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
            
            {/* Stream Performance Graph */}
            <Card className="bg-surface border-gray-800">
              <CardContent className="p-6">
                <h3 className="text-lg font-medium mb-4">Viewer Engagement</h3>
                
                <div className="aspect-[2/1] bg-background/50 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <BarChart3 className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
                    <h4 className="text-lg font-medium mb-1">Analytics Available</h4>
                    <p className="text-muted-foreground mb-4 max-w-md mx-auto">
                      Start a stream and complete it to view detailed analytics
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Integrations Tab */}
          <TabsContent value="integrations" className="mt-0 space-y-6">
            <Card className="bg-surface border-gray-800">
              <CardContent className="p-6">
                <h3 className="text-lg font-medium mb-4">Connected Platforms</h3>
                
                <p className="text-sm text-muted-foreground mb-4">
                  Direct integrations with these platforms are coming soon. For now you can stream
                  to any of them using the Custom RTMP endpoint generated for each stream.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {connectedPlatforms.map((platform, i) => (
                    <div
                      key={i}
                      className={`bg-background/50 rounded-lg p-4 flex items-center justify-between ${platform.inUse ? '' : 'opacity-70'}`}
                    >
                      <div className="flex items-center">
                        {platform.icon}
                        <div className="ml-3">
                          <p className="font-medium">{platform.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {platform.inUse ? "Used in past streams" : "Reachable via Custom RTMP"}
                          </p>
                        </div>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded ${platform.inUse ? 'bg-green-500/20 text-green-400' : 'bg-muted text-muted-foreground'}`}>
                        {platform.inUse ? "Active" : "Available"}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-surface border-gray-800">
                <CardContent className="p-6">
                  <h3 className="text-lg font-medium mb-4">Stream Settings</h3>
                  
                  <div className="space-y-4">
                    <div className="flex justify-between items-center pb-3 border-b border-gray-800">
                      <div>
                        <p className="font-medium">Auto-Captions</p>
                        <p className="text-xs text-muted-foreground">
                          Automatically generate captions during streams
                        </p>
                      </div>
                      <div className="w-12 h-6 rounded-full app-gradient relative flex items-center px-1">
                        <div className="w-4 h-4 rounded-full bg-white absolute right-1"></div>
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center pb-3 border-b border-gray-800">
                      <div>
                        <p className="font-medium">Multi-Platform</p>
                        <p className="text-xs text-muted-foreground">
                          Stream to multiple platforms simultaneously
                        </p>
                      </div>
                      <div className="w-12 h-6 rounded-full app-gradient relative flex items-center px-1">
                        <div className="w-4 h-4 rounded-full bg-white absolute right-1"></div>
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center pb-3 border-b border-gray-800">
                      <div>
                        <p className="font-medium">Chat Integration</p>
                        <p className="text-xs text-muted-foreground">
                          Show chat messages on stream
                        </p>
                      </div>
                      <div className="w-12 h-6 rounded-full app-gradient relative flex items-center px-1">
                        <div className="w-4 h-4 rounded-full bg-white absolute right-1"></div>
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium">Analytics Tracking</p>
                        <p className="text-xs text-muted-foreground">
                          Collect detailed viewer analytics
                        </p>
                      </div>
                      <div className="w-12 h-6 rounded-full app-gradient relative flex items-center px-1">
                        <div className="w-4 h-4 rounded-full bg-white absolute right-1"></div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-surface border-gray-800">
                <CardContent className="p-6">
                  <h3 className="text-lg font-medium mb-4">API Connections</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Server-side API keys (ElevenLabs, D-ID, Vertex AI, Mux) are configured by
                    the workspace administrator via environment variables.
                  </p>
                  <div className="space-y-4">
                    {[
                      { name: "OBS Integration", desc: "Use the RTMP endpoint shown in the Streaming tab to broadcast from OBS." },
                      { name: "ElevenLabs Voice API", desc: "Configured server-side via ELEVENLABS_API_KEY." },
                      { name: "D-ID Avatar API", desc: "Configured server-side via DID_API_KEY." },
                      { name: "Zapier Automations", desc: "Coming soon." },
                    ].map((row) => (
                      <div key={row.name} className="flex justify-between items-center pb-3 border-b border-gray-800 last:border-b-0">
                        <div>
                          <p className="font-medium">{row.name}</p>
                          <p className="text-xs text-muted-foreground">{row.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </MainLayout>
  );
}
