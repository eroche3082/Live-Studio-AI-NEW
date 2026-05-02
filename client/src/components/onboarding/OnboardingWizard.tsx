import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useFirebaseUser } from '@/hooks/useAuth';
import { OnboardingTooltip } from './OnboardingTooltip';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Check, UserCircle, Video, Radio, DollarSign } from 'lucide-react';

// Definición de los pasos del onboarding
export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  targetSelector?: string;
  position: 'top' | 'right' | 'bottom' | 'left';
  route?: string;
  isCompleted?: boolean;
}

// Contexto para el estado del onboarding
interface OnboardingContextType {
  isActive: boolean;
  currentStep: number;
  startOnboarding: () => void;
  skipOnboarding: () => void;
  goToStep: (step: number) => void;
  nextStep: () => void;
  previousStep: () => void;
  completeStep: (stepId: string) => void;
  isStepCompleted: (stepId: string) => boolean;
  closeOnboarding: () => void;
}

const OnboardingContext = React.createContext<OnboardingContextType | undefined>(undefined);

// Hook para usar el contexto de onboarding
export const useOnboarding = () => {
  const context = React.useContext(OnboardingContext);
  if (!context) {
    throw new Error('useOnboarding debe ser usado dentro de un OnboardingProvider');
  }
  return context;
};

// Pasos del asistente de onboarding
const defaultOnboardingSteps: OnboardingStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to Live Studio AI!',
    description: 'We\'ll guide you step by step through the main features so you can start creating spectacular content with your virtual avatars.',
    position: 'bottom'
  },
  {
    id: 'avatar-creation',
    title: 'Avatar Creation',
    description: 'Start by creating your first custom avatar. Here you can design virtual hosts for your streams.',
    targetSelector: '.avatar-studio-link', // Selector CSS del elemento a resaltar
    position: 'right',
    route: '/avatar-studio'
  },
  {
    id: 'show-setup',
    title: 'Configure Your Show',
    description: 'Create a show with segments, scripts, and scheduling for your live or automated broadcasts.',
    targetSelector: '.shows-link',
    position: 'right',
    route: '/create-show'
  },
  {
    id: 'streaming',
    title: 'Live Streaming',
    description: 'Set up your OBS or use our integrated tool to start streaming with your avatar.',
    targetSelector: '.streaming-link',
    position: 'right',
    route: '/streaming'
  },
  {
    id: 'monetization',
    title: 'Monetization',
    description: 'Explore options to monetize your streams and generate revenue with your content.',
    targetSelector: '.monetization-link',
    position: 'right',
    route: '/monetization'
  },
  {
    id: 'assistance',
    title: 'AI Assistant',
    description: 'Feel free to use our AI assistant at any time to resolve doubts or get help.',
    targetSelector: '.chat-assistant-button',
    position: 'top'
  },
  {
    id: 'complete',
    title: 'All set!',
    description: 'You have completed the introduction tour! Now you can start exploring and creating amazing content with Live Studio AI.',
    position: 'bottom'
  }
];

interface OnboardingProviderProps {
  children: React.ReactNode;
  steps?: OnboardingStep[];
}

