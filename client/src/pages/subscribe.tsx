import { useStripe, Elements, PaymentElement, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useEffect, useState } from 'react';
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Check, X, ShieldCheck } from 'lucide-react';

// Make sure to call `loadStripe` outside of a component's render to avoid
// recreating the `Stripe` object on every render.
if (!import.meta.env.VITE_STRIPE_PUBLIC_KEY) {
  throw new Error('Missing required Stripe key: VITE_STRIPE_PUBLIC_KEY');
}

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

const SubscribeForm = () => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [processing, setProcessing] = useState(false);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setProcessing(true);

    try {
      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/subscription-success`,
        },
      });

      if (error) {
        toast({
          variant: "destructive",
          title: "Subscription Failed",
          description: error.message,
        });
      } else {
        // Payment succeeded but we'll never reach here since we're redirected
        toast({
          title: "Subscription Successful",
          description: "You are now subscribed to the Pro Plan!",
        });
        navigate("/");
      }
    } catch (err) {
      console.error(err);
      toast({
        variant: "destructive",
        title: "Subscription Error",
        description: "An unexpected error occurred. Please try again.",
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="p-4 bg-background/30 rounded-md">
        <PaymentElement />
      </div>
      
      <Button 
        type="submit" 
        className="w-full hero-gradient" 
        disabled={!stripe || processing}
      >
        {processing ? (
          <>
            <Spinner className="mr-2" />
            Processing...
          </>
        ) : (
          "Start Subscription"
        )}
      </Button>
      
      <div className="text-center text-sm text-muted-foreground flex items-center justify-center">
        <ShieldCheck className="h-4 w-4 mr-1" />
        <span>Secure subscription managed by Stripe</span>
      </div>
    </form>
  );
};

const PLAN_CATALOG: Record<string, { name: string; price: number; billingPeriod: string; features: string[] }> = {
  basic: {
    name: "Basic",
    price: 9.99,
    billingPeriod: "month",
    features: ["3 AI avatars", "Up to a 4-hour daily stream", "Basic customization options", "720p streaming quality"],
  },
  pro: {
    name: "Pro Streamer",
    price: 29.99,
    billingPeriod: "month",
    features: [
      "10 AI avatars",
      "24/7 unlimited streaming",
      "Advanced avatar customization",
      "1080p streaming quality",
      "Custom RTMP endpoints",
      "Basic analytics",
    ],
  },
  enterprise: {
    name: "Enterprise",
    price: 99.99,
    billingPeriod: "month",
    features: [
      "Unlimited AI avatars",
      "Multi-channel streaming",
      "Premium avatar customization",
      "4K streaming quality",
      "API access",
      "Advanced analytics",
      "Priority support",
    ],
  },
};

export default function Subscribe() {
  const [clientSecret, setClientSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Read ?plan=basic|pro|enterprise from the URL
  const planId = (() => {
    if (typeof window === "undefined") return "pro";
    const p = new URLSearchParams(window.location.search).get("plan");
    return p && PLAN_CATALOG[p] ? p : "pro";
  })();
  const [planDetails] = useState(PLAN_CATALOG[planId]);

  useEffect(() => {
    // Create subscription as soon as the page loads
    const fetchSubscription = async () => {
      try {
        setLoading(true);
        const response = await apiRequest("POST", "/api/get-or-create-subscription", {
          planId,
        });
        
        const data = await response.json();
        
        if (data.error) {
          throw new Error(data.error.message || "Failed to initialize subscription");
        }
        
        setClientSecret(data.clientSecret);
      } catch (err) {
        console.error("Error creating subscription:", err);
        setError(err instanceof Error ? err.message : "Failed to initialize subscription. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchSubscription();
  }, []);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" aria-label="Loading"/>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center text-red-500">
              <X className="w-5 h-5 mr-2" />
              Subscription Error
            </CardTitle>
            <CardDescription>
              We encountered a problem initializing your subscription
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{error}</p>
          </CardContent>
          <CardFooter>
            <Button onClick={() => window.location.reload()} className="w-full">
              Try Again
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }
  
  // Make SURE to wrap the form in <Elements> which provides the stripe context.
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Subscribe to {planDetails.name}</CardTitle>
          <CardDescription>
            Complete your subscription to start using premium features
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-background/30 p-4 rounded-md space-y-3">
            <div className="flex justify-between">
              <span>{planDetails.name}</span>
              <span>${planDetails.price.toFixed(2)}/{planDetails.billingPeriod}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Tax</span>
              <span>$0.00</span>
            </div>
            <div className="border-t border-border pt-2 mt-2 flex justify-between font-bold">
              <span>Total Due Now</span>
              <span>${planDetails.price.toFixed(2)}</span>
            </div>
            <p className="text-xs text-muted-foreground text-center mt-2">
              You will be charged ${planDetails.price.toFixed(2)} every {planDetails.billingPeriod}. Cancel anytime.
            </p>
          </div>
          
          <div className="space-y-2">
            <h3 className="font-medium">Your subscription includes:</h3>
            <ul className="space-y-1">
              {planDetails.features.map((feature, index) => (
                <li key={index} className="flex items-start">
                  <Check className="h-4 w-4 text-green-500 mr-2 mt-0.5" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>
          
          {clientSecret && (
            <Elements stripe={stripePromise} options={{ clientSecret }}>
              <SubscribeForm />
            </Elements>
          )}
        </CardContent>
      </Card>
    </div>
  );
}