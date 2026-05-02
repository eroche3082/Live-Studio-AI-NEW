import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { formatMembership } from '@/lib/utils';
import {
  LayoutDashboard,
  Video,
  UserCircle,
  Cast,
  CircleDollarSign,
  Settings,
  ChevronRight
} from 'lucide-react';
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger 
} from "@/components/ui/tooltip";

interface SidebarProps {
  user?: {
    displayName: string;
    membership: string;
    avatarUrl?: string;
  };
}

export default function Sidebar({ user }: SidebarProps) {
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  // Navigation items
  const navItems = [
    { 
      path: '/', 
      name: 'Home', 
      icon: <LayoutDashboard className="h-5 w-5" /> 
    },
    { 
      path: '/create-show', 
      name: 'Create a Show', 
      icon: <Video className="h-5 w-5" /> 
    },
    { 
      path: '/avatar-hosts', 
      name: 'Avatar Hosts', 
      icon: <UserCircle className="h-5 w-5" /> 
    },
    { 
      path: '/streaming', 
      name: 'Streaming', 
      icon: <Cast className="h-5 w-5" /> 
    },
    { 
      path: '/monetization', 
      name: 'Monetization', 
      icon: <CircleDollarSign className="h-5 w-5" /> 
    },
    { 
      path: '/settings', 
      name: 'Settings', 
      icon: <Settings className="h-5 w-5" /> 
    }
  ];


  return (
    <div className={`h-full flex flex-col bg-sidebar border-r border-gray-800 transition-all duration-300 ${collapsed ? 'w-16' : 'w-64'}`}>
      <div className={`p-4 flex items-center ${collapsed ? 'justify-center' : 'space-x-2'}`}>
        <div className="w-10 h-10 rounded-full main-gradient flex items-center justify-center">
          <span className="text-white font-bold text-sm">LS</span>
        </div>
        {!collapsed && (
          <div>
            <h2 className="text-white font-bold text-lg">LIVE STUDIO AI</h2>
            <p className="text-[#D1D1D1] text-xs">Broadcasting Hub</p>
          </div>
        )}
        <button 
          onClick={() => setCollapsed(!collapsed)}
          className="ml-auto text-gray-400 hover:text-white"
        >
          <ChevronRight className={`h-5 w-5 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
        </button>
      </div>
      
      <nav className="mt-6 flex-1 space-y-1 px-2">
        {navItems.map((item) => {
          const isActive = location === item.path;
          return (
            <TooltipProvider key={item.path} delayDuration={collapsed ? 0 : 1000}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link 
                    href={item.path}
                    className={`flex items-center px-4 py-3 rounded-lg group transition-colors ${
                      isActive 
                        ? 'text-white bg-opacity-20 bg-hero' 
                        : 'text-[#D1D1D1] hover:bg-gray-800'
                    }`}
                  >
                    <span className="mr-3">{item.icon}</span>
                    {!collapsed && <span>{item.name}</span>}
                  </Link>
                </TooltipTrigger>
                {collapsed && (
                  <TooltipContent side="right">
                    {item.name}
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
          );
        })}
      </nav>
      
      {user && (
        <div className="p-4 mt-auto">
          <div className={`bg-surface border border-gray-800 rounded-lg p-3 ${collapsed ? 'text-center' : ''}`}>
            {collapsed ? (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex justify-center">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-r from-hero to-heroEnd"></div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    {user.displayName} - {formatMembership(user.membership)}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ) : (
              <>
                <div className="flex items-center mb-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-hero to-heroEnd">
                    {user.avatarUrl && (
                      <img 
                        src={user.avatarUrl} 
                        alt={user.displayName} 
                        className="w-full h-full rounded-full object-cover"
                      />
                    )}
                  </div>
                  <div className="ml-2">
                    <p className="text-white text-sm font-medium">{user.displayName}</p>
                    <p className="text-[#D1D1D1] text-xs">{formatMembership(user.membership)}</p>
                  </div>
                </div>
                <button className="w-full py-1.5 text-xs rounded-full text-white bg-opacity-20 bg-hero hover:bg-opacity-30 transition-colors">
                  Manage Account
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
