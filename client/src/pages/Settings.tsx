import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import MainLayout from "@/components/layout/MainLayout";
import { useCurrentUser } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatMembership } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

import { useLocation } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  User,
  Shield,
  Bell,
  CreditCard,
  Mail,
  BellRing,
  AtSign,
  Volume2,
  AlertTriangle,
} from "lucide-react";

export default function Settings() {
  const { user } = useCurrentUser();
  const userId = user?.id ?? 0;
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const layoutUser = user
    ? {
        displayName: user.displayName || user.username,
        membership: user.membership,
        avatarUrl: user.avatarUrl || undefined,
      }
    : undefined;
  const displayName = user?.displayName || user?.username || "";

  const [profileForm, setProfileForm] = useState({
    displayName,
    username: user?.username || "",
    email: user?.email || "",
  });
  const [deleting, setDeleting] = useState(false);
  const [openingPortal, setOpeningPortal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const prefs = (user?.preferences || {}) as {
    privacy?: {
      publicProfile?: boolean;
      showActivityStatus?: boolean;
      allowAnalyticsTracking?: boolean;
    };
    notifications?: {
      streamReminders?: boolean;
      newSubscribers?: boolean;
      streamComments?: boolean;
      productUpdates?: boolean;
    };
  };

  const updatePreference = async (
    section: 'privacy' | 'notifications',
    key: string,
    value: boolean,
  ) => {
    if (!userId) return;
    try {
      await apiRequest('PATCH', `/api/users/${userId}/preferences`, {
        [section]: { [key]: value },
      });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Could not save preference',
        description: err?.message || 'Please try again.',
      });
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !userId) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({ variant: 'destructive', title: 'File too large', description: 'Maximum 5 MB.' });
      return;
    }
    try {
      setUploadingAvatar(true);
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
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      toast({ title: 'Profile picture updated' });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Could not upload picture',
        description: err?.message || 'Please try again.',
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!userId || !user?.avatarUrl) return;
    try {
      await apiRequest('PATCH', `/api/users/${userId}`, { avatarUrl: '' });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      toast({ title: 'Profile picture removed' });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Could not remove picture',
        description: err?.message || 'Please try again.',
      });
    }
  };

  const handleOpenStripePortal = async () => {
    try {
      setOpeningPortal(true);
      const res = await apiRequest('POST', '/api/stripe/portal', {});
      const data = await res.json();
      if (data?.url) window.location.assign(data.url);
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Could not open billing portal',
        description: err?.message || 'Please try again.',
      });
    } finally {
      setOpeningPortal(false);
    }
  };

  // Keep local form in sync if the user data loads after the first render.
  useEffect(() => {
    if (user) {
      setProfileForm({
        displayName: user.displayName || user.username || "",
        username: user.username || "",
        email: user.email || "",
      });
    }
  }, [user?.id]);

  const saveProfileMutation = useMutation({
    mutationFn: async (values: typeof profileForm) => {
      if (!userId) throw new Error("Not signed in");
      const res = await apiRequest("PATCH", `/api/users/${userId}`, values);
      return res.json();
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({ title: "Profile updated", description: "Your changes have been saved." });
    },
    onError: (err: any) => {
      toast({
        variant: "destructive",
        title: "Could not save",
        description: err?.message || "Please try again.",
      });
    },
  });

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    saveProfileMutation.mutate(profileForm);
  };

  const handleDeleteAccount = async () => {
    if (!userId) return;
    if (!window.confirm("This will permanently delete your account. Continue?")) return;
    try {
      setDeleting(true);
      await apiRequest("DELETE", `/api/users/${userId}`);
      queryClient.clear();
      window.location.href = "/api/auth/logout";
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Could not delete account",
        description: err?.message || "Please try again.",
      });
    } finally {
      setDeleting(false);
    }
  };
  
  return (
    <MainLayout user={layoutUser}>
      {/* Page Header */}
      <header className="bg-surface border-b border-gray-800 p-4 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Settings</h1>
            <p className="text-[#D1D1D1] mt-1">Manage your account and preferences</p>
          </div>
        </div>
      </header>
      
      <main className="flex-1 p-4 md:p-6">
        <Tabs defaultValue="account" className="w-full space-y-6">
          <TabsList className="bg-muted">
            <TabsTrigger value="account">
              <User className="h-4 w-4 mr-2" />
              Account
            </TabsTrigger>
            <TabsTrigger value="security">
              <Shield className="h-4 w-4 mr-2" />
              Security
            </TabsTrigger>
            <TabsTrigger value="notifications">
              <Bell className="h-4 w-4 mr-2" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="billing">
              <CreditCard className="h-4 w-4 mr-2" />
              Billing
            </TabsTrigger>
          </TabsList>
          
          {/* Account Tab */}
          <TabsContent value="account" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>
                  Update your account details and personal information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="displayName">Display Name</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="displayName"
                        className="pl-10"
                        value={profileForm.displayName}
                        onChange={(e) => setProfileForm((p) => ({ ...p, displayName: e.target.value }))}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="username">Username</Label>
                    <div className="relative">
                      <AtSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="username"
                        className="pl-10"
                        value={profileForm.username}
                        onChange={(e) => setProfileForm((p) => ({ ...p, username: e.target.value }))}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        className="pl-10"
                        value={profileForm.email}
                        onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Profile Picture</Label>
                    <div className="flex items-center space-x-4">
                      {user?.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt={displayName}
                          className="w-16 h-16 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-hero to-heroEnd flex items-center justify-center">
                          <span className="text-white text-2xl font-bold">
                            {(displayName || "U").charAt(0)}
                          </span>
                        </div>
                      )}
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="hidden"
                        onChange={handleAvatarChange}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingAvatar || !userId}
                      >
                        {uploadingAvatar ? "Uploading..." : "Change"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleRemoveAvatar}
                        disabled={uploadingAvatar || !user?.avatarUrl}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                  
                  <div className="pt-4">
                    <Button
                      type="submit"
                      className="hero-gradient"
                      disabled={saveProfileMutation.isPending}
                    >
                      {saveProfileMutation.isPending ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Privacy Settings</CardTitle>
                <CardDescription>
                  Control your privacy preferences
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">Public Profile</Label>
                      <p className="text-sm text-muted-foreground">
                        Allow your profile to appear in search results
                      </p>
                    </div>
                    <Switch
                      checked={!!prefs.privacy?.publicProfile}
                      onCheckedChange={(v) => updatePreference('privacy', 'publicProfile', v)}
                      disabled={!userId}
                    />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">Show Activity Status</Label>
                      <p className="text-sm text-muted-foreground">
                        Show when you're active on the platform
                      </p>
                    </div>
                    <Switch
                      checked={!!prefs.privacy?.showActivityStatus}
                      onCheckedChange={(v) => updatePreference('privacy', 'showActivityStatus', v)}
                      disabled={!userId}
                    />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">Allow Analytics Tracking</Label>
                      <p className="text-sm text-muted-foreground">
                        Help improve the product with anonymous usage data
                      </p>
                    </div>
                    <Switch
                      checked={!!prefs.privacy?.allowAnalyticsTracking}
                      onCheckedChange={(v) => updatePreference('privacy', 'allowAnalyticsTracking', v)}
                      disabled={!userId}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="border-red-800">
              <CardHeader>
                <CardTitle className="text-red-500">Danger Zone</CardTitle>
                <CardDescription>
                  Irreversible account actions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">Delete Account</Label>
                      <p className="text-sm text-muted-foreground">
                        Permanently delete your account and all associated data
                      </p>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={handleDeleteAccount}
                      disabled={deleting}
                    >
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      {deleting ? "Deleting..." : "Delete Account"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Security Tab */}
          <TabsContent value="security" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Sign-in & Password</CardTitle>
                <CardDescription>
                  Authentication is handled by your Replit account
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    To change your password, enable two-factor authentication, or manage active
                    sessions, open your Replit account settings. Live Studio AI signs you in via
                    Replit and does not store a separate password.
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => window.open("https://replit.com/account", "_blank", "noopener")}
                  >
                    Open Replit Account Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>
                  Control how and when you receive notifications
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">Stream Reminders</Label>
                      <p className="text-sm text-muted-foreground">
                        Email reminders before your scheduled streams
                      </p>
                    </div>
                    <Switch
                      checked={!!prefs.notifications?.streamReminders}
                      onCheckedChange={(v) => updatePreference('notifications', 'streamReminders', v)}
                      disabled={!userId}
                    />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5 flex items-center gap-3">
                      <BellRing className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <Label className="text-base">New Subscribers</Label>
                        <p className="text-sm text-muted-foreground">
                          Get notified when someone subscribes to you
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={!!prefs.notifications?.newSubscribers}
                      onCheckedChange={(v) => updatePreference('notifications', 'newSubscribers', v)}
                      disabled={!userId}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5 flex items-center gap-3">
                      <Mail className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <Label className="text-base">Stream Comments</Label>
                        <p className="text-sm text-muted-foreground">
                          Notify me about new comments on my streams
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={!!prefs.notifications?.streamComments}
                      onCheckedChange={(v) => updatePreference('notifications', 'streamComments', v)}
                      disabled={!userId}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5 flex items-center gap-3">
                      <Volume2 className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <Label className="text-base">Product Updates</Label>
                        <p className="text-sm text-muted-foreground">
                          New features, improvements, and announcements
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={!!prefs.notifications?.productUpdates}
                      onCheckedChange={(v) => updatePreference('notifications', 'productUpdates', v)}
                      disabled={!userId}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Billing Tab */}
          <TabsContent value="billing" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Subscription Plan</CardTitle>
                <CardDescription>
                  Manage your subscription and billing details
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="bg-gradient-to-br from-hero to-heroEnd p-4 rounded-lg">
                    <p className="text-white font-bold">
                      Current Plan: {formatMembership(user?.membership)}
                    </p>
                    <p className="text-white/80 text-sm">
                      {user?.stripeSubscriptionId
                        ? "Manage billing details in the customer portal."
                        : "You don't have an active paid subscription yet."}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 pt-4">
                    <Button variant="outline" onClick={() => navigate("/monetization")}>View Plans</Button>
                    <Button onClick={handleOpenStripePortal} disabled={openingPortal}>
                      {openingPortal ? "Opening..." : "Manage Subscription"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payment Methods & Invoices</CardTitle>
                <CardDescription>
                  Cards and billing history are managed in the Stripe customer portal
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Open the secure Stripe portal to update payment methods, download invoices, and
                    cancel or change your subscription.
                  </p>
                  <Button variant="outline" onClick={handleOpenStripePortal} disabled={openingPortal}>
                    {openingPortal ? "Opening..." : "Open Stripe Portal"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </MainLayout>
  );
}