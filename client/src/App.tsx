import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import CreateShow from "@/pages/CreateShow";
import AvatarHosts from "@/pages/AvatarHosts";
import Streaming from "@/pages/Streaming";
import Monetization from "@/pages/Monetization";
import Settings from "@/pages/Settings";
import Auth from "@/pages/Auth";
import { useEffect, lazy, Suspense } from "react";
import { useFirebaseUser } from "@/hooks/useAuth";
import { OnboardingWrapper } from "@/components/onboarding/OnboardingWizard";
import { OnboardingButton } from "@/components/onboarding/OnboardingButton";

function Protected({ children }: { children: React.ReactNode }) {
  const [, navigate] = useLocation();
  const { firebaseUser, loading } = useFirebaseUser();
  useEffect(() => {
    if (!loading && !firebaseUser) navigate("/auth");
  }, [loading, firebaseUser, navigate]);
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Loading...
      </div>
    );
  }
  if (!firebaseUser) return null;
  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={Auth} />
      <Route path="/" >{() => <Protected><Home /></Protected>}</Route>
      <Route path="/create-show">{() => <Protected><CreateShow /></Protected>}</Route>
      <Route path="/avatar-hosts">{() => <Protected><AvatarHosts /></Protected>}</Route>
      <Route path="/streaming">{() => <Protected><Streaming /></Protected>}</Route>
      <Route path="/monetization">{() => <Protected><Monetization /></Protected>}</Route>
      <Route path="/settings">{() => <Protected><Settings /></Protected>}</Route>
      <Route path="/checkout">
        {() => {
          const LazyCheckout = lazy(() => import("@/pages/checkout"));
          return (
            <Suspense fallback={<div>Loading checkout...</div>}>
              <LazyCheckout />
            </Suspense>
          );
        }}
      </Route>
      <Route path="/subscribe">
        {() => {
          const LazySubscribe = lazy(() => import("@/pages/subscribe"));
          return (
            <Suspense fallback={<div>Loading subscribe...</div>}>
              <LazySubscribe />
            </Suspense>
          );
        }}
      </Route>
      <Route path="/subscription-success">
        {() => {
          const LazySubscriptionSuccess = lazy(() => import("@/pages/subscription-success"));
          return (
            <Suspense fallback={<div>Loading subscription success...</div>}>
              <LazySubscriptionSuccess />
            </Suspense>
          );
        }}
      </Route>
      <Route path="/ai-generation">
        {() => {
          const LazyAIGeneration = lazy(() => import("@/pages/AIGeneration"));
          return (
            <Suspense fallback={<div>Loading AI Generation...</div>}>
              <LazyAIGeneration />
            </Suspense>
          );
        }}
      </Route>
      <Route path="/avatar-studio">
        {() => {
          const LazyAvatarStudio = lazy(() => import("@/pages/AvatarStudio"));
          return (
            <Suspense fallback={<div>Loading Avatar Studio...</div>}>
              <LazyAvatarStudio />
            </Suspense>
          );
        }}
      </Route>
      <Route path="/verification">
        {() => {
          const LazyVerification = lazy(() => import("@/pages/Verification"));
          return (
            <Suspense fallback={<div>Loading Verification System...</div>}>
              <LazyVerification />
            </Suspense>
          );
        }}
      </Route>
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <OnboardingWrapper>
          <Router />
          <OnboardingButton />
        </OnboardingWrapper>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
