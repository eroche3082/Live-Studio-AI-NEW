import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Cast, Settings, Video, Clock, RefreshCw } from 'lucide-react';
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
          <OBSInstructions 
            streamId={currentStreamId || 1} 
            isActive={!!currentStreamId}
          />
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
                Administra los ajustes avanzados para tus transmisiones
              </CardDescription>
            </CardHeader>
            
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="border border-gray-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Calidad de Transmisión</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Resolución</span>
                        <span className="text-sm font-medium">1920x1080 (Full HD)</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">FPS</span>
                        <span className="text-sm font-medium">60</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Bitrate</span>
                        <span className="text-sm font-medium">6000 Kbps</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Codificación</span>
                        <span className="text-sm font-medium">H.264 / AAC</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="border border-gray-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Plataformas</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Multistreaming</span>
                        <div className="h-5 w-10 bg-primary/20 rounded-full relative flex items-center px-1">
                          <div className="h-3 w-3 rounded-full bg-primary absolute right-1"></div>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Chat Unificado</span>
                        <div className="h-5 w-10 bg-primary/20 rounded-full relative flex items-center px-1">
                          <div className="h-3 w-3 rounded-full bg-primary absolute right-1"></div>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Analiticas Avanzadas</span>
                        <div className="h-5 w-10 bg-primary/20 rounded-full relative flex items-center px-1">
                          <div className="h-3 w-3 rounded-full bg-primary absolute right-1"></div>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Transcripciones en Vivo</span>
                        <div className="h-5 w-10 bg-primary/20 rounded-full relative flex items-center px-1">
                          <div className="h-3 w-3 rounded-full bg-primary absolute right-1"></div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              <Card className="border border-gray-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Seguridad y Protección</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Chequeo de Copyright</span>
                        <div className="h-5 w-10 bg-primary/20 rounded-full relative flex items-center px-1">
                          <div className="h-3 w-3 rounded-full bg-primary absolute right-1"></div>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Moderación Automática</span>
                        <div className="h-5 w-10 bg-primary/20 rounded-full relative flex items-center px-1">
                          <div className="h-3 w-3 rounded-full bg-primary absolute right-1"></div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Protección DMCA</span>
                        <div className="h-5 w-10 bg-primary/20 rounded-full relative flex items-center px-1">
                          <div className="h-3 w-3 rounded-full bg-primary absolute right-1"></div>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Recopilación Analíticas</span>
                        <div className="h-5 w-10 bg-primary/20 rounded-full relative flex items-center px-1">
                          <div className="h-3 w-3 rounded-full bg-primary absolute right-1"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}