import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { onAuthStateChange, auth, isFirebaseConfigured } from "@/lib/firebase";
import type { User as FirebaseUser } from "firebase/auth";

export interface AppUser {
  id: number;
  username: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  membership: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  firebaseUid: string | null;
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

export function useFirebaseUser() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChange((u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  return { firebaseUser: user, loading };
}

export function useCurrentUser() {
  const { firebaseUser, loading: fbLoading } = useFirebaseUser();
  const query = useQuery<AppUser>({
    queryKey: ["/api/auth/me"],
    enabled: !!firebaseUser,
    retry: false,
  });
  return {
    user: query.data,
    isLoading: fbLoading || query.isLoading,
    isAuthenticated: !!firebaseUser && !!query.data,
    firebaseUser,
  };
}

export async function getIdToken(): Promise<string | null> {
  if (!isFirebaseConfigured) return null;
  const u = auth.currentUser;
  if (!u) return null;
  try {
    return await u.getIdToken();
  } catch {
    return null;
  }
}
