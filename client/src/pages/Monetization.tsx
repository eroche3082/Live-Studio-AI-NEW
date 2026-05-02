import MainLayout from "@/components/layout/MainLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  DollarSign,
  CreditCard,
  TrendingUp,
  Users,
  Gift,
  ArrowUpRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type SubscriptionPlan = {
  id: string;
  name: string;
  price: number;
  currency: string;
  interval: string;
  stripePriceId: string | null;
  recommended: boolean;
  features: string[];
};

type PlansResponse = {
  plans: SubscriptionPlan[];
  stripeConfigured: boolean;
};

export default function Monetization() {
  const [, navigate] = useLocation();
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const membership = user?.membership || "creator_basic";
  const layoutUser = user
    ? {
        displayName: user.displayName || user.username,
        membership: user.membership,
        avatarUrl: user.avatarUrl || undefined,
      }
    : undefined;

  const { data: plansData, isLoading: plansLoading } = useQuery<PlansResponse>({
    queryKey: ["/api/stripe/plans"],
  });
  const subscriptionPlans = plansData?.plans || [];
  const stripeConfigured = plansData?.stripeConfigured ?? false;

  const portalMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/stripe/portal", {});
      return res.json();
    },
    onSuccess: (data: any) => {
      if (data?.url) window.location.href = data.url;
    },
    onError: (err: any) => {
      toast({
        title: "No se pudo abrir el portal de Stripe",
        description: err?.message || "Verifica que Stripe esté configurado en el servidor.",
        variant: "destructive",
      });
    },
  });

  const handleSubscribe = (planId: string) => {
    navigate(`/subscribe?plan=${encodeURIComponent(planId)}`);
  };

  const isFreeOrBasic = membership === "free_tier" || membership === "creator_basic";
  
  return (
    <MainLayout user={layoutUser}>
      {/* Page Header */}
      <header className="bg-surface border-b border-gray-800 p-4 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Monetization & Plans</h1>
            <p className="text-[#D1D1D1] mt-1">Manage your subscriptions and earnings</p>
          </div>
        </div>
      </header>
      
      <main className="flex-1 p-4 md:p-6">
        <Tabs defaultValue="plans" className="w-full space-y-6">
          <TabsList className="bg-muted">
            <TabsTrigger value="plans">
              <CreditCard className="h-4 w-4 mr-2" />
              Subscription Plans
            </TabsTrigger>
            <TabsTrigger value="earnings">
              <DollarSign className="h-4 w-4 mr-2" />
              Earnings
            </TabsTrigger>
            <TabsTrigger value="analytics">
              <TrendingUp className="h-4 w-4 mr-2" />
              Revenue Analytics
            </TabsTrigger>
            <TabsTrigger value="audience">
              <Users className="h-4 w-4 mr-2" />
              Audience
            </TabsTrigger>
          </TabsList>
          
          {/* Subscription Plans Tab */}
          <TabsContent value="plans" className="space-y-6">
            {!stripeConfigured && !plansLoading && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 text-sm">
                <p className="font-medium text-yellow-500">Stripe no configurado</p>
                <p className="text-muted-foreground mt-1">
                  Los planes se muestran como referencia. Para procesar pagos reales, configura
                  STRIPE_SECRET_KEY y los IDs de precio en las variables de entorno.
                </p>
              </div>
            )}
            {plansLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" /> Cargando planes...
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {subscriptionPlans.map((plan) => (
                <Card 
                  key={plan.id} 
                  className={`flex flex-col ${plan.recommended ? 'border-hero' : 'border-gray-800'}`}
                >
                  {plan.recommended && (
                    <div className="bg-hero text-white text-center py-1 text-sm font-medium">
                      Recommended
                    </div>
                  )}
                  <CardHeader>
                    <CardTitle>{plan.name}</CardTitle>
                    <CardDescription>
                      <div className="flex items-baseline mt-2">
                        <span className="text-2xl font-bold">${plan.price}</span>
                        <span className="text-muted-foreground ml-1">/month</span>
                      </div>
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <ul className="space-y-2">
                      {plan.features.map((feature, index) => (
                        <li key={index} className="flex items-start">
                          <CheckCircle2 className="h-5 w-5 text-green-500 mr-2 shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  <CardFooter>
                    <Button
                      className={plan.recommended ? "hero-gradient w-full" : "w-full"}
                      variant={plan.recommended ? "default" : "outline"}
                      onClick={() => handleSubscribe(plan.id)}
                      disabled={membership === plan.id}
                    >
                      {membership === plan.id ? "Current Plan" : isFreeOrBasic ? "Subscribe" : "Change Plan"}
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Current Subscription</CardTitle>
                <CardDescription>
                  Details about your current plan
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {membership === "free_tier" ? (
                    <div className="bg-muted p-4 rounded-lg">
                      <p className="font-medium">Free Tier</p>
                      <p className="text-sm text-muted-foreground">
                        You are currently on the free tier with limited features.
                        Upgrade to a paid plan to unlock more capabilities.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-gradient-to-br from-hero to-heroEnd p-4 rounded-lg">
                      <p className="text-white font-bold">
                        Current Plan: {membership.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                      </p>
                      <p className="text-white/80 text-sm">
                        Billing details are managed in the Stripe customer portal.
                      </p>
                    </div>
                  )}

                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">Payment Method</p>
                      <p className="text-sm text-muted-foreground">
                        Manage your card and billing details in the Stripe customer portal.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => portalMutation.mutate()}
                      disabled={portalMutation.isPending || !stripeConfigured}
                    >
                      {portalMutation.isPending ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <CreditCard className="h-4 w-4 mr-2" />
                      )}
                      {isFreeOrBasic ? "Add Payment Method" : "Manage Billing"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Earnings Tab */}
          <TabsContent value="earnings" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="bg-surface border-gray-800">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-muted-foreground">Total Earnings</p>
                    <DollarSign className="h-5 w-5 text-primary" />
                  </div>
                  <p className="text-2xl font-bold">$0.00</p>
                </CardContent>
              </Card>

              <Card className="bg-surface border-gray-800">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-muted-foreground">This Month</p>
                    <Calendar className="h-5 w-5 text-secondary" />
                  </div>
                  <p className="text-2xl font-bold">$0.00</p>
                </CardContent>
              </Card>

              <Card className="bg-surface border-gray-800">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-muted-foreground">Pending Payout</p>
                    <ArrowUpRight className="h-5 w-5 text-accent" />
                  </div>
                  <p className="text-2xl font-bold">$0.00</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Payouts</CardTitle>
                <CardDescription>
                  Connect a payout account to receive your earnings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Próximamente: integración con Stripe Connect para gestionar cuentas bancarias y ver el
                  historial de pagos.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Revenue Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Revenue Overview</CardTitle>
                <CardDescription>
                  Track your revenue streams and growth
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="aspect-video bg-background/50 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <BarChart3 className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
                    <h4 className="text-lg font-medium mb-1">Analytics Available</h4>
                    <p className="text-muted-foreground mb-4 max-w-md mx-auto">
                      Enable the Pro plan or higher to view detailed revenue analytics
                    </p>
                    {isFreeOrBasic && (
                      <Button
                        className="hero-gradient"
                        onClick={() => handleSubscribe("pro_streamer")}
                      >
                        Upgrade Plan
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Revenue Sources</CardTitle>
                  <CardDescription>
                    Breakdown of your income streams
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <p className="text-sm font-medium">Subscriptions</p>
                        <p className="text-sm">65%</p>
                      </div>
                      <div className="w-full bg-background/50 rounded-full h-2">
                        <div className="bg-hero h-2 rounded-full" style={{ width: "65%" }}></div>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <p className="text-sm font-medium">Virtual Gifts</p>
                        <p className="text-sm">25%</p>
                      </div>
                      <div className="w-full bg-background/50 rounded-full h-2">
                        <div className="bg-accent h-2 rounded-full" style={{ width: "25%" }}></div>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <p className="text-sm font-medium">Sponsorships</p>
                        <p className="text-sm">10%</p>
                      </div>
                      <div className="w-full bg-background/50 rounded-full h-2">
                        <div className="bg-secondary h-2 rounded-full" style={{ width: "10%" }}></div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Growth Metrics</CardTitle>
                  <CardDescription>
                    Your revenue growth over time
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-3 bg-background/50 rounded-lg">
                      <div>
                        <p className="font-medium">Monthly Growth</p>
                        <p className="text-sm text-muted-foreground">
                          Apr 2025 vs Mar 2025
                        </p>
                      </div>
                      <div className="text-green-500 font-medium flex items-center">
                        <ArrowUpRight className="h-4 w-4 mr-1" />
                        +12.5%
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center p-3 bg-background/50 rounded-lg">
                      <div>
                        <p className="font-medium">New Subscribers</p>
                        <p className="text-sm text-muted-foreground">
                          This month
                        </p>
                      </div>
                      <div className="font-medium">
                        24
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center p-3 bg-background/50 rounded-lg">
                      <div>
                        <p className="font-medium">Avg. Revenue Per User</p>
                        <p className="text-sm text-muted-foreground">
                          This month
                        </p>
                      </div>
                      <div className="font-medium">
                        $18.75
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          {/* Audience Tab */}
          <TabsContent value="audience" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Audience Growth</CardTitle>
                <CardDescription>
                  Track your audience growth and engagement
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="aspect-video bg-background/50 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <Users className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
                    <h4 className="text-lg font-medium mb-1">Audience Analytics Available</h4>
                    <p className="text-muted-foreground mb-4 max-w-md mx-auto">
                      Enable the Pro plan or higher to view detailed audience analytics
                    </p>
                    {isFreeOrBasic && (
                      <Button
                        className="hero-gradient"
                        onClick={() => handleSubscribe("pro_streamer")}
                      >
                        Upgrade Plan
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Virtual Gifts & Donations</CardTitle>
                <CardDescription>
                  Configure and manage virtual gift options
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="giftEnabled">Enable Virtual Gifts</Label>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="giftEnabled"
                        className="toggle toggle-primary"
                        defaultChecked={true}
                      />
                      <span className="ml-2 text-sm text-muted-foreground">
                        Allow viewers to send virtual gifts during streams
                      </span>
                    </div>
                  </div>
                  
                  <Separator />
                  
                  <div className="space-y-4">
                    <Label>Gift Options</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="p-4 bg-background/50 rounded-lg text-center">
                        <Gift className="h-10 w-10 mx-auto text-hero mb-2" />
                        <p className="font-medium">Star</p>
                        <p className="text-sm text-muted-foreground">$1.00</p>
                      </div>
                      
                      <div className="p-4 bg-background/50 rounded-lg text-center">
                        <Gift className="h-10 w-10 mx-auto text-secondary mb-2" />
                        <p className="font-medium">Heart</p>
                        <p className="text-sm text-muted-foreground">$5.00</p>
                      </div>
                      
                      <div className="p-4 bg-background/50 rounded-lg text-center">
                        <Gift className="h-10 w-10 mx-auto text-accent mb-2" />
                        <p className="font-medium">Diamond</p>
                        <p className="text-sm text-muted-foreground">$10.00</p>
                      </div>
                      
                      <div className="p-4 bg-background/50 rounded-lg text-center">
                        <Gift className="h-10 w-10 mx-auto text-primary mb-2" />
                        <p className="font-medium">Crown</p>
                        <p className="text-sm text-muted-foreground">$50.00</p>
                      </div>
                    </div>
                  </div>
                  
                  <Separator />
                  
                  <div className="space-y-2">
                    <Label htmlFor="customMessage">Custom Thank You Message</Label>
                    <Input
                      id="customMessage"
                      placeholder="Thank you for the gift! Your support means so much!"
                      defaultValue=""
                    />
                    <p className="text-xs text-muted-foreground">
                      This message will be displayed when someone sends a gift
                    </p>
                  </div>
                  
                  <Button className="hero-gradient" disabled>
                    Save Gift Settings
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