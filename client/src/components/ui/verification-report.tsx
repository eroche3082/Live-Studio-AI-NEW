import React from 'react';

interface VerificationReportProps {
  report: string;
  type: 'chat' | 'full' | 'setup' | 'phase2';
}

export function VerificationReport({ report, type }: VerificationReportProps) {
  // Función para resaltar las fases
  const highlightPhases = (text: string) => {
    return text.replace(
      /(PHASE \d+ – [A-ZÀ-ÿ\s&]+)/g,
      '<h3 class="text-primary font-bold text-lg my-2">$1</h3>'
    );
  };

  // Función para resaltar los emojis de estatus
  const highlightStatus = (text: string) => {
    return text
      .replace(/✅/g, '<span class="text-green-500 font-bold">✅</span>')
      .replace(/❌/g, '<span class="text-red-500 font-bold">❌</span>')
      .replace(/⚠️/g, '<span class="text-yellow-500 font-bold">⚠️</span>');
  };

  // Función para resaltar la conclusión
  const highlightConclusion = (text: string) => {
    return text.replace(
      /(READY FOR PHASE 2|NEEDS FIXES BEFORE PHASE 2|READY FOR PHASE 3|NEEDS FIXES BEFORE PHASE 3|Status: READY|Status: PARTIAL|Status: NOT READY|SUMMARY:|TOP 5 MISSING|Listo para Fase 2: ✅)/g,
      '<span class="text-primary font-bold text-lg">$1</span>'
    );
  };

  // Función para formatear el reporte de agent status
  const formatSetupReport = (text: string) => {
    return text
      .replace(/^✅ AGENT STATUS REPORT/m, '<h2 class="text-primary font-bold text-xl mb-3">✅ AGENT STATUS REPORT</h2>')
      .replace(/^🧠 Conectado al Proyecto/m, '<div class="font-bold text-blue-500">🧠 Conectado al Proyecto</div>')
      .replace(/^📍 Región/m, '<div class="font-bold text-blue-500">📍 Región</div>')
      .replace(/^🤖 Modelo activo/m, '<div class="font-bold text-blue-500">🤖 Modelo activo</div>')
      .replace(/^🔐 Service Accounts verificados/m, '<div class="font-bold text-blue-500">🔐 Service Accounts verificados</div>')
      .replace(/^🔑 Roles verificados/m, '<div class="font-bold text-blue-500">🔑 Roles verificados</div>')
      .replace(/^🧪 Datos demo/m, '<div class="font-bold text-blue-500">🧪 Datos demo</div>')
      .replace(/^🎯 Funcionalidades operativas/m, '<div class="font-bold text-blue-500">🎯 Funcionalidades operativas</div>')
      .replace(/^📤 Listo para Fase 2/m, '<div class="font-bold text-green-500">📤 Listo para Fase 2</div>');
  };
  
  // Función para formatear el reporte de verificación del panel lateral (Fase 2)
  const formatPhase2Report = (text: string) => {
    // Reemplazos principales para los encabezados
    let formatted = text
      .replace(/MEGAPROMPT – PHASE 2: FULL SIDE PANEL \+ FEATURE CHECK \(30 ITEMS\)/g, 
               '<h2 class="text-primary font-bold text-xl mb-3">PHASE 2: SIDE PANEL & FEATURE CHECK</h2>')
      .replace(/SECTION A – SIDE PANEL STRUCTURE/g, 
               '<h3 class="text-blue-500 font-bold text-lg mt-4 mb-2">SECTION A – SIDE PANEL STRUCTURE</h3>')
      .replace(/SECTION B – CORE FEATURE CHECKLIST/g, 
               '<h3 class="text-blue-500 font-bold text-lg mt-4 mb-2">SECTION B – CORE FEATURE CHECKLIST</h3>')
      .replace(/SUMMARY REQUIRED/g,
               '<h3 class="text-blue-500 font-bold text-lg mt-4 mb-2">SUMMARY</h3>');
    
    // Destacar nombres de pestañas y elementos principales
    formatted = formatted.replace(/(Main Navigation Tabs:|Side Panel Structure Assessment:)/g,
                                '<div class="font-bold text-primary-foreground bg-primary px-2 py-1 rounded my-2">$1</div>');
    
    // Destacar nombres de pestañas numeradas
    formatted = formatted.replace(/(\d+\.\s+[\w\s/]+)\s+✅/g, 
                               '<div class="font-bold text-green-500">$1 ✅</div>');
    
    // Formatear líneas de características
    formatted = formatted.replace(/(\d+\.\s+[\w\s/]+)\s+⚠️/g,
                               '<div class="font-bold text-yellow-500">$1 ⚠️</div>');
    
    formatted = formatted.replace(/(\d+\.\s+[\w\s/]+)\s+❌/g, 
                               '<div class="font-bold text-red-500">$1 ❌</div>');
    
    return formatted;
  };

  // Aplicar todas las transformaciones
  const formatReport = (text: string) => {
    if (type === 'setup') {
      return formatSetupReport(text);
    }
    
    if (type === 'phase2') {
      let formattedText = formatPhase2Report(text);
      formattedText = highlightStatus(formattedText);
      formattedText = highlightConclusion(formattedText);
      return formattedText;
    }
    
    let formattedText = highlightPhases(text);
    formattedText = highlightStatus(formattedText);
    formattedText = highlightConclusion(formattedText);
    
    return formattedText;
  };

  // Formatear secciones con espacios en blanco
  const formatPlainText = (text: string) => {
    return text.split('\n').map((line, index) => (
      <React.Fragment key={index}>
        {line}
        <br />
      </React.Fragment>
    ));
  };

  return (
    <div className="verification-report bg-background p-4 rounded-lg border border-border max-h-[70vh] overflow-y-auto">
      {report ? (
        <div 
          className="text-sm"
          dangerouslySetInnerHTML={{ __html: formatReport(report) }}
        />
      ) : (
        <div className="text-muted-foreground">
          No hay reporte de verificación disponible.
        </div>
      )}
    </div>
  );
}