import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Calendar } from "@/components/ui/calendar";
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
import { format } from "date-fns";
import { CalendarIcon, ClockIcon, Plus, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

// Schema for the form
const showFormSchema = z.object({
  title: z.string().min(1, {
    message: "Title is required",
  }),
  description: z.string().optional(),
  scheduledStart: z.date({
    required_error: "Show start date and time is required",
  }),
  scheduledEnd: z.date({
    required_error: "Show end date and time is required",
  }),
  isRecurring: z.boolean().default(false),
  recurrencePattern: z.string().optional(),
  status: z.string().default("draft"),
  thumbnailUrl: z.string().optional(),
  avatarIds: z.array(z.number()).optional(),
});

type ShowFormValues = z.infer<typeof showFormSchema>;

interface ShowCreatorProps {
  userId: number;
  onSuccess?: () => void;
}

export default function ShowCreator({ userId, onSuccess }: ShowCreatorProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isSelectingAvatars, setIsSelectingAvatars] = useState(false);

  // Get user's avatars for selection
  const { data: avatars, isLoading: isLoadingAvatars } = useQuery({
    queryKey: [`/api/avatars/user/${userId}`],
    enabled: !!userId,
  });

  // Form definition
  const form = useForm<ShowFormValues>({
    resolver: zodResolver(showFormSchema),
    defaultValues: {
      title: "",
      description: "",
      isRecurring: false,
      status: "draft",
      avatarIds: [],
    },
  });

  // Create show mutation
  const createShowMutation = useMutation({
    mutationFn: (values: ShowFormValues) =>
      apiRequest("POST", "/api/shows", {
        ...values,
        userId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/shows/user/${userId}`] });
      toast({
        title: "Show Created",
        description: "Your show has been created successfully.",
      });
      if (onSuccess) onSuccess();
      form.reset();
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to create show. Please try again.",
      });
      console.error("Error creating show:", error);
    },
  });

  function onSubmit(values: ShowFormValues) {
    createShowMutation.mutate(values);
  }

  return (
    <Card className="bg-surface border-gray-800 shadow-lg">
      <CardContent className="pt-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Show Title</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter a catchy title for your show"
                      className="bg-background/50"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="What is your show about?"
                      className="bg-background/50 min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Describe your show to help viewers understand what to expect
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="scheduledStart"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Start Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={`pl-3 text-left font-normal ${
                              !field.value && "text-muted-foreground"
                            }`}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="scheduledEnd"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>End Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={`pl-3 text-left font-normal ${
                              !field.value && "text-muted-foreground"
                            }`}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="isRecurring"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border border-gray-700 p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Recurring Show</FormLabel>
                    <FormDescription>
                      Create a regular schedule for this show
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

            {form.watch("isRecurring") && (
              <FormField
                control={form.control}
                name="recurrencePattern"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Recurrence Pattern</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select recurrence pattern" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="biweekly">Bi-weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Show Status</FormLabel>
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
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                      <SelectItem value="ready">Ready to Stream</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="avatarIds"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel>Avatar Hosts</FormLabel>
                  <FormControl>
                    <div className="space-y-4">
                      <div className="flex flex-wrap gap-2">
                        {field.value?.map((avatarId, index) => {
                          const avatar = avatars?.find((a) => a.id === avatarId);
                          return avatar ? (
                            <div
                              key={avatar.id}
                              className="flex items-center bg-muted/30 rounded-full pl-1 pr-2 py-1"
                            >
                              <div className="w-8 h-8 rounded-full bg-hero overflow-hidden mr-2">
                                {avatar.imageUrl ? (
                                  <img
                                    src={avatar.imageUrl}
                                    alt={avatar.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-white">
                                    {avatar.name?.charAt(0).toUpperCase()}
                                  </div>
                                )}
                              </div>
                              <span className="text-sm">{avatar.name}</span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 ml-1"
                                onClick={() => {
                                  const newValues = [...field.value!];
                                  newValues.splice(index, 1);
                                  field.onChange(newValues);
                                }}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          ) : null;
                        })}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setIsSelectingAvatars(!isSelectingAvatars)}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Avatar Host
                      </Button>

                      {isSelectingAvatars && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3">
                          {isLoadingAvatars ? (
                            <div>Loading avatars...</div>
                          ) : avatars?.length ? (
                            avatars.map((avatar) => {
                              const isSelected = field.value?.includes(avatar.id);
                              return (
                                <div
                                  key={avatar.id}
                                  className={`p-3 rounded-lg cursor-pointer flex items-center transition-colors ${
                                    isSelected
                                      ? "bg-hero/20 border border-hero"
                                      : "bg-muted/30 hover:bg-muted/50"
                                  }`}
                                  onClick={() => {
                                    const currentIds = field.value || [];
                                    if (isSelected) {
                                      field.onChange(
                                        currentIds.filter((id) => id !== avatar.id)
                                      );
                                    } else {
                                      field.onChange([...currentIds, avatar.id]);
                                    }
                                  }}
                                >
                                  <div className="w-10 h-10 rounded-full bg-hero overflow-hidden mr-3">
                                    {avatar.imageUrl ? (
                                      <img
                                        src={avatar.imageUrl}
                                        alt={avatar.name}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center text-white">
                                        {avatar.name?.charAt(0).toUpperCase()}
                                      </div>
                                    )}
                                  </div>
                                  <div>
                                    <p className="font-medium text-sm">
                                      {avatar.name}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                      {avatar.personality || avatar.type}
                                    </p>
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <div className="col-span-full text-center p-4">
                              <p className="text-muted-foreground">
                                No avatars available. Create an avatar first.
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </FormControl>
                  <FormDescription>
                    Select the avatar hosts that will present this show
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end space-x-3">
              <Button variant="outline" type="button">
                Cancel
              </Button>
              <Button 
                type="submit" 
                className="hero-gradient"
                disabled={createShowMutation.isPending}
              >
                {createShowMutation.isPending ? "Creating..." : "Create Show"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
