import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";

export interface AppUser {
  id: number;
  username: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  membership: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  replitId: string | null;
  preferences?: {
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
}

export function useCurrentUser() {
  const query = useQuery<AppUser | null>({
    queryKey: ["/api/auth/me"],
    retry: false,
    staleTime: 30_000,
  });

  return {
    user: query.data ?? null,
    isLoading: query.isLoading,
    isAuthenticated: !!query.data,
  };
}

export function useFirebaseUser() {
  const { user, isLoading } = useCurrentUser();
  return {
    firebaseUser: user ? { uid: user.replitId || String(user.id), email: user.email } : null,
    loading: isLoading,
  };
}

export function useRequireAuth() {
  const [, navigate] = useLocation();
  const { user, isLoading } = useCurrentUser();

  useEffect(() => {
    if (!isLoading && !user) {
      navigate("/auth");
    }
  }, [isLoading, user, navigate]);

  return { user, isLoading };
}

export async function getIdToken(): Promise<string | null> {
  return null;
}
