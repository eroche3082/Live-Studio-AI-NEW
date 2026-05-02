import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import {
  Check,
  Loader2,
  Upload,
  UserCircle,
} from "lucide-react";

// Schema for the form
const avatarFormSchema = z.object({
  name: z.string().min(1, {
    message: "Name is required",
  }),
  type: z.string().min(1, {
    message: "Type is required",
  }),
  personality: z.string().optional(),
  voiceId: z.string().optional(),
  imageUrl: z.string().optional(),
  customizations: z.record(z.any()).optional(),
  status: z.string().default("inactive"),
});

type AvatarFormValues = z.infer<typeof avatarFormSchema>;

interface AvatarCreatorProps {
  userId: number;
  onSuccess?: () => void;
  editingAvatar?: any; // The avatar to edit if in edit mode
}

export default function AvatarCreator({
  userId,
  onSuccess,
  editingAvatar,
}: AvatarCreatorProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("basic");
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    editingAvatar?.imageUrl || null
  );

  const isEditMode = !!editingAvatar;

  // Fetch real ElevenLabs voices when the user opens the Voice & Speech tab
  const { data: voicesData, isLoading: voicesLoading } = useQuery<{ voices?: Array<{ voice_id: string; name: string }>; configured?: boolean }>({
    queryKey: ['/api/elevenlabs/voices'],
    queryFn: () => apiRequest('GET', '/api/elevenlabs/voices').then(r => r.json()),
    enabled: activeTab === 'voice',
  });
  const elevenLabsVoices = voicesData?.voices ?? [];

  // Form definition
  const form = useForm<AvatarFormValues>({
    resolver: zodResolver(avatarFormSchema),
    defaultValues: {
      name: editingAvatar?.name || "",
      type: editingAvatar?.type || "readyplayer",
      personality: editingAvatar?.personality || "",
      voiceId: editingAvatar?.voiceId || "",
      imageUrl: editingAvatar?.imageUrl || "",
      status: editingAvatar?.status || "inactive",
      customizations: editingAvatar?.customizations || {},
    },
  });

  // Create avatar mutation
  const avatarMutation = useMutation({
    mutationFn: (values: AvatarFormValues) =>
      isEditMode
        ? apiRequest("PATCH", `/api/avatars/${editingAvatar.id}`, values)
        : apiRequest("POST", "/api/avatars", {
            ...values,
            userId,
          }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [`/api/avatars/user/${userId}`],
      });
      toast({
        title: isEditMode ? "Avatar Updated" : "Avatar Created",
        description: isEditMode
          ? "Your avatar has been updated successfully."
          : "Your avatar has been created successfully.",
      });
      if (onSuccess) onSuccess();
      if (!isEditMode) {
        form.reset();
        setPreviewUrl(null);
      }
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: isEditMode
          ? "Failed to update avatar. Please try again."
          : "Failed to create avatar. Please try again.",
      });
      console.error(
        isEditMode ? "Error updating avatar:" : "Error creating avatar:",
        error
      );
    },
  });

  function onSubmit(values: AvatarFormValues) {
    avatarMutation.mutate(values);
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: 'destructive',
        title: 'File too large',
        description: 'Please choose an image under 5 MB.',
      });
      return;
    }
    if (!userId) {
      toast({ variant: 'destructive', title: 'Sign in required' });
      return;
    }
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`/api/users/${userId}/avatar`, {
        method: 'POST',
        body: fd,
        credentials: 'include',
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.message || `Upload failed (${res.status})`);
      }
      const data = await res.json();
      const url: string = data?.url || data?.avatarUrl || data?.publicUrl;
      if (!url) throw new Error('Server did not return an image URL');
      setPreviewUrl(url);
      form.setValue('imageUrl', url);
      toast({ title: 'Image uploaded' });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Could not upload image',
        description: err?.message || 'Please try again.',
      });
    }
  };

  return (
    <Card className="bg-surface border-gray-800 shadow-lg">
      <CardContent className="pt-6">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full"
        >
          <TabsList className="w-full justify-start bg-muted mb-6">
            <TabsTrigger value="basic">Basic Info</TabsTrigger>
            <TabsTrigger value="appearance">Appearance</TabsTrigger>
            <TabsTrigger value="voice">Voice & Speech</TabsTrigger>
            <TabsTrigger value="behavior">Behavior</TabsTrigger>
          </TabsList>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <TabsContent value="basic" className="space-y-6">
                <div className="flex flex-col md:flex-row gap-6">
                  <div className="md:w-1/3 flex flex-col items-center justify-start">
                    <div className="relative w-48 h-48 rounded-full overflow-hidden bg-muted mb-4">
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt="Avatar preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <UserCircle className="w-full h-full text-muted-foreground p-6" />
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        document.getElementById("avatar-upload")?.click()
                      }
                      className="mb-2"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Image
                    </Button>
                    <Input
                      id="avatar-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                    <p className="text-xs text-muted-foreground text-center">
                      Recommended: Square image, at least 500x500px
                    </p>
                  </div>

                  <div className="md:w-2/3 space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Avatar Name</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter a name for your avatar"
                              className="bg-background/50"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            This is how your avatar will be identified
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Avatar Type</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select avatar type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="readyplayer">
                                ReadyPlayer Me
                              </SelectItem>
                              <SelectItem value="heygen">HeyGen</SelectItem>
                              <SelectItem value="custom">
                                Custom Avatar
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Select the platform used to create your avatar
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="personality"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Personality</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Describe your avatar's personality..."
                              className="bg-background/50 min-h-[100px]"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            The personality traits help define how your avatar
                            behaves
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="appearance" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">Style & Clothing</h3>

                    <FormField
                      control={form.control}
                      name="customizations.outfitStyle"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Outfit Style</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select style" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="casual">Casual</SelectItem>
                              <SelectItem value="professional">
                                Professional
                              </SelectItem>
                              <SelectItem value="formal">Formal</SelectItem>
                              <SelectItem value="futuristic">
                                Futuristic
                              </SelectItem>
                              <SelectItem value="technical">Technical</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="customizations.colorScheme"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Color Scheme</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select color scheme" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="blue">Blue Tone</SelectItem>
                              <SelectItem value="purple">Purple Tone</SelectItem>
                              <SelectItem value="red">Red Tone</SelectItem>
                              <SelectItem value="neutral">Neutral</SelectItem>
                              <SelectItem value="gradient">
                                Brand Gradient
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="customizations.accessory"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Accessories</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select accessories" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="glasses">Glasses</SelectItem>
                              <SelectItem value="earrings">Earrings</SelectItem>
                              <SelectItem value="necklace">Necklace</SelectItem>
                              <SelectItem value="hat">Hat</SelectItem>
                              <SelectItem value="none">None</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">Background & Lighting</h3>

                    <FormField
                      control={form.control}
                      name="customizations.background"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Background Style</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select background" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="studio">Studio</SelectItem>
                              <SelectItem value="gradient">
                                Gradient Background
                              </SelectItem>
                              <SelectItem value="tech">
                                Tech Environment
                              </SelectItem>
                              <SelectItem value="office">
                                Office Setting
                              </SelectItem>
                              <SelectItem value="abstract">
                                Abstract Grid
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="customizations.lighting"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Lighting</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select lighting" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="studio">
                                Studio Lighting
                              </SelectItem>
                              <SelectItem value="blue">Blue Neon</SelectItem>
                              <SelectItem value="purple">
                                Purple Backglow
                              </SelectItem>
                              <SelectItem value="warm">Warm Fill</SelectItem>
                              <SelectItem value="dramatic">
                                Dramatic Contrast
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="voice" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">Voice Selection</h3>

                    <FormField
                      control={form.control}
                      name="voiceId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Voice Type</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value || ''}
                            disabled={voicesLoading || elevenLabsVoices.length === 0}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue
                                  placeholder={
                                    voicesLoading
                                      ? 'Loading voices...'
                                      : elevenLabsVoices.length === 0
                                        ? 'No voices available'
                                        : 'Select voice'
                                  }
                                />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {elevenLabsVoices.map((v) => (
                                <SelectItem key={v.voice_id} value={v.voice_id}>
                                  {v.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            {voicesData?.configured === false
                              ? 'ElevenLabs is not configured on the server. Add ELEVENLABS_API_KEY to enable voices.'
                              : 'Voices are loaded from your ElevenLabs account.'}
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">Voice Settings</h3>

                    <FormField
                      control={form.control}
                      name="customizations.voiceStability"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex justify-between">
                            Stability
                            <span className="text-muted-foreground">
                              {field.value || 75}%
                            </span>
                          </FormLabel>
                          <FormControl>
                            <Slider
                              defaultValue={[field.value || 75]}
                              min={0}
                              max={100}
                              step={1}
                              onValueChange={(values) => {
                                field.onChange(values[0]);
                              }}
                            />
                          </FormControl>
                          <FormDescription>
                            Higher stability means less variation in voice
                          </FormDescription>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="customizations.voiceClarity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex justify-between">
                            Clarity
                            <span className="text-muted-foreground">
                              {field.value || 80}%
                            </span>
                          </FormLabel>
                          <FormControl>
                            <Slider
                              defaultValue={[field.value || 80]}
                              min={0}
                              max={100}
                              step={1}
                              onValueChange={(values) => {
                                field.onChange(values[0]);
                              }}
                            />
                          </FormControl>
                          <FormDescription>
                            Adjusts how clear and precise the voice sounds
                          </FormDescription>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="customizations.speakingRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex justify-between">
                            Speaking Rate
                            <span className="text-muted-foreground">
                              {field.value || 1}x
                            </span>
                          </FormLabel>
                          <FormControl>
                            <Slider
                              defaultValue={[field.value || 1]}
                              min={0.5}
                              max={2}
                              step={0.1}
                              onValueChange={(values) => {
                                field.onChange(values[0]);
                              }}
                            />
                          </FormControl>
                          <FormDescription>
                            Adjusts how fast or slow your avatar speaks
                          </FormDescription>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="behavior" className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Avatar Behavior</h3>

                  <FormField
                    control={form.control}
                    name="customizations.expressiveness"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex justify-between">
                          Expressiveness
                          <span className="text-muted-foreground">
                            {field.value || 70}%
                          </span>
                        </FormLabel>
                        <FormControl>
                          <Slider
                            defaultValue={[field.value || 70]}
                            min={0}
                            max={100}
                            step={1}
                            onValueChange={(values) => {
                              field.onChange(values[0]);
                            }}
                          />
                        </FormControl>
                        <FormDescription>
                          Controls how animated and expressive your avatar appears
                        </FormDescription>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="customizations.gestures"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Gesture Style</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select gesture style" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="subtle">
                              Subtle & Restrained
                            </SelectItem>
                            <SelectItem value="moderate">
                              Moderate & Natural
                            </SelectItem>
                            <SelectItem value="expressive">
                              Expressive & Animated
                            </SelectItem>
                            <SelectItem value="energetic">
                              Energetic & Dynamic
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          Defines how your avatar uses hand and body movements
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="customizations.emotionalRange"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Emotional Range</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select emotional range" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="neutral">
                              Neutral & Professional
                            </SelectItem>
                            <SelectItem value="warm">
                              Warm & Friendly
                            </SelectItem>
                            <SelectItem value="emotional">
                              Emotionally Dynamic
                            </SelectItem>
                            <SelectItem value="dramatic">
                              Dramatic & Intense
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          Defines the range of emotions your avatar can express
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Avatar Status</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                            <SelectItem value="training">In Training</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          Set your avatar's current status
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </TabsContent>

              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-800">
                <Button variant="outline" type="button">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="hero-gradient"
                  disabled={avatarMutation.isPending}
                >
                  {avatarMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {isEditMode ? "Updating..." : "Creating..."}
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      {isEditMode ? "Update Avatar" : "Create Avatar"}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </Tabs>
      </CardContent>
    </Card>
  );
}
