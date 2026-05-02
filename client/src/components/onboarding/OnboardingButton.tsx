import React from 'react';
import { Button } from '@/components/ui/button';
import { Info } from 'lucide-react';
import { useOnboarding } from './OnboardingWizard';

export const OnboardingButton: React.FC = () => {
  const { startOnboarding, isActive } = useOnboarding();

  if (isActive) return null;

  return (
    <Button
      onClick={startOnboarding}
      variant="outline"
      size="sm"
      className="fixed bottom-4 right-4 z-40 shadow-md"
    >
      <Info className="mr-2 h-4 w-4" />
      Tour de la plataforma
    </Button>
  );
};