import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, XCircle, AlertCircle, RefreshCw, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

type ServiceCheck = {
  id: string;
  label: string;
  ok: boolean;
  required: boolean;
  hint?: string;
};

type HealthResponse = {
  status: 'ok' | 'degraded';
  uptime: number;
  services: ServiceCheck[];
  summary: {
    requiredOk: boolean;
    optionalConfigured: number;
    optionalTotal: number;
  };
};

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export default function Verification() {
  const { data, isLoading, isFetching, refetch, error } = useQuery<HealthResponse>({
    queryKey: ['/api/health'],
    refetchInterval: 30_000,
  });

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 flex items-center gap-2 text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" /> Cargando estado del sistema...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container mx-auto py-8">
        <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-6">
          <h1 className="text-xl font-bold text-destructive mb-2">No se pudo verificar el sistema</h1>
          <p className="text-sm text-muted-foreground mb-4">
            El endpoint /api/health no respondió. ¿El servidor está corriendo?
          </p>
          <Button onClick={() => refetch()} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" /> Reintentar
          </Button>
        </div>
      </div>
    );
  }

  const requiredServices = data.services.filter(s => s.required);
  const optionalServices = data.services.filter(s => !s.required);
  const overallOk = data.status === 'ok';

  return (
    <div className="container mx-auto py-8">
      <div className="flex flex-col space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Sistema de Verificación</h1>
          <Button onClick={() => refetch()} variant="outline" size="sm" disabled={isFetching}>
            {isFetching ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            Re-verificar
          </Button>
        </div>

        <div className="bg-card p-6 rounded-lg border border-border shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              {overallOk ? (
                <>
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span className="text-sm font-medium">Servicios requeridos operativos</span>
                </>
              ) : (
                <>
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <span className="text-sm font-medium">Funcionando en modo degradado</span>
                </>
              )}
            </div>
            <span className="text-xs text-muted-foreground">Uptime: {formatUptime(data.uptime)}</span>
          </div>

          <p className="text-sm text-muted-foreground">
            Verificación en vivo del estado real de cada servicio. Las marcas verdes indican
            integraciones configuradas correctamente; las rojas requieren atención (variables de
            entorno faltantes o servicios caídos).
          </p>
        </div>

        <ServiceList
          title="Servicios requeridos"
          subtitle="Imprescindibles para que la plataforma funcione."
          services={requiredServices}
        />

        <ServiceList
          title="Integraciones opcionales"
          subtitle={`${data.summary.optionalConfigured} de ${data.summary.optionalTotal} configuradas. Cada una habilita una feature específica.`}
          services={optionalServices}
        />
      </div>
    </div>
  );
}

function ServiceList({ title, subtitle, services }: { title: string; subtitle: string; services: ServiceCheck[] }) {
  return (
    <div className="bg-card p-6 rounded-lg border border-border shadow-sm">
      <h2 className="text-xl font-bold mb-1">{title}</h2>
      <p className="text-sm text-muted-foreground mb-4">{subtitle}</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {services.map(svc => (
          <div
            key={svc.id}
            className={`flex items-start gap-3 p-4 rounded-lg border ${
              svc.ok ? 'border-green-500/30 bg-green-500/5' : 'border-yellow-500/30 bg-yellow-500/5'
            }`}
          >
            {svc.ok ? (
              <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
            ) : svc.required ? (
              <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium">{svc.label}</span>
                <Badge variant={svc.ok ? 'default' : 'outline'} className="text-xs">
                  {svc.ok ? 'OK' : svc.required ? 'CAÍDO' : 'NO CONFIGURADO'}
                </Badge>
              </div>
              {svc.hint && (
                <p className="text-xs text-muted-foreground mt-1">{svc.hint}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
