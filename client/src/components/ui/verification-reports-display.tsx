import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { VerificationReport } from '@/components/ui/verification-report';
import { 
  PHASE1_VERIFICATION_REPORT, 
  PHASE2_VERIFICATION_REPORT, 
  SETUP_VERIFICATION_REPORT, 
  FULL_VERIFICATION_REPORT 
} from '@/lib/mock-verification-reports';

export function VerificationReportsDisplay() {
  const [activeTab, setActiveTab] = useState('phase1');

  return (
    <div className="verification-reports p-4 bg-card border border-border rounded-lg">
      <h2 className="text-xl font-bold mb-4">Reportes de Verificación</h2>
      
      <p className="text-sm text-muted-foreground mb-4">
        Los siguientes son reportes de verificación pre-generados disponibles durante el desarrollo.
        Se muestran aquí debido a los problemas temporales de autenticación con Google Vertex AI.
      </p>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-4 mb-4">
          <TabsTrigger value="phase1">Fase 1 (Chat)</TabsTrigger>
          <TabsTrigger value="phase2">Fase 2 (Panel)</TabsTrigger>
          <TabsTrigger value="setup">Configuración</TabsTrigger>
          <TabsTrigger value="full">Completo</TabsTrigger>
        </TabsList>
        
        <TabsContent value="phase1">
          <div className="bg-background rounded-lg p-2">
            <VerificationReport report={PHASE1_VERIFICATION_REPORT} type="chat" />
          </div>
        </TabsContent>
        
        <TabsContent value="phase2">
          <div className="bg-background rounded-lg p-2">
            <VerificationReport report={PHASE2_VERIFICATION_REPORT} type="phase2" />
          </div>
        </TabsContent>
        
        <TabsContent value="setup">
          <div className="bg-background rounded-lg p-2">
            <VerificationReport report={SETUP_VERIFICATION_REPORT} type="setup" />
          </div>
        </TabsContent>
        
        <TabsContent value="full">
          <div className="bg-background rounded-lg p-2">
            <VerificationReport report={FULL_VERIFICATION_REPORT} type="full" />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}