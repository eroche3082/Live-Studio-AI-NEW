import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Copy, AlertTriangle, Youtube, CheckCheck, RefreshCw, ExternalLink } from 'lucide-react';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

interface OBSInstructionsProps {
  streamId: number;
  isActive?: boolean;
}

interface OBSSettings {
  rtmpUrl: string;
  streamKey: string;
  playbackUrl: string;
  instructions: string[];
  activeStatus: boolean;
}

export function OBSInstructions({ streamId, isActive = false }: OBSInstructionsProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [obsSettings, setOBSSettings] = useState<OBSSettings>({
    rtmpUrl: '',
    streamKey: '',
    playbackUrl: '',
    instructions: getDefaultInstructions(),
    activeStatus: false,
  });

  const [selectedTab, setSelectedTab] = useState('config');

  // Cargar configuración de OBS sólo si tenemos un streamId real
  useEffect(() => {
    if (streamId && Number.isFinite(streamId) && streamId > 0) {
      loadOBSSettings();
    } else {
      setLoadError('No active stream. Create a stream with Mux ingest first.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streamId]);

  const loadOBSSettings = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const response = await apiRequest('GET', `/api/rtmp/obs-instructions/${streamId}`);
      const data = await response.json();

      setOBSSettings({
        rtmpUrl: data.rtmpUrl || '',
        streamKey: data.streamKey || '',
        playbackUrl: data.playbackUrl || '',
        instructions: data.instructions?.length ? data.instructions : getDefaultInstructions(),
        activeStatus: data.isActive || false,
      });
    } catch (error: any) {
      console.error('Error al cargar la configuración de OBS:', error);
      setLoadError(
        error?.message ||
          'No se pudo cargar la configuración de ingest. Crea un stream con Mux primero (createMuxStream:true).'
      );
      setOBSSettings({
        rtmpUrl: '',
        streamKey: '',
        playbackUrl: '',
        instructions: getDefaultInstructions(),
        activeStatus: false,
      });
    } finally {
      setLoading(false);
    }
  };

  const regenerateStreamKey = async () => {
    toast({
      title: 'Coming soon',
      description: 'Regenerating the stream key is not available yet. Recreate the stream to get a new key.',
    });
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copiado',
      description: `${label} copiado al portapapeles.`,
    });
  };

  const getDefaultInstructions = () => {
    return [
      "Descarga e instala OBS Studio desde obsproject.com",
      "Abre OBS Studio y configura una escena",
      "Haz clic en 'Configuración' > 'Stream'",
      "Selecciona 'Personalizado' como servicio",
      "Pega la URL RTMP y la clave de stream en los campos correspondientes",
      "Configura el audio y video según tus preferencias",
      "Haz clic en 'Aplicar' y luego 'Aceptar'",
      "Haz clic en 'Iniciar Transmisión' para comenzar"
    ];
  };

  const renderInstructions = () => {
    return obsSettings.instructions.map((instruction, index) => (
      <div key={index} className="flex items-start mb-3">
        <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary mr-3">
          {index + 1}
        </div>
        <div className="text-sm">{instruction}</div>
      </div>
    ));
  };

  return (
    <Card className="border border-gray-800">
      <CardHeader>
        <CardTitle className="flex items-center">
          <svg 
            className="h-5 w-5 mr-2 text-primary" 
            viewBox="0 0 24 24" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
          >
            <path 
              d="M19.7 7.5L19 8.2V11.8L19.7 12.5C20.1 12.9 20.1 13.5 19.7 13.9C19.3 14.3 18.7 14.3 18.3 13.9L17 12.6V11.4L18.3 10.1C18.7 9.7 18.7 9.1 18.3 8.7C17.9 8.3 17.3 8.3 16.9 8.7L15 10.6V13.4L16.9 15.3C17.3 15.7 17.3 16.3 16.9 16.7C16.5 17.1 15.9 17.1 15.5 16.7L13 14.2V9.8L15.5 7.3C15.9 6.9 15.9 6.3 15.5 5.9C15.1 5.5 14.5 5.5 14.1 5.9L11 9V15L14.1 18.1C14.5 18.5 14.5 19.1 14.1 19.5C13.7 19.9 13.1 19.9 12.7 19.5L10 16.8L7.3 19.5C6.9 19.9 6.3 19.9 5.9 19.5C5.5 19.1 5.5 18.5 5.9 18.1L9 15V9L5.9 5.9C5.5 5.5 5.5 4.9 5.9 4.5C6.3 4.1 6.9 4.1 7.3 4.5L10 7.2L12.7 4.5C13.1 4.1 13.7 4.1 14.1 4.5C14.5 4.9 14.5 5.5 14.1 5.9L11 9" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            />
          </svg>
          Configuración de OBS Studio
        </CardTitle>
        <CardDescription>
          Conecta OBS Studio a Live Studio AI para transmitir tu contenido
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {loadError && !loading && (
          <Alert className="mb-4 bg-yellow-500/10 border-yellow-500/30">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Sin credenciales de ingest</AlertTitle>
            <AlertDescription>{loadError}</AlertDescription>
          </Alert>
        )}
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <RefreshCw className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            <Tabs value={selectedTab} onValueChange={setSelectedTab}>
              <TabsList className="mb-4">
                <TabsTrigger value="config">Configuración</TabsTrigger>
                <TabsTrigger value="instructions">Guía Paso a Paso</TabsTrigger>
                <TabsTrigger value="video">Tutoriales</TabsTrigger>
              </TabsList>
              
              <TabsContent value="config" className="space-y-4">
                {!isActive && !obsSettings.activeStatus && (
                  <Alert className="mb-4 bg-yellow-500/10 border-yellow-500/30">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Transmisión No Configurada</AlertTitle>
                    <AlertDescription>
                      Para obtener una URL RTMP y clave de stream válidas, primero crea una transmisión en la pestaña "Stream Setup".
                    </AlertDescription>
                  </Alert>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <h3 className="text-sm font-medium">URL RTMP</h3>
                    <div className="flex items-center justify-between">
                      <div className="px-3 py-2 bg-black/20 rounded-md text-sm font-mono w-full mr-2 break-all">
                        {obsSettings.rtmpUrl || '— no provisionado —'}
                      </div>
                      <Button
                        size="icon"
                        variant="outline"
                        disabled={!obsSettings.rtmpUrl}
                        onClick={() => copyToClipboard(obsSettings.rtmpUrl, "URL RTMP")}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-sm font-medium flex items-center justify-between">
                      <span>Clave de Stream</span>
                      <Badge variant="outline" className="font-normal">Confidencial</Badge>
                    </h3>
                    <div className="flex items-center justify-between">
                      <div className="px-3 py-2 bg-black/20 rounded-md text-sm font-mono w-full mr-2 text-ellipsis overflow-hidden whitespace-nowrap">
                        {obsSettings.streamKey || '— no provisionado —'}
                      </div>
                      <Button
                        size="icon"
                        variant="outline"
                        disabled={!obsSettings.streamKey}
                        onClick={() => copyToClipboard(obsSettings.streamKey, "Clave de Stream")}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                    
                    <Button 
                      variant="outline"
                      size="sm"
                      onClick={regenerateStreamKey}
                      disabled={regenerating || !isActive}
                      className="w-full"
                    >
                      {regenerating ? (
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4 mr-2" />
                      )}
                      Regenerar Clave
                    </Button>
                  </div>
                </div>
                
                <div className="mt-4">
                  <h3 className="text-sm font-medium mb-2">URL de Reproducción</h3>
                  <div className="flex items-center">
                    <div className="px-3 py-2 bg-black/20 rounded-md text-sm font-mono w-full mr-2 break-all">
                      {obsSettings.playbackUrl || '— no provisionado —'}
                    </div>
                    <Button
                      size="icon"
                      variant="outline"
                      disabled={!obsSettings.playbackUrl}
                      onClick={() => copyToClipboard(obsSettings.playbackUrl, "URL de Reproducción")}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Comparte esta URL con tu audiencia para que puedan ver tu transmisión en vivo.
                  </p>
                </div>
                
                <div className="mt-6 space-y-3">
                  <h3 className="text-sm font-medium">Recomendaciones de Configuración:</h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                    <div className="flex flex-col space-y-1">
                      <span className="font-medium">Resolución:</span>
                      <span className="text-muted-foreground">1920x1080 (Full HD)</span>
                    </div>
                    
                    <div className="flex flex-col space-y-1">
                      <span className="font-medium">Framerate:</span>
                      <span className="text-muted-foreground">30-60 FPS</span>
                    </div>
                    
                    <div className="flex flex-col space-y-1">
                      <span className="font-medium">Bitrate:</span>
                      <span className="text-muted-foreground">4000-6000 Kbps</span>
                    </div>
                    
                    <div className="flex flex-col space-y-1">
                      <span className="font-medium">Codec:</span>
                      <span className="text-muted-foreground">H.264 / AAC</span>
                    </div>
                    
                    <div className="flex flex-col space-y-1">
                      <span className="font-medium">Keyframe:</span>
                      <span className="text-muted-foreground">2 segundos</span>
                    </div>
                    
                    <div className="flex flex-col space-y-1">
                      <span className="font-medium">Perfil de CPU:</span>
                      <span className="text-muted-foreground">veryfast</span>
                    </div>
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="instructions" className="space-y-4">
                <div className="bg-card p-4 rounded-lg border border-gray-800">
                  <h3 className="text-lg font-medium mb-4">Configuración Paso a Paso</h3>
                  {renderInstructions()}
                </div>
                
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="troubleshooting">
                    <AccordionTrigger>Solución de Problemas</AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-2">
                        <h4 className="font-medium">Problemas comunes:</h4>
                        <ul className="list-disc pl-5 space-y-1">
                          <li>Si ves "Conectando" en OBS pero nunca cambia a "En vivo", verifica que la URL RTMP y la clave de stream sean correctas</li>
                          <li>Si la transmisión se corta constantemente, reduce el bitrate o verifica tu conexión a internet</li>
                          <li>Para problemas de audio/video desincronizados, ajusta la configuración de "Sincronización de Audio" en OBS</li>
                          <li>Asegúrate de que tu firewall no esté bloqueando OBS</li>
                        </ul>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                  
                  <AccordionItem value="advanced">
                    <AccordionTrigger>Configuración Avanzada</AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-3">
                        <p>Para una calidad óptima de transmisión, considera estos ajustes avanzados:</p>
                        
                        <div className="space-y-2">
                          <h4 className="font-medium">Optimización de Rendimiento:</h4>
                          <ul className="list-disc pl-5 space-y-1 text-sm">
                            <li>Usa el codec x264 con el perfil "main" y nivel "4.1"</li>
                            <li>Configura la tasa de muestreo de audio a 48kHz</li>
                            <li>Activa "Preferir Hardware Encoding" si tienes una GPU compatible</li>
                            <li>Usa la escala de color "709" para mejores resultados de color</li>
                          </ul>
                        </div>
                        
                        <div className="space-y-2">
                          <h4 className="font-medium">Para Conexiones Lentas:</h4>
                          <ul className="list-disc pl-5 space-y-1 text-sm">
                            <li>Reduce la resolución a 1280x720</li>
                            <li>Baja el bitrate a 2500-3000 Kbps</li>
                            <li>Configura el preset de CPU a "faster" o "ultrafast"</li>
                            <li>Reduce el FPS a 30</li>
                          </ul>
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </TabsContent>
              
              <TabsContent value="video" className="space-y-4">
                <div className="aspect-video rounded-lg overflow-hidden bg-black/50 flex items-center justify-center">
                  <div className="text-center p-8">
                    <Youtube className="h-12 w-12 mx-auto mb-4 text-red-500 opacity-60" />
                    <h3 className="text-lg font-medium mb-2">Tutorial de Configuración</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Video tutorial paso a paso para configurar OBS Studio con Live Studio AI
                    </p>
                    <Button variant="default">
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Ver Tutorial
                    </Button>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <Card className="border border-gray-800">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Configuración Básica</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <p className="text-sm text-muted-foreground mb-4">
                        Tutorial para principiantes sobre la configuración inicial de OBS
                      </p>
                      <Button variant="outline" size="sm" className="w-full">
                        Ver Video
                      </Button>
                    </CardContent>
                  </Card>
                  
                  <Card className="border border-gray-800">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Escenas Avanzadas</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <p className="text-sm text-muted-foreground mb-4">
                        Cómo crear escenas profesionales con transiciones y efectos
                      </p>
                      <Button variant="outline" size="sm" className="w-full">
                        Ver Video
                      </Button>
                    </CardContent>
                  </Card>
                </div>
                
                <Alert className="bg-blue-500/10 border-blue-500/30 mt-4">
                  <CheckCheck className="h-4 w-4" />
                  <AlertTitle>Consejo Pro</AlertTitle>
                  <AlertDescription>
                    Registrate a nuestras sesiones en vivo de capacitación para aprender trucos avanzados de OBS y técnicas de transmisión profesional.
                  </AlertDescription>
                </Alert>
              </TabsContent>
            </Tabs>
          </>
        )}
      </CardContent>
      
      <CardFooter className="flex flex-col sm:flex-row justify-between gap-2">
        <Button 
          variant="outline" 
          onClick={() => copyToClipboard(`URL RTMP: ${obsSettings.rtmpUrl}\nClave de Stream: ${obsSettings.streamKey}`, "Credenciales de Transmisión")}
        >
          <Copy className="h-4 w-4 mr-2" />
          Copiar Toda la Configuración
        </Button>
        
        <Button variant="default" onClick={loadOBSSettings} disabled={loading}>
          {loading ? (
            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4 mr-2" />
          )}
          Actualizar Configuración
        </Button>
      </CardFooter>
    </Card>
  );
}