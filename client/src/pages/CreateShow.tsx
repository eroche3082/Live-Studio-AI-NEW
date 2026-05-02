import { useState } from 'react';
import { ArrowLeft, Camera, Wand2, LayoutTemplate, UsersRound, Repeat2, Construction } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import MainLayout from '@/components/layout/MainLayout';
import { useCurrentUser } from '@/hooks/useAuth';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import ShowCreator from '@/components/shows/ShowCreator';

type ComingSoonProps = {
  icon: React.ReactNode;
  title: string;
  description: string;
  features: string[];
};

function ComingSoonTab({ icon, title, description, features }: ComingSoonProps) {
  return (
    <div className="max-w-2xl mx-auto py-12">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
          {icon}
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-500/10 text-yellow-500 text-xs font-medium mb-3">
          <Construction className="h-3 w-3" />
          Coming Soon
        </div>
        <h2 className="text-2xl font-bold mb-2">{title}</h2>
        <p className="text-muted-foreground">{description}</p>
      </div>
      <div className="bg-muted/30 border border-border rounded-lg p-6">
        <h3 className="font-medium mb-3 text-sm uppercase tracking-wider text-muted-foreground">
          Planned features
        </h3>
        <ul className="space-y-2">
          {features.map((feat, i) => (
            <li key={i} className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
              <span className="text-sm">{feat}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function CreateShow() {
  const [activeTab, setActiveTab] = useState('basic');
  const [, navigate] = useLocation();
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
            <div className="border-b border-gray-800 overflow-x-auto">
              <TabsList className="w-full justify-start bg-transparent p-0">
                <TabsTrigger
                  value="basic"
                  className="py-4 px-6 rounded-none border-b-2 data-[state=active]:border-secondary data-[state=active]:text-white text-[#D1D1D1] border-transparent"
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Show Details
                </TabsTrigger>
                <TabsTrigger
                  value="theme"
                  className="py-4 px-6 rounded-none border-b-2 data-[state=active]:border-secondary data-[state=active]:text-white text-[#D1D1D1] border-transparent"
                >
                  <Wand2 className="h-4 w-4 mr-2" />
                  Visual Theme
                </TabsTrigger>
                <TabsTrigger
                  value="scenes"
                  className="py-4 px-6 rounded-none border-b-2 data-[state=active]:border-secondary data-[state=active]:text-white text-[#D1D1D1] border-transparent"
                >
                  <LayoutTemplate className="h-4 w-4 mr-2" />
                  Scene Flow
                </TabsTrigger>
                <TabsTrigger
                  value="guests"
                  className="py-4 px-6 rounded-none border-b-2 data-[state=active]:border-secondary data-[state=active]:text-white text-[#D1D1D1] border-transparent"
                >
                  <UsersRound className="h-4 w-4 mr-2" />
                  Guest Mode
                </TabsTrigger>
                <TabsTrigger
                  value="replay"
                  className="py-4 px-6 rounded-none border-b-2 data-[state=active]:border-secondary data-[state=active]:text-white text-[#D1D1D1] border-transparent"
                >
                  <Repeat2 className="h-4 w-4 mr-2" />
                  Replay Scripting
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="p-6">
              <TabsContent value="basic" className="mt-0">
                {user?.id ? (
                  <ShowCreator userId={user.id} onSuccess={() => navigate('/')} />
                ) : (
                  <div className="py-20 text-center text-muted-foreground">Loading user...</div>
                )}
              </TabsContent>

              <TabsContent value="theme" className="mt-0">
                <ComingSoonTab
                  icon={<Wand2 className="h-7 w-7 text-muted-foreground" />}
                  title="Visual Theme Editor"
                  description="Design backgrounds, overlays, lower-thirds, and music for your stream."
                  features={[
                    'Animated background presets and uploads',
                    'Lower-third overlays with custom branding',
                    'Royalty-free music library and ducking controls',
                    'Per-scene color palette and font selection',
                  ]}
                />
              </TabsContent>

              <TabsContent value="scenes" className="mt-0">
                <ComingSoonTab
                  icon={<LayoutTemplate className="h-7 w-7 text-muted-foreground" />}
                  title="Scene Flow Builder"
                  description="Define intro, main content, calls-to-action, and outro segments with timed transitions."
                  features={[
                    'Drag-and-drop scene timeline',
                    'Per-segment script and avatar assignment',
                    'Transition animations between scenes',
                    'Reusable scene templates',
                  ]}
                />
              </TabsContent>

              <TabsContent value="guests" className="mt-0">
                <ComingSoonTab
                  icon={<UsersRound className="h-7 w-7 text-muted-foreground" />}
                  title="Guest Mode"
                  description="Co-host live with other avatars or invite real people via WebRTC."
                  features={[
                    'Multi-avatar co-hosting (up to 4)',
                    'Avatar fusion for hybrid voices and looks',
                    'Real-person guest joining via secure link',
                    'Per-guest mic, camera, and chat controls',
                  ]}
                />
              </TabsContent>

              <TabsContent value="replay" className="mt-0">
                <ComingSoonTab
                  icon={<Repeat2 className="h-7 w-7 text-muted-foreground" />}
                  title="Replay Scripting"
                  description="Plan 24/7 loop schedules so your channel never goes dark."
                  features={[
                    'Drag-to-schedule playlist editor',
                    'Day-of-week and timezone-aware loops',
                    'Live insert breaks for time-sensitive content',
                    'Automatic gap-fill from your show library',
                  ]}
                />
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </main>
    </MainLayout>
  );
}
