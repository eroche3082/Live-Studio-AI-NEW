import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { Clock, UserCircle, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface MembershipSectionProps {
  userId?: number;
}

export default function MembershipSection({ userId }: MembershipSectionProps) {
  // Fetch the user's membership details from the authenticated /me endpoint
  const { data: user, isLoading } = useQuery<{ membership?: string; stripeSubscriptionId?: string | null }>({
    queryKey: ['/api/auth/me'],
    enabled: !!userId,
  });

  // Pull the real renewal/period-end from the Stripe subscription (if any).
  const { data: subData, isLoading: isSubLoading } = useQuery<{
    subscription: { currentPeriodEnd: number | null; cancelAtPeriodEnd: boolean; status: string } | null;
  }>({
    queryKey: ['/api/stripe/subscription'],
    enabled: !!userId,
  });
  const renewalDate = subData?.subscription?.currentPeriodEnd
    ? new Date(subData.subscription.currentPeriodEnd * 1000)
    : null;
  const cancelAtPeriodEnd = !!subData?.subscription?.cancelAtPeriodEnd;
  
  const getMembershipName = (membership?: string): string => {
    switch (membership) {
      case 'creator_basic':
        return 'CREATOR BASIC';
      case 'pro_streamer':
        return 'PRO STREAMER';
      case 'broadcast_empire':
        return 'BROADCAST EMPIRE';
      default:
        return 'FREE TIER';
    }
  };
  
  const getMembershipDescription = (membership?: string): string => {
    switch (membership) {
      case 'creator_basic':
        return '3 live shows/month, 1 avatar';
      case 'pro_streamer':
        return 'Unlimited shows with advanced features';
      case 'broadcast_empire':
        return 'Full automation with 24/7 live loops';
      default:
        return 'Limited features';
    }
  };
  
  const getMembershipFeatures = (membership?: string): { icon: JSX.Element, title: string, description: string }[] => {
    switch (membership) {
      case 'pro_streamer':
        return [
          {
            icon: <Clock className="h-5 w-5 text-white" />,
            title: 'Unlimited Shows',
            description: 'Create as many livestreams as you want'
          },
          {
            icon: <UserCircle className="h-5 w-5 text-white" />,
            title: 'AI Avatar Scripting',
            description: 'Full emotional range and customization'
          },
          {
            icon: <Upload className="h-5 w-5 text-white" />,
            title: 'Multi-Platform Streaming',
            description: 'Stream to YouTube, TikTok, and more'
          }
        ];
      case 'broadcast_empire':
        return [
          {
            icon: <Clock className="h-5 w-5 text-white" />,
            title: 'Full Automation',
            description: '24/7 live loops with scheduling'
          },
          {
            icon: <UserCircle className="h-5 w-5 text-white" />,
            title: 'Multiple Avatar Hosts',
            description: 'Avatar fusion & guest blending'
          },
          {
            icon: <Upload className="h-5 w-5 text-white" />,
            title: 'Premium Content Vault',
            description: 'NFT & exclusive content management'
          }
        ];
      default:
        return [
          {
            icon: <Clock className="h-5 w-5 text-white" />,
            title: 'Limited Shows',
            description: '3 live shows per month'
          },
          {
            icon: <UserCircle className="h-5 w-5 text-white" />,
            title: 'Basic Avatar',
            description: 'One avatar with basic customization'
          },
          {
            icon: <Upload className="h-5 w-5 text-white" />,
            title: 'Single Platform',
            description: 'Stream to one platform at a time'
          }
        ];
    }
  };
  
  // Format date for display
  const formatRenewalDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  return (
    <div className="bg-surface rounded-xl shadow-card overflow-hidden">
      <div className="p-4 border-b border-gray-800">
        <h3 className="text-white font-semibold">Your Membership</h3>
      </div>
      
      <div className="p-4">
        {isLoading ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <div className="bg-gradient-to-r from-hero to-heroEnd bg-opacity-10 rounded-xl p-4 relative overflow-hidden">
            <div className="grid-animation absolute inset-0 opacity-20"></div>
            
            <div className="relative">
              <div className="flex flex-col md:flex-row md:items-center justify-between">
                <div>
                  <span className="text-xs px-2 py-1 rounded-full bg-white bg-opacity-20 text-white">
                    {getMembershipName(user?.membership)}
                  </span>
                  <h4 className="text-white text-lg font-bold mt-2">
                    {getMembershipDescription(user?.membership)}
                  </h4>
                  <p className="text-[#D1D1D1] mt-1">
                    {isSubLoading
                      ? 'Loading subscription details...'
                      : renewalDate
                      ? `${cancelAtPeriodEnd ? 'Your subscription ends on' : 'Your subscription renews on'} ${formatRenewalDate(renewalDate)}`
                      : 'No active paid subscription'}
                  </p>
                </div>
                
                <div className="mt-4 md:mt-0">
                  <Link href="/monetization">
                    <Button className="px-4 py-2 text-sm bg-white text-hero font-medium rounded-full hover:bg-opacity-90 transition-colors">
                      Upgrade Plan
                    </Button>
                  </Link>
                </div>
              </div>
              
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                {getMembershipFeatures(user?.membership).map((feature, index) => (
                  <div key={index} className="bg-black bg-opacity-30 p-3 rounded-lg">
                    <div className="mb-2">{feature.icon}</div>
                    <h5 className="text-white text-sm font-medium">{feature.title}</h5>
                    <p className="text-[#D1D1D1] text-xs mt-1">{feature.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
