import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface OnboardingTooltipProps {
  isOpen: boolean;
  title: string;
  description: string;
  step: number;
  totalSteps: number;
  position: 'top' | 'right' | 'bottom' | 'left';
  onNext: () => void;
  onPrevious: () => void;
  onClose: () => void;
  highlightTarget?: string;
}

const positionClasses = {
  top: 'bottom-full mb-2',
  right: 'left-full ml-2',
  bottom: 'top-full mt-2',
  left: 'right-full mr-2'
};

const arrowClasses = {
  top: 'top-full left-1/2 -translate-x-1/2 border-t-primary',
  right: 'right-full top-1/2 -translate-y-1/2 border-r-primary',
  bottom: 'bottom-full left-1/2 -translate-x-1/2 border-b-primary',
  left: 'left-full top-1/2 -translate-y-1/2 border-l-primary'
};

export const OnboardingTooltip: React.FC<OnboardingTooltipProps> = ({
  isOpen,
  title,
  description,
  step,
  totalSteps,
  position,
  onNext,
  onPrevious,
  onClose,
  highlightTarget
}) => {
  // Aplicar efecto de resaltado al elemento objetivo
  React.useEffect(() => {
    if (isOpen && highlightTarget) {
      const targetElement = document.querySelector(highlightTarget);
      if (targetElement) {
        targetElement.classList.add('ring-2', 'ring-primary', 'ring-offset-2', 'transition-all', 'duration-300');
      }

      return () => {
        if (targetElement) {
          targetElement.classList.remove('ring-2', 'ring-primary', 'ring-offset-2', 'transition-all', 'duration-300');
        }
      };
    }
  }, [isOpen, highlightTarget]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className={`absolute z-50 w-64 ${positionClasses[position]}`}
          initial={{ opacity: 0, y: position === 'top' ? 10 : position === 'bottom' ? -10 : 0, x: position === 'left' ? 10 : position === 'right' ? -10 : 0 }}
          animate={{ opacity: 1, y: 0, x: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* Tooltip content */}
          <div className="bg-primary text-primary-foreground p-4 rounded-lg shadow-lg">
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-bold">{title}</h3>
              <button 
                onClick={onClose}
                className="text-primary-foreground/70 hover:text-primary-foreground transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-sm mb-4">{description}</p>

            <div className="flex items-center justify-between">
              <div className="text-xs text-primary-foreground/70">
                {step} of {totalSteps}
              </div>

              <div className="flex space-x-2">
                {step > 1 && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={onPrevious}
                    className="text-xs bg-transparent hover:bg-primary-foreground/10 text-primary-foreground border-primary-foreground/20"
                  >
                    Previous
                  </Button>
                )}

                {step < totalSteps ? (
                  <Button 
                    variant="secondary" 
                    size="sm" 
                    onClick={onNext}
                    className="text-xs"
                  >
                    Next
                  </Button>
                ) : (
                  <Button 
                    variant="secondary" 
                    size="sm" 
                    onClick={onClose}
                    className="text-xs"
                  >
                    Finish
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Tooltip arrow */}
          <div className={`absolute w-3 h-3 rotate-45 bg-primary ${arrowClasses[position]}`} />
        </motion.div>
      )}
    </AnimatePresence>
  );
};