export const OnboardingProvider: React.FC<OnboardingProviderProps> = ({
  children,
  steps = defaultOnboardingSteps
}) => {
  const [isActive, setIsActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});
  const [showWelcomeDialog, setShowWelcomeDialog] = useState(false);
  const [location, navigate] = useLocation();
  const { firebaseUser, loading: authLoading } = useFirebaseUser();

  // Only show the onboarding once the user is signed in and not on /auth.
  useEffect(() => {
    if (authLoading) return;
    if (!firebaseUser) {
      setShowWelcomeDialog(false);
      setIsActive(false);
      return;
    }
    if (location === '/auth') return;
    const hasSeenOnboarding = localStorage.getItem('hasCompletedOnboarding');
    if (!hasSeenOnboarding) {
      setShowWelcomeDialog(true);
    }
  }, [authLoading, firebaseUser, location]);

  // Navegar a la ruta requerida para el paso actual si es necesario
  useEffect(() => {
    if (isActive && steps[currentStep]?.route && location !== steps[currentStep].route) {
      navigate(steps[currentStep].route);
    }
  }, [currentStep, isActive, location, navigate, steps]);

  const startOnboarding = () => {
    setIsActive(true);
    setCurrentStep(0);
    setShowWelcomeDialog(false);
  };

  const skipOnboarding = () => {
    setIsActive(false);
    setShowWelcomeDialog(false);
    localStorage.setItem('hasCompletedOnboarding', 'true');
  };

  const closeOnboarding = () => {
    setIsActive(false);
    localStorage.setItem('hasCompletedOnboarding', 'true');
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      // Marcar el paso actual como completado
      setCompletedSteps(prev => ({
        ...prev,
        [steps[currentStep].id]: true
      }));

      setCurrentStep(currentStep + 1);
    } else {
      // Finalizar onboarding
      closeOnboarding();
    }
  };

  const previousStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const goToStep = (step: number) => {
    if (step >= 0 && step < steps.length) {
      setCurrentStep(step);
    }
  };

  const completeStep = (stepId: string) => {
    setCompletedSteps(prev => ({
      ...prev,
      [stepId]: true
    }));
  };

  const isStepCompleted = (stepId: string) => {
    return !!completedSteps[stepId];
  };

  const value = {
    isActive,
    currentStep,
    startOnboarding,
    skipOnboarding,
    goToStep,
    nextStep,
    previousStep,
    completeStep,
    isStepCompleted,
    closeOnboarding
  };

  return (
    <OnboardingContext.Provider value={value}>
      {children}

      {/* Welcome Dialog */}
      <Dialog open={showWelcomeDialog} onOpenChange={setShowWelcomeDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Welcome to Live Studio AI!</DialogTitle>
            <DialogDescription className="text-base mt-2">
              Discover the full potential of our platform with our interactive assistant.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <p className="text-muted-foreground mb-6">
              We'll guide you step by step through the main features so you can start creating spectacular content with your virtual avatars.
            </p>

            <ul className="space-y-2">
              {steps.slice(1, 5).map((step, index) => (
                <li key={index} className="flex items-center text-sm">
                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center mr-2">
                    <Check size={14} className="text-primary" />
                  </div>
                  {step.title}
                </li>
              ))}
            </ul>
          </div>

          <DialogFooter className="flex justify-between items-center mt-6">
            <Button
              variant="ghost"
              onClick={skipOnboarding}
            >
              Skip tour
            </Button>
            <Button
              onClick={startOnboarding}
              className="hero-gradient"
            >
              Start tour
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Current Step Tooltip */}
      {isActive && steps[currentStep] && (
        <OnboardingTooltip
          isOpen={isActive}
          title={steps[currentStep].title}
          description={steps[currentStep].description}
          step={currentStep + 1}
          totalSteps={steps.length}
          position={steps[currentStep].position}
          onNext={nextStep}
          onPrevious={previousStep}
          onClose={closeOnboarding}
          highlightTarget={steps[currentStep].targetSelector}
        />
      )}

      {/* Progress Indicator */}
      {isActive && (
        <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50 bg-background border border-border rounded-lg shadow-lg p-3 w-[300px]">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-medium">Introduction tour</span>
            <span className="text-xs text-muted-foreground">{currentStep + 1} of {steps.length}</span>
          </div>
          <Progress value={(currentStep + 1) / steps.length * 100} className="h-1.5" />
        </div>
      )}
    </OnboardingContext.Provider>
  );
};

export const OnboardingWrapper: React.FC<{children: React.ReactNode}> = ({ children }) => {
  return (
    <OnboardingProvider>
      {children}
    </OnboardingProvider>
  );
};