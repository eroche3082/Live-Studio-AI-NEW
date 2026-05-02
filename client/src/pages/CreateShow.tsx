import { useState } from 'react';
import { ArrowLeft, Camera, Wand2, LayoutTemplate, UsersRound, Repeat2 } from 'lucide-react';
import { Link } from 'wouter';
import MainLayout from '@/components/layout/MainLayout';
import { useCurrentUser } from '@/hooks/useAuth';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';

export default function CreateShow() {
  const [activeTab, setActiveTab] = useState('script');
  
  const { user } = useCurrentUser();
  const layoutUser = user
    ? {
        displayName: user.displayName || user.username,
        membership: user.membership,
        avatarUrl: user.avatarUrl || undefined,
      }
    : undefined;

  return (
    <MainLayout user={layoutUser}>
      {/* Page Header */}
      <header className="bg-surface border-b border-gray-800 p-4 md:p-6">
        <div className="flex items-center">
          <Link href="/">
            <Button variant="ghost" size="icon" className="mr-2">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Create a Show</h1>
            <p className="text-[#D1D1D1] mt-1">Design and schedule your AI-powered broadcast</p>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-6">
        <div className="bg-surface rounded-xl shadow-card overflow-hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="border-b border-gray-800">
              <TabsList className="w-full justify-start bg-transparent p-0">
                <TabsTrigger 
                  value="script" 
                  className={`py-4 px-6 rounded-none border-b-2 data-[state=active]:border-secondary data-[state=active]:text-white text-[#D1D1D1] border-transparent`}
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Script-to-Stream
                </TabsTrigger>
                <TabsTrigger 
                  value="theme" 
                  className={`py-4 px-6 rounded-none border-b-2 data-[state=active]:border-secondary data-[state=active]:text-white text-[#D1D1D1] border-transparent`}
                >
                  <Wand2 className="h-4 w-4 mr-2" />
                  Visual Theme
                </TabsTrigger>
                <TabsTrigger 
                  value="scenes" 
                  className={`py-4 px-6 rounded-none border-b-2 data-[state=active]:border-secondary data-[state=active]:text-white text-[#D1D1D1] border-transparent`}
                >
                  <LayoutTemplate className="h-4 w-4 mr-2" />
                  Scene Flow
                </TabsTrigger>
                <TabsTrigger 
                  value="guests" 
                  className={`py-4 px-6 rounded-none border-b-2 data-[state=active]:border-secondary data-[state=active]:text-white text-[#D1D1D1] border-transparent`}
                >
                  <UsersRound className="h-4 w-4 mr-2" />
                  Guest Mode
                </TabsTrigger>
                <TabsTrigger 
                  value="replay" 
                  className={`py-4 px-6 rounded-none border-b-2 data-[state=active]:border-secondary data-[state=active]:text-white text-[#D1D1D1] border-transparent`}
                >
                  <Repeat2 className="h-4 w-4 mr-2" />
                  Replay Scripting
                </TabsTrigger>
              </TabsList>
            </div>
            
            <div className="p-6">
              <TabsContent value="script" className="mt-0">
                <div className="text-center py-20">
                  <Camera className="h-16 w-16 mx-auto text-muted-foreground mb-4 opacity-50" />
                  <h2 className="text-xl font-semibold mb-2">Create your show script</h2>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    This section is under construction. The Script-to-Stream builder allows you to create
                    content that will be transformed into a live stream with AI avatars.
                  </p>
                  <Button className="hero-gradient text-white" disabled>
                    Get Started with Scripting
                  </Button>
                </div>
              </TabsContent>
              
              <TabsContent value="theme" className="mt-0">
                <div className="text-center py-20">
                  <Wand2 className="h-16 w-16 mx-auto text-muted-foreground mb-4 opacity-50" />
                  <h2 className="text-xl font-semibold mb-2">Design your visual theme</h2>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    This section is under construction. The Visual Theme editor allows you to customize
                    backgrounds, overlays, and music for your stream.
                  </p>
                </div>
              </TabsContent>
              
              <TabsContent value="scenes" className="mt-0">
                <div className="text-center py-20">
                  <LayoutTemplate className="h-16 w-16 mx-auto text-muted-foreground mb-4 opacity-50" />
                  <h2 className="text-xl font-semibold mb-2">Build your scene flow</h2>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    This section is under construction. The Scene Flow builder lets you create intro,
                    main content, calls-to-action, and outro segments.
                  </p>
                </div>
              </TabsContent>
              
              <TabsContent value="guests" className="mt-0">
                <div className="text-center py-20">
                  <UsersRound className="h-16 w-16 mx-auto text-muted-foreground mb-4 opacity-50" />
                  <h2 className="text-xl font-semibold mb-2">Set up guest appearances</h2>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    This section is under construction. Guest Mode allows co-hosting, avatar fusion,
                    and interviews with other avatar hosts or real people.
                  </p>
                </div>
              </TabsContent>
              
              <TabsContent value="replay" className="mt-0">
                <div className="text-center py-20">
                  <Repeat2 className="h-16 w-16 mx-auto text-muted-foreground mb-4 opacity-50" />
                  <h2 className="text-xl font-semibold mb-2">Schedule content replay</h2>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    This section is under construction. Replay Scripting allows you to plan 24/7 loop
                    schedules for continuous broadcasting.
                  </p>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </main>
    </MainLayout>
  );
}
