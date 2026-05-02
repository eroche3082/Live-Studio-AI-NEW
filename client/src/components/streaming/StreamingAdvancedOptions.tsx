import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Settings, Video, Clock, RefreshCw } from 'lucide-react';
import { Automation24_7 } from './Automation24_7';
import { OBSInstructions } from './OBSInstructions';

interface StreamingAdvancedOptionsProps {
  userId: number;
  currentStreamId?: number;
}

export function StreamingAdvancedOptions({ userId, currentStreamId }: StreamingAdvancedOptionsProps) {
  const [activeTab, setActiveTab] = useState('obs');

  return (
    <div className="mt-8">
      <h3 className="text-xl font-bold mb-4">Opciones Avanzadas de Streaming</h3>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-muted">
          <TabsTrigger value="obs">
            <Video className="h-4 w-4 mr-2" />
            OBS Studio
          </TabsTrigger>
          <TabsTrigger value="automation">
            <Clock className="h-4 w-4 mr-2" />
            Transmisión 24/7
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings className="h-4 w-4 mr-2" />
            Ajustes
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="obs" className="mt-0">
          {currentStreamId ? (
            <OBSInstructions
              streamId={currentStreamId}
              isActive={true}
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>OBS Studio</CardTitle>
                <CardDescription>
                  Crea un stream desde la pestaña principal para obtener tus credenciales RTMP de Mux.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </TabsContent>
        
        <TabsContent value="automation" className="mt-0">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <RefreshCw className="mr-2 h-5 w-5" />
                Streaming Automatizado 24/7
              </CardTitle>
              <CardDescription>
                Configura tus transmisiones para que funcionen de manera automatizada, 24 horas al día, 7 días a la semana
              </CardDescription>
            </CardHeader>
            
            <CardContent>
              <Automation24_7 userId={userId} />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="settings" className="mt-0">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Settings className="mr-2 h-5 w-5" />
                Ajustes de Streaming
              </CardTitle>
              <CardDescription>
                Capacidades de Mux que se aplican a todas las transmisiones de esta cuenta
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <Card className="border border-gray-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Calidad de ingest (Mux)</CardTitle>
                  <CardDescription className="text-xs">
                    Mux acepta el bitrate y la resolución que envíe tu codificador (OBS, etc.).
                    Recomendado: 1080p60 a 6 Mbps con codificación H.264 / AAC.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-muted-foreground">Resolución sugerida:</span> 1920×1080</div>
                    <div><span className="text-muted-foreground">FPS sugeridos:</span> 60</div>
                    <div><span className="text-muted-foreground">Bitrate sugerido:</span> 6000 Kbps</div>
                    <div><span className="text-muted-foreground">Codecs:</span> H.264 / AAC</div>
                  </div>
                </CardContent>
              </Card>

              <Alert>
                <AlertTitle>Funciones avanzadas — pendientes</AlertTitle>
                <AlertDescription className="space-y-1 text-sm">
                  <p>Las siguientes capacidades aparecen en el plan del producto pero todavía no están implementadas en este entorno:</p>
                  <ul className="list-disc list-inside text-muted-foreground">
                    <li>Multistreaming a varias plataformas (requiere worker FFmpeg)</li>
                    <li>Chat unificado entre plataformas</li>
                    <li>Transcripciones en vivo</li>
                    <li>Chequeo de copyright y protección DMCA</li>
                    <li>Moderación automática del chat</li>
                  </ul>
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}