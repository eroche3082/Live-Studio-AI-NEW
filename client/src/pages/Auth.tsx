import { useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrentUser } from "@/hooks/useAuth";

export default function Auth() {
  const [, navigate] = useLocation();
  const { user, isLoading } = useCurrentUser();

  useEffect(() => {
    if (!isLoading && user) navigate("/");
  }, [isLoading, user, navigate]);

  const handleLogin = () => {
    window.location.href = "/api/auth/login";
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold tracking-tight mb-2 app-text-gradient">
            Live Studio AI
          </h1>
          <p className="text-muted-foreground">
            Your 24/7 AI broadcasting solution
          </p>
        </div>

        <Card className="w-full">
          <CardHeader>
            <CardTitle>Welcome</CardTitle>
            <CardDescription>
              Sign in to access your AI broadcasting studio
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              className="w-full glow-button"
              onClick={handleLogin}
              disabled={isLoading}
            >
              Log in
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
