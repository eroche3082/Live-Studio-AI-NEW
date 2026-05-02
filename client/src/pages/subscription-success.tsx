import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, ChevronRight } from "lucide-react";
import { useLocation } from "wouter";
import { useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { apiRequest } from "@/lib/queryClient";

if (!import.meta.env.VITE_STRIPE_PUBLIC_KEY) {
  throw new Error('Missing required Stripe key: VITE_STRIPE_PUBLIC_KEY');
}

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

export default function SubscriptionSuccess() {
  const [, navigate] = useLocation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<any>(null);

  useEffect(() => {
    const verifyPayment = async () => {
      try {
        const stripe = await stripePromise;
        if (!stripe) {
          throw new Error("Failed to load Stripe");
        }

        // Get the client secret from the URL query params
        const url = new URL(window.location.href);
        const clientSecret = url.searchParams.get("payment_intent_client_secret");
        
        if (!clientSecret) {
          throw new Error("No payment intent client secret found");
        }

        // Retrieve the PaymentIntent
        const { paymentIntent } = await stripe.retrievePaymentIntent(clientSecret);
        
        if (!paymentIntent) {
          throw new Error("Payment intent not found");
        }

        if (paymentIntent.status === "succeeded") {
          // Update user subscription on your backend
          const response = await apiRequest("POST", "/api/confirm-subscription", {
            paymentIntentId: paymentIntent.id
          });
          
          const data = await response.json();
          setSubscription(data);
        } else {
          throw new Error(`Payment status: ${paymentIntent.status}`);
        }
      } catch (err) {
        console.error("Error verifying payment:", err);
        setError(err instanceof Error ? err.message : "Failed to verify your subscription");
      } finally {
        setLoading(false);
      }
    };

    verifyPayment();
  }, []);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" aria-label="Loading"/>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          {error ? (
            <>
              <CardTitle className="text-yellow-500">Verification Pending</CardTitle>
              <CardDescription>
                We're still processing your subscription
              </CardDescription>
            </>
          ) : (
            <>
              <CardTitle className="text-green-500 flex items-center">
                <Check className="w-5 h-5 mr-2" />
                Subscription Successful!
              </CardTitle>
              <CardDescription>
                Your Pro Streamer subscription is now active
              </CardDescription>
            </>
          )}
        </CardHeader>
        
        <CardContent className="space-y-6">
          {error ? (
            <div className="p-4 bg-yellow-500/10 rounded-md border border-yellow-500/50">
              <p className="text-sm">
                We encountered a technical issue while verifying your payment. Don't worry - if your payment was successful, your subscription will be activated shortly. You can check your subscription status in your account settings.
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Error details: {error}
              </p>
            </div>
          ) : (
            <>
              <div className="p-4 bg-green-500/10 rounded-md border border-green-500/50">
                <p className="text-sm">
                  Thank you for subscribing to the Pro Streamer plan! Your subscription is now active and all premium features have been unlocked.
                </p>
              </div>
              
              <div className="space-y-3">
                <h3 className="font-medium">Your subscription includes:</h3>
                <ul className="space-y-2">
                  <li className="flex items-start">
                    <Check className="h-4 w-4 text-green-500 mr-2 mt-0.5" />
                    <span>10 AI avatars</span>
                  </li>
                  <li className="flex items-start">
                    <Check className="h-4 w-4 text-green-500 mr-2 mt-0.5" />
                    <span>24/7 unlimited streaming</span>
                  </li>
                  <li className="flex items-start">
                    <Check className="h-4 w-4 text-green-500 mr-2 mt-0.5" />
                    <span>Advanced avatar customization</span>
                  </li>
                  <li className="flex items-start">
                    <Check className="h-4 w-4 text-green-500 mr-2 mt-0.5" />
                    <span>1080p streaming quality</span>
                  </li>
                  <li className="flex items-start">
                    <Check className="h-4 w-4 text-green-500 mr-2 mt-0.5" />
                    <span>Custom RTMP endpoints</span>
                  </li>
                  <li className="flex items-start">
                    <Check className="h-4 w-4 text-green-500 mr-2 mt-0.5" />
                    <span>Basic analytics</span>
                  </li>
                </ul>
              </div>
            </>
          )}
        </CardContent>
        
        <CardFooter className="flex flex-col space-y-2">
          <Button 
            onClick={() => navigate("/")} 
            className="w-full hero-gradient"
          >
            Go to Dashboard
          </Button>
          <Button 
            onClick={() => navigate("/avatar-hosts")} 
            variant="outline" 
            className="w-full"
          >
            Create Your First Avatar
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}