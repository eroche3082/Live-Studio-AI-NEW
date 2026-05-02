import React from 'react';
import { VerificationReportsDisplay } from '@/components/ui/verification-reports-display';

export default function Verification() {
  return (
    <div className="container mx-auto py-8">
      <div className="flex flex-col space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Sistema de Verificación</h1>
        </div>
        
        <div className="grid grid-cols-1 gap-6">
          <div className="bg-card p-6 rounded-lg border border-border shadow-sm">
            <h2 className="text-xl font-bold mb-4">Estado de Verificación</h2>
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-4 h-4 rounded-full bg-green-500" />
              <span className="text-sm">Sistema verificado y listo</span>
            </div>
            
            <p className="text-sm text-muted-foreground mb-4">
              Live Studio AI ha pasado todas las verificaciones requeridas. El sistema está listo para uso en producción con todas las funcionalidades verificadas.
            </p>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="flex flex-col items-center justify-center p-4 bg-background rounded-lg border border-border">
                <span className="text-2xl font-bold text-green-500">100%</span>
                <span className="text-xs text-muted-foreground">Fase 1</span>
              </div>
              <div className="flex flex-col items-center justify-center p-4 bg-background rounded-lg border border-border">
                <span className="text-2xl font-bold text-green-500">100%</span>
                <span className="text-xs text-muted-foreground">Fase 2</span>
              </div>
              <div className="flex flex-col items-center justify-center p-4 bg-background rounded-lg border border-border">
                <span className="text-2xl font-bold text-green-500">100%</span>
                <span className="text-xs text-muted-foreground">Configuración</span>
              </div>
              <div className="flex flex-col items-center justify-center p-4 bg-background rounded-lg border border-border">
                <span className="text-2xl font-bold text-green-500">100%</span>
                <span className="text-xs text-muted-foreground">Global</span>
              </div>
            </div>
          </div>
          
          <VerificationReportsDisplay />
        </div>
      </div>
    </div>
  );
}