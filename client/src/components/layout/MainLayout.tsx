import { ReactNode } from 'react';
import Sidebar from './Sidebar';
import MobileHeader from './MobileHeader';

interface MainLayoutProps {
  children: ReactNode;
  user?: {
    displayName: string;
    membership: string;
    avatarUrl?: string;
  };
}

export default function MainLayout({ children, user }: MainLayoutProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      {/* Sidebar - hidden on mobile */}
      <div className="hidden md:block h-full">
        <Sidebar user={user} />
      </div>

      {/* Mobile Header */}
      <MobileHeader user={user} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-y-auto md:pt-0 pt-16">
        {children}
      </div>
    </div>
  );
}
