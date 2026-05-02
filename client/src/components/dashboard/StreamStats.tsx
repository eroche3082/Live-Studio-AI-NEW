import { useState, useEffect } from 'react';
import { Activity } from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';

interface StreamStatsProps {
  streamId?: number;
}

interface AnalyticsResponse {
  peakViewers?: number;
  avgWatchTime?: number;
  engagementRate?: number;
  newSubscribers?: number;
  viewerData?: { time: string; viewers: number }[];
}

export default function StreamStats({ streamId }: StreamStatsProps) {
  const [viewerData, setViewerData] = useState<{ time: string; viewers: number }[]>([]);

  // Fetch analytics data for the stream
  const { data: analytics, isLoading } = useQuery<AnalyticsResponse>({
    queryKey: streamId ? [`/api/analytics/stream/${streamId}`] : ['no-analytics'],
    enabled: !!streamId,
  });
  
  // Process viewer data for chart
  useEffect(() => {
    setViewerData(Array.isArray(analytics?.viewerData) ? analytics.viewerData : []);
  }, [analytics]);

  const hasData = !!analytics && (
    (analytics.peakViewers ?? 0) > 0 ||
    (analytics.avgWatchTime ?? 0) > 0 ||
    (analytics.engagementRate ?? 0) > 0 ||
    (analytics.newSubscribers ?? 0) > 0
  );
  
  // Format data for display
  const formatNumber = (value: number): string => {
    return value.toLocaleString();
  };
  
  const formatTime = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}:${mins.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-surface rounded-xl shadow-card overflow-hidden">
      <div className="p-4 border-b border-gray-800">
        <h3 className="text-white font-semibold">Live Analytics</h3>
      </div>
      
      <div className="p-4 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          {isLoading ? (
            <>
              <Skeleton className="h-24 w-full bg-gray-800 bg-opacity-40 rounded-lg" />
              <Skeleton className="h-24 w-full bg-gray-800 bg-opacity-40 rounded-lg" />
              <Skeleton className="h-24 w-full bg-gray-800 bg-opacity-40 rounded-lg" />
              <Skeleton className="h-24 w-full bg-gray-800 bg-opacity-40 rounded-lg" />
            </>
          ) : (
            <>
              <div className="p-3 bg-gray-800 bg-opacity-40 rounded-lg">
                <p className="text-[#D1D1D1] text-xs mb-1">Peak Viewers</p>
                <p className="text-white text-xl font-bold">{formatNumber(analytics?.peakViewers ?? 0)}</p>
              </div>
              <div className="p-3 bg-gray-800 bg-opacity-40 rounded-lg">
                <p className="text-[#D1D1D1] text-xs mb-1">Avg. Watch Time</p>
                <p className="text-white text-xl font-bold">{formatTime(analytics?.avgWatchTime ?? 0)}</p>
              </div>
              <div className="p-3 bg-gray-800 bg-opacity-40 rounded-lg">
                <p className="text-[#D1D1D1] text-xs mb-1">Engagement Rate</p>
                <p className="text-white text-xl font-bold">{(analytics?.engagementRate ?? 0).toFixed(1)}%</p>
              </div>
              <div className="p-3 bg-gray-800 bg-opacity-40 rounded-lg">
                <p className="text-[#D1D1D1] text-xs mb-1">New Subscribers</p>
                <p className="text-white text-xl font-bold">+{formatNumber(analytics?.newSubscribers ?? 0)}</p>
              </div>
            </>
          )}
        </div>
        
        <div className="h-48 relative bg-gray-800 bg-opacity-20 rounded-lg p-2">
          {isLoading ? (
            <Skeleton className="h-full w-full rounded-lg" />
          ) : viewerData.length === 0 ? (
            <div className="h-full w-full flex items-center justify-center text-sm text-[#D1D1D1]">
              No analytics data yet
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={viewerData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(142, 45, 226, 0.1)" />
                <XAxis 
                  dataKey="time" 
                  stroke="#D1D1D1" 
                  tick={{ fill: '#D1D1D1', fontSize: 10 }}
                />
                <YAxis 
                  stroke="#D1D1D1" 
                  tick={{ fill: '#D1D1D1', fontSize: 10 }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#151515', 
                    borderColor: '#333', 
                    color: '#FFF' 
                  }}
                  labelStyle={{ color: '#FFF' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="viewers" 
                  stroke="#8E2DE2" 
                  strokeWidth={2}
                  dot={{ fill: '#8E2DE2', r: 4 }}
                  activeDot={{ fill: '#D100FF', r: 6, stroke: '#FFF', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
        
        {hasData && (
          <div className="p-3 bg-gradient-to-r from-hero to-heroEnd bg-opacity-20 rounded-lg">
            <div className="flex items-center">
              <div className="p-2 bg-white bg-opacity-20 rounded-full mr-3">
                <Activity className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-white text-sm font-medium">Live engagement</p>
                <p className="text-[#D1D1D1] text-xs">
                  Updated as new viewer events arrive
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
