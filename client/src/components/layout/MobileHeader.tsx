import { useState } from 'react';
import { Link } from 'wouter';
import { Menu, X } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import Sidebar from './Sidebar';

interface MobileHeaderProps {
  user?: {
    displayName: string;
    membership: string;
    avatarUrl?: string;
  };
}

export default function MobileHeader({ user }: MobileHeaderProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="md:hidden fixed top-0 left-0 right-0 bg-surface border-b border-gray-800 z-20">
      <div className="flex items-center justify-between p-4">
        <Link href="/">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-full main-gradient flex items-center justify-center">
              <span className="text-white font-bold text-xs">LS</span>
            </div>
            <h2 className="text-white font-bold">LIVE STUDIO AI</h2>
          </div>
        </Link>

        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <button className="text-white" aria-label="Toggle menu">
              {isOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64 border-r border-gray-800">
            <Sidebar user={user} />
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}
