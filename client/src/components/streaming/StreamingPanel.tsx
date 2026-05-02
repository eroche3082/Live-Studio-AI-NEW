import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useWebRTC } from "@/hooks/useWebRTC";
import { StreamingAdvancedOptions } from "./StreamingAdvancedOptions";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Copy,
  Youtube,
  Video,
  Cast,
  MessageSquare,
  RefreshCw,
  Play,
  Pause,
  Loader2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

// Schema for the form
const streamFormSchema = z.object({
  title: z.string().min(1, {
    message: "Stream title is required",
  }),
  showId: z.number().optional(),
  platforms: z.array(z.string()).min(1, {
    message: "Select at least one platform",
  }),
  autoCaption: z.boolean().default(false),
  autoTranslate: z.boolean().default(false),
});

type StreamFormValues = z.infer<typeof streamFormSchema>;

interface StreamingPanelProps {
  userId: number;
  onStreamStart?: (streamId: number) => void;
}

export default function StreamingPanel({
  userId,
  onStreamStart,
}: StreamingPanelProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("setup");
  const [streamKey, setStreamKey] = useState("");
  const [rtmpUrl, setRtmpUrl] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamId, setStreamId] = useState<number | null>(null);

  const { localVideoRef, startLocalPreview } = useWebRTC();

  // Start preview when component loads
  useState(() => {
    startLocalPreview();
  });

  // Get user's shows for the dropdown
  const { data: shows } = useQuery({
    queryKey: [`/api/shows/user/${userId}`],
    enabled: !!userId,
  });

  // Form definition
  const form = useForm<StreamFormValues>({
    resolver: zodResolver(streamFormSchema),
    defaultValues: {
      title: "",
      platforms: ["youtube"],
      autoCaption: true,
      autoTranslate: false,
    },
  });

  // Create stream mutation — backend provisions real Mux ingest when createMuxStream:true
  const createStreamMutation = useMutation({
    mutationFn: async (values: StreamFormValues) => {
      const response = await apiRequest("POST", "/api/streams", {
        ...values,
        userId,
        status: "scheduled",
        createMuxStream: true,
      });
      return response.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({
        queryKey: [`/api/streams/user/${userId}`],
      });
      if (data?.rtmpUrl) setRtmpUrl(data.rtmpUrl);
      if (data?.streamKey) setStreamKey(data.streamKey);
      if (data?.id) setStreamId(data.id);
      toast({
        title: "Stream Created",
        description: data?.rtmpUrl
          ? "Your Mux ingest is ready. Copy the RTMP URL and stream key into OBS."
          : "Stream saved, but Mux is not configured yet. Add MUX_TOKEN_ID and MUX_TOKEN_SECRET to enable real ingest.",
      });
      setActiveTab("live");
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to create stream. Please try again.",
      });
      console.error("Error creating stream:", error);
    },
  });

  // Start stream mutation
  const startStreamMutation = useMutation({
    mutationFn: (id: number) =>
      apiRequest("PATCH", `/api/streams/${id}/status`, { status: "live" }),
    onSuccess: (response) => {
      queryClient.invalidateQueries({
        queryKey: [`/api/streams/user/${userId}`],
      });
      setIsStreaming(true);
      toast({
        title: "Stream Started",
        description: "Your stream is now live!",
      });
      if (onStreamStart && streamId) onStreamStart(streamId);
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to start stream. Please try again.",
      });
      console.error("Error starting stream:", error);
    },
  });

  // End stream mutation
  const endStreamMutation = useMutation({
    mutationFn: (id: number) =>
      apiRequest("PATCH", `/api/streams/${id}/status`, { status: "ended" }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [`/api/streams/user/${userId}`],
      });
      setIsStreaming(false);
      toast({
        title: "Stream Ended",
        description: "Your stream has ended successfully.",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to end stream. Please try again.",
      });
      console.error("Error ending stream:", error);
    },
  });

  function onSubmit(values: StreamFormValues) {
    createStreamMutation.mutate(values);
  }

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: `${label} copied to clipboard.`,
    });
  };

  const startStream = () => {
    if (streamId) {
      startStreamMutation.mutate(streamId);
    } else {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No stream found to start. Please set up a stream first.",
      });
    }
  };

  const endStream = () => {
    if (streamId) {
      endStreamMutation.mutate(streamId);
    }
  };

  return (
    <>
      <Card className="bg-surface border-gray-800 shadow-lg">
        <CardContent className="pt-6">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList className="w-full justify-start bg-muted mb-6">
              <TabsTrigger value="setup">Stream Setup</TabsTrigger>
              <TabsTrigger value="integration">Integrations</TabsTrigger>
              <TabsTrigger value="chat">Chat Overlay</TabsTrigger>
              <TabsTrigger value="live">
                Live Control
                {isStreaming && (
                  <Badge
                    variant="destructive"
                    className="ml-2 bg-red-600 text-white"
                  >
                    LIVE
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6"
                id="stream-form"
              >
                <TabsContent value="setup" className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-6">
                      <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Stream Title</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Enter your stream title"
                                className="bg-background/50"
                                {...field}
                              />
                            </FormControl>
                            <FormDescription>
                              A captivating title helps attract viewers
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="showId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Connected Show</FormLabel>
                            <Select
                              onValueChange={(value) =>
                                field.onChange(parseInt(value))
                              }
                              value={field.value?.toString()}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a show (optional)" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {shows?.map((show: any) => (
                                  <SelectItem
                                    key={show.id}
                                    value={show.id.toString()}
                                  >
                                    {show.title}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormDescription>
                              Connect this stream to a previously created show
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="platforms"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Streaming Platforms</FormLabel>
                            <div className="space-y-2">
                              <div className="flex items-center space-x-2">
                                <Checkbox
                                  id="youtube"
                                  checked={field.value?.includes("youtube")}
                                  onCheckedChange={(checked) => {
                                    const newValue = [...(field.value || [])];
                                    if (checked) {
                                      newValue.push("youtube");
                                    } else {
                                      const index = newValue.indexOf("youtube");
                                      if (index !== -1)
                                        newValue.splice(index, 1);
                                    }
                                    field.onChange(newValue);
                                  }}
                                />
                                <Label htmlFor="youtube" className="flex items-center">
                                  <Youtube className="h-4 w-4 mr-2 text-red-500" />
                                  YouTube
                                </Label>
                              </div>

                              <div className="flex items-center space-x-2">
                                <Checkbox
                                  id="tiktok"
                                  checked={field.value?.includes("tiktok")}
                                  onCheckedChange={(checked) => {
                                    const newValue = [...(field.value || [])];
                                    if (checked) {
                                      newValue.push("tiktok");
                                    } else {
                                      const index = newValue.indexOf("tiktok");
                                      if (index !== -1)
                                        newValue.splice(index, 1);
                                    }
                                    field.onChange(newValue);
                                  }}
                                />
                                <Label htmlFor="tiktok" className="flex items-center">
                                  <svg 
                                    xmlns="http://www.w3.org/2000/svg" 
                                    className="h-4 w-4 mr-2"
                                    viewBox="0 0 24 24"
                                    fill="currentColor"
                                  >
                                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
                                  </svg>
                                  TikTok
                                </Label>
                              </div>

                              <div className="flex items-center space-x-2">
                                <Checkbox
                                  id="custom"
                                  checked={field.value?.includes("custom")}
                                  onCheckedChange={(checked) => {
                                    const newValue = [...(field.value || [])];
                                    if (checked) {
                                      newValue.push("custom");
                                    } else {
                                      const index = newValue.indexOf("custom");
                                      if (index !== -1)
                                        newValue.splice(index, 1);
                                    }
                                    field.onChange(newValue);
                                  }}
                                />
                                <Label htmlFor="custom" className="flex items-center">
                                  <Cast className="h-4 w-4 mr-2 text-blue-500" />
                                  Custom RTMP
                                </Label>
                              </div>
                            </div>
                            <FormDescription>
                              Select platforms where your stream will be broadcast
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="autoCaption"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border border-gray-700 p-3">
                              <div className="space-y-0.5">
                                <FormLabel>Auto Captions</FormLabel>
                                <FormDescription>
                                  Automatically generate captions for your stream
                                </FormDescription>
                              </div>
                              <FormControl>
                                <Switch
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="autoTranslate"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border border-gray-700 p-3">
                              <div className="space-y-0.5">
                                <FormLabel>Auto Translation</FormLabel>
                                <FormDescription>
                                  Translate captions to English & Spanish
                                </FormDescription>
                              </div>
                              <FormControl>
                                <Switch
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                  disabled={!form.watch("autoCaption")}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    <div className="bg-black/20 rounded-lg overflow-hidden flex flex-col">
                      <div className="relative w-full aspect-video bg-black">
                        <video
                          ref={localVideoRef}
                          className="w-full h-full object-cover"
                          autoPlay
                          playsInline
                          muted
                        />
                        {!isStreaming && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                            <div className="text-center px-4">
                              <div className="w-14 h-14 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-3">
                                <Video className="h-7 w-7 text-primary" />
                              </div>
                              <h3 className="text-lg font-medium mb-1">
                                Video Preview
                              </h3>
                              <p className="text-sm text-gray-400 max-w-[300px]">
                                Configure your stream settings first, then start
                                broadcasting
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="p-4 flex flex-col">
                        <div className="grid grid-cols-2 gap-2 mb-4">
                          <div className="space-y-1">
                            <Label className="text-xs text-gray-400">
                              RTMP URL
                            </Label>
                            <div className="flex items-center">
                              <code className="text-xs truncate block max-w-full bg-black/30 rounded px-2 py-1 mr-1 grow">
                                {rtmpUrl || "— set up stream to provision —"}
                              </code>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-6 w-6"
                                disabled={!rtmpUrl}
                                onClick={() =>
                                  copyToClipboard(rtmpUrl, "RTMP URL")
                                }
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-gray-400">
                              Stream Key
                            </Label>
                            <div className="flex items-center">
                              <code className="text-xs truncate block max-w-full bg-black/30 rounded px-2 py-1 mr-1 grow">
                                {streamKey || "— set up stream to provision —"}
                              </code>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-6 w-6"
                                disabled={!streamKey}
                                onClick={() =>
                                  copyToClipboard(streamKey, "Stream Key")
                                }
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </div>

                        <div className="mt-auto pt-2">
                          <Button
                            type="submit"
                            className="w-full bg-primary hover:bg-primary/90"
                            disabled={
                              createStreamMutation.isPending ||
                              !form.formState.isValid
                            }
                          >
                            {createStreamMutation.isPending ? (
                              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            ) : (
                              <Video className="h-4 w-4 mr-2" />
                            )}
                            Set Up Stream
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="integration" className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <Card className="border border-gray-800">
                      <CardContent className="pt-6">
                        <div className="flex flex-col items-center text-center">
                          <Youtube className="h-10 w-10 text-red-500 mb-4" />
                          <h3 className="text-xl font-semibold mb-2">
                            YouTube Integration
                          </h3>
                          <p className="text-gray-400 text-sm mb-4">
                            Connect to stream directly to YouTube Live
                          </p>
                          <Button
                            variant="outline"
                            className="w-full"
                            disabled={streamId === null}
                          >
                            Connect Account
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border border-gray-800">
                      <CardContent className="pt-6">
                        <div className="flex flex-col items-center text-center">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-10 w-10 mb-4"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                          >
                            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                          </svg>
                          <h3 className="text-xl font-semibold mb-2">
                            TikTok LIVE
                          </h3>
                          <p className="text-gray-400 text-sm mb-4">
                            Stream directly to your TikTok account
                          </p>
                          <Button
                            variant="outline"
                            className="w-full"
                            disabled={streamId === null}
                          >
                            Connect Account
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border border-gray-800">
                      <CardContent className="pt-6">
                        <div className="flex flex-col items-center text-center">
                          <Cast className="h-10 w-10 text-blue-500 mb-4" />
                          <h3 className="text-xl font-semibold mb-2">
                            Custom RTMP
                          </h3>
                          <p className="text-gray-400 text-sm mb-4">
                            Stream to any custom RTMP destination
                          </p>
                          <Button
                            variant="outline"
                            className="w-full"
                            disabled={streamId === null}
                          >
                            Configure
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                <TabsContent value="chat" className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-6">
                      <h3 className="text-lg font-medium">Chat Overlay</h3>
                      <p className="text-gray-400">
                        Configure your stream's chat overlay settings
                      </p>

                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-medium">
                              Show Chat Overlay
                            </h4>
                            <p className="text-xs text-gray-500">
                              Display chat messages on your stream
                            </p>
                          </div>
                          <Switch id="show-chat" />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-medium">
                              Auto-moderate Chat
                            </h4>
                            <p className="text-xs text-gray-500">
                              Filter inappropriate messages
                            </p>
                          </div>
                          <Switch id="moderate-chat" />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-medium">
                              Highlight Supporters
                            </h4>
                            <p className="text-xs text-gray-500">
                              Highlight messages from subscribers and donors
                            </p>
                          </div>
                          <Switch id="highlight-supporters" />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-medium">
                              AI Chat Summarization
                            </h4>
                            <p className="text-xs text-gray-500">
                              Let AI summarize chat activity for you
                            </p>
                          </div>
                          <Switch id="ai-summarization" />
                        </div>
                      </div>

                      <div className="space-y-3">
                        <h4 className="text-sm font-medium">Chat Theme</h4>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="border-2 border-primary rounded-md p-2 text-center">
                            <div className="mb-2 h-12 bg-black/20 rounded"></div>
                            <span className="text-xs">Dark</span>
                          </div>
                          <div className="border border-gray-700 rounded-md p-2 text-center">
                            <div className="mb-2 h-12 bg-white/80 rounded"></div>
                            <span className="text-xs">Light</span>
                          </div>
                          <div className="border border-gray-700 rounded-md p-2 text-center">
                            <div className="mb-2 h-12 bg-gradient-to-r from-purple-400 to-blue-500 rounded"></div>
                            <span className="text-xs">Gradient</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-black/30 rounded-lg p-4 h-[400px] flex flex-col">
                      <div className="mb-4 flex items-center justify-between">
                        <h3 className="text-sm font-medium">Chat Preview</h3>
                        <Badge variant="outline" className="text-xs">
                          Live Preview
                        </Badge>
                      </div>

                      <div className="grow overflow-y-auto space-y-3 mb-4 custom-scrollbar pr-2">
                        <div className="flex items-start">
                          <div className="w-6 h-6 rounded-full bg-purple-700 mr-2 flex-shrink-0"></div>
                          <div>
                            <p className="text-xs font-medium text-purple-400">
                              StreamMaster <Badge className="ml-1 text-[10px]">MOD</Badge>
                            </p>
                            <p className="text-sm">
                              Welcome to the stream everyone!
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start">
                          <div className="w-6 h-6 rounded-full bg-green-700 mr-2 flex-shrink-0"></div>
                          <div>
                            <p className="text-xs font-medium text-green-400">
                              TechFan42
                            </p>
                            <p className="text-sm">
                              Hey! Excited for today's stream!
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start">
                          <div className="w-6 h-6 rounded-full bg-blue-700 mr-2 flex-shrink-0"></div>
                          <div>
                            <p className="text-xs font-medium text-blue-400">
                              ContentCreator <Badge variant="default" className="ml-1 text-[10px] bg-amber-600">VIP</Badge>
                            </p>
                            <p className="text-sm">
                              The audio quality today is amazing!
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start">
                          <div className="w-6 h-6 rounded-full bg-red-700 mr-2 flex-shrink-0"></div>
                          <div>
                            <p className="text-xs font-medium text-red-400">
                              GameLover99
                            </p>
                            <p className="text-sm">
                              Will you be streaming tomorrow too?
                            </p>
                          </div>
                        </div>

                        <div className="py-2 px-3 bg-gradient-to-r from-yellow-600/30 to-amber-600/30 rounded-md border border-yellow-600/50">
                          <p className="text-center text-sm">
                            <span className="font-bold text-yellow-500">
                              SuperFan123
                            </span>{" "}
                            donated{" "}
                            <span className="font-bold text-yellow-500">
                              $5.00
                            </span>
                          </p>
                          <p className="text-center text-xs">
                            "Keep up the great content!"
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center">
                        <Input
                          className="bg-black/20 border-gray-700 text-sm"
                          placeholder="Type a message..."
                          disabled
                        />
                        <Button
                          size="sm"
                          variant="ghost"
                          className="ml-2"
                          disabled
                        >
                          <MessageSquare className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="live" className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="md:col-span-2 border border-gray-800">
                      <CardContent className="p-0">
                        <div className="relative w-full aspect-video bg-black">
                          <video
                            ref={localVideoRef}
                            className="w-full h-full object-cover"
                            autoPlay
                            playsInline
                            muted
                          />
                          {!isStreaming && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                              <div className="text-center">
                                <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4">
                                  <Video className="h-8 w-8 text-primary" />
                                </div>
                                <h3 className="text-xl font-medium mb-2">
                                  Ready to Go Live
                                </h3>
                                <p className="text-gray-400 mb-6 max-w-md px-4">
                                  Your stream is configured and ready. Click the
                                  Start Streaming button below when you're ready
                                  to go live.
                                </p>
                                <Button
                                  onClick={startStream}
                                  disabled={
                                    startStreamMutation.isPending ||
                                    streamId === null
                                  }
                                  className="bg-red-600 hover:bg-red-700 text-white"
                                  size="lg"
                                >
                                  {startStreamMutation.isPending ? (
                                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                                  ) : (
                                    <Play className="h-5 w-5 mr-2" />
                                  )}
                                  Start Streaming
                                </Button>
                              </div>
                            </div>
                          )}

                          {isStreaming && (
                            <div className="absolute bottom-4 left-4 right-4 flex justify-between items-center">
                              <Badge className="bg-red-600 text-white px-3 py-1">
                                LIVE
                              </Badge>
                              <div className="flex space-x-2">
                                <Button
                                  variant="default"
                                  size="sm"
                                  className="bg-gray-800/80 hover:bg-gray-700/80"
                                >
                                  <MessageSquare className="h-4 w-4 mr-2" />
                                  Chat
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={endStream}
                                  disabled={endStreamMutation.isPending}
                                >
                                  {endStreamMutation.isPending ? (
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                  ) : (
                                    <Pause className="h-4 w-4 mr-2" />
                                  )}
                                  End Stream
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    <div className="space-y-4">
                      <Card className="border border-gray-800">
                        <CardContent className="pt-6">
                          <h3 className="text-lg font-medium mb-4">
                            Stream Info
                          </h3>
                          <div className="space-y-4">
                            <div>
                              <Label className="text-xs text-gray-400">
                                Title
                              </Label>
                              <p className="text-sm">
                                {form.watch("title") || "Untitled Stream"}
                              </p>
                            </div>

                            <div>
                              <Label className="text-xs text-gray-400">
                                Platforms
                              </Label>
                              <div className="flex flex-wrap gap-2 mt-1">
                                {form.watch("platforms")?.map((platform) => (
                                  <Badge
                                    key={platform}
                                    variant="outline"
                                    className="text-xs"
                                  >
                                    {platform === "youtube" && (
                                      <Youtube className="h-3 w-3 mr-1" />
                                    )}
                                    {platform === "tiktok" && (
                                      <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        className="h-3 w-3 mr-1"
                                        viewBox="0 0 24 24"
                                        fill="currentColor"
                                      >
                                        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                                      </svg>
                                    )}
                                    {platform === "custom" && (
                                      <Cast className="h-3 w-3 mr-1" />
                                    )}
                                    {platform.charAt(0).toUpperCase() +
                                      platform.slice(1)}
                                  </Badge>
                                ))}
                              </div>
                            </div>

                            <div>
                              <Label className="text-xs text-gray-400">
                                RTMP URL
                              </Label>
                              <div className="flex items-center">
                                <code className="text-xs truncate block w-full bg-black/30 rounded px-2 py-1 mr-1">
                                  {rtmpUrl || "— not provisioned —"}
                                </code>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-6 w-6 flex-shrink-0"
                                  disabled={!rtmpUrl}
                                  onClick={() =>
                                    copyToClipboard(rtmpUrl, "RTMP URL")
                                  }
                                >
                                  <Copy className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>

                            <div>
                              <Label className="text-xs text-gray-400">
                                Stream Key
                              </Label>
                              <div className="flex items-center">
                                <code className="text-xs truncate block w-full bg-black/30 rounded px-2 py-1 mr-1">
                                  {streamKey || "— not provisioned —"}
                                </code>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-6 w-6 flex-shrink-0"
                                  disabled={!streamKey}
                                  onClick={() =>
                                    copyToClipboard(streamKey, "Stream Key")
                                  }
                                >
                                  <Copy className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>

                            <div className="flex justify-between pt-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-xs"
                                disabled={isStreaming}
                              >
                                Edit Info
                              </Button>
                              {isStreaming ? (
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  className="text-xs"
                                  onClick={endStream}
                                  disabled={endStreamMutation.isPending}
                                >
                                  {endStreamMutation.isPending ? (
                                    <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                                  ) : (
                                    <Pause className="h-3 w-3 mr-1" />
                                  )}
                                  End Stream
                                </Button>
                              ) : (
                                <Button
                                  variant="default"
                                  size="sm"
                                  className="text-xs bg-red-600 hover:bg-red-700"
                                  onClick={startStream}
                                  disabled={
                                    startStreamMutation.isPending ||
                                    streamId === null
                                  }
                                >
                                  {startStreamMutation.isPending ? (
                                    <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                                  ) : (
                                    <Play className="h-3 w-3 mr-1" />
                                  )}
                                  Go Live
                                </Button>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </TabsContent>
              </form>
            </Form>
          </Tabs>
        </CardContent>
      </Card>

      <div className="mt-4">
        <StreamingAdvancedOptions
          userId={userId}
          currentStreamId={streamId ?? undefined}
        />
      </div>
    </>
  );
}