import React, { useState, useEffect, useRef } from 'react';
import { X, Send, Mic, Image } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { VerificationReport } from '@/components/ui/verification-report';

// Definición de interfaces
export interface Message {
  id: string;
  text: string;
  sender: 'user' | 'assistant';
  timestamp: Date;
  type?: 'text' | 'image' | 'audio' | 'buttons';
  buttons?: { label: string; action: string }[];
}

export interface ChatWindowProps {
  onClose: () => void;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ onClose }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<{ label: string; action: string }[]>([]);
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [activeTab, setActiveTab] = useState('chat');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  
  // Efecto para inicializar el chat con un mensaje de bienvenida
  useEffect(() => {
    const welcomeMessage: Message = {
      id: 'welcome',
      text: '¡Hola! Soy el asistente de Live Studio AI. ¿En qué puedo ayudarte hoy?',
      sender: 'assistant',
      timestamp: new Date(),
      type: 'text'
    };
    
    setMessages([welcomeMessage]);
    
    // Obtener sugerencias iniciales
    fetchSuggestions([]);
  }, []);
  
  // Scroll automático al recibir nuevos mensajes
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);
  
  // Función para enviar mensaje al backend
  const sendMessage = async () => {
    if (!inputValue.trim() && !isVoiceRecording) return;
    
    // Crear mensaje del usuario
    const newUserMessage: Message = {
      id: Date.now().toString(),
      text: inputValue.trim(),
      sender: 'user',
      timestamp: new Date(),
      type: 'text'
    };
    
    // Actualizar la UI inmediatamente
    setMessages(prev => [...prev, newUserMessage]);
    setInputValue('');
    setIsLoading(true);
    
    try {
      // Preparar los mensajes en formato para la API
      const chatMessages = messages.concat(newUserMessage).map(msg => ({
        role: msg.sender,
        content: msg.text
      }));
      
      // Enviar al backend
      const response = await apiRequest('POST', '/api/chat', { messages: chatMessages });
      const data = await response.json();
      
      // Crear mensaje de respuesta del asistente
      const assistantResponse: Message = {
        id: Date.now().toString(),
        text: data.message.content,
        sender: 'assistant',
        timestamp: new Date(),
        type: 'text'
      };
      
      // Agregar botones si están presentes
      if (data.buttons && data.buttons.length > 0) {
        assistantResponse.type = 'buttons';
        assistantResponse.buttons = data.buttons;
      }
      
      // Actualizar mensajes y obtener nuevas sugerencias
      setMessages(prev => [...prev, assistantResponse]);
      fetchSuggestions(chatMessages.concat({ role: 'assistant', content: data.message.content }));
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudo enviar el mensaje. Por favor, intenta de nuevo.',
        variant: 'destructive'
      });
      console.error('Error enviando mensaje:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Manejar acción de botón
  const handleButtonAction = async (action: string) => {
    // Preparar los mensajes en formato para la API
    const chatMessages = messages.map(msg => ({
      role: msg.sender,
      content: msg.text
    }));
    
    setIsLoading(true);
    
    try {
      // Enviar la acción al backend
      const response = await apiRequest('POST', '/api/chat/action', { 
        action,
        context: chatMessages
      });
      const data = await response.json();
      
      // Crear mensaje de respuesta del asistente
      const assistantResponse: Message = {
        id: Date.now().toString(),
        text: data.message.content,
        sender: 'assistant',
        timestamp: new Date(),
        type: 'text'
      };
      
      // Agregar botones si están presentes
      if (data.buttons && data.buttons.length > 0) {
        assistantResponse.type = 'buttons';
        assistantResponse.buttons = data.buttons;
      }
      
      // Actualizar mensajes y obtener nuevas sugerencias
      setMessages(prev => [...prev, assistantResponse]);
      fetchSuggestions(chatMessages.concat({ role: 'assistant', content: data.message.content }));
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudo procesar la acción. Por favor, intenta de nuevo.',
        variant: 'destructive'
      });
      console.error('Error procesando acción:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Obtener sugerencias del backend
  const fetchSuggestions = async (chatMessages: { role: string, content: string }[]) => {
    try {
      const response = await apiRequest('POST', '/api/chat/suggest', { messages: chatMessages });
      const data = await response.json();
      setSuggestions(data.suggestions || []);
    } catch (error) {
      console.error('Error obteniendo sugerencias:', error);
    }
  };
  
  // Función para manejar entrada de voz (simulada)
  const handleVoiceInput = () => {
    setIsVoiceRecording(!isVoiceRecording);
    if (isVoiceRecording) {
      // Aquí iría la lógica para detener la grabación y procesar el audio
      toast({
        title: 'Grabación finalizada',
        description: 'Procesando tu mensaje de voz...'
      });
      
      // Simulamos un resultado después de un tiempo
      setTimeout(() => {
        setInputValue('¿Cómo puedo crear un nuevo avatar para mi stream?');
        setIsVoiceRecording(false);
      }, 1500);
    } else {
      toast({
        title: 'Grabando audio',
        description: 'Habla ahora...'
      });
    }
  };
  
  return (
    <div className="fixed bottom-20 right-4 w-80 md:w-[600px] h-[600px] bg-background border border-border rounded-lg shadow-lg flex flex-col overflow-hidden z-50">
      {/* Cabecera del chat */}
      <div className="bg-primary text-primary-foreground p-3 flex justify-between items-center">
        <h3 className="font-semibold">Asistente Live Studio AI</h3>
        <button onClick={onClose} className="text-primary-foreground hover:text-white transition-colors">
          <X size={20} />
        </button>
      </div>
      
      {/* Pestañas de navegación */}
      <Tabs defaultValue="chat" value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-3 h-10">
          <TabsTrigger value="chat">Chat</TabsTrigger>
          <TabsTrigger value="resources">Recursos</TabsTrigger>
          <TabsTrigger value="settings">Ajustes</TabsTrigger>
        </TabsList>
        
        {/* Contenido de la pestaña Chat */}
        <TabsContent value="chat" className="flex flex-col h-[500px]">
          {/* Mensajes */}
          <ScrollArea className="flex-1 p-3">
            <div className="space-y-4">
              {messages.map((message) => (
                <div 
                  key={message.id}
                  className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div 
                    className={`max-w-[80%] p-3 rounded-lg ${
                      message.sender === 'user' 
                        ? 'bg-primary text-primary-foreground ml-auto' 
                        : 'bg-secondary text-secondary-foreground'
                    }`}
                  >
                    {/* Verificar si el mensaje contiene un reporte de verificación */}
                    {message.sender === 'assistant' && 
                     (message.text.includes('PHASE 1 – CHAT INTERFACE & FUNCTIONALITY VERIFICATION') || 
                      message.text.includes('PHASE 1 – IDENTITY & CHAT PRESENCE') ||
                      message.text.includes('AGENT STATUS REPORT') ||
                      message.text.includes('FULL VERIFICATION REPORT') ||
                      message.text.includes('PHASE 2: FULL SIDE PANEL') ||
                      message.text.includes('MEGAPROMPT – PHASE 2')) ? (
                      <div className="verification-report-container">
                        {message.text.includes('AGENT STATUS REPORT') ? (
                          <VerificationReport report={message.text} type="setup" />
                        ) : message.text.includes('PHASE 1 – CHAT INTERFACE') || message.text.includes('PHASE 1 – IDENTITY') ? (
                          <VerificationReport report={message.text} type="chat" />
                        ) : message.text.includes('PHASE 2') || message.text.includes('MEGAPROMPT – PHASE 2') ? (
                          <VerificationReport report={message.text} type="phase2" />
                        ) : (
                          <VerificationReport report={message.text} type="full" />
                        )}
                      </div>
                    ) : (
                      <p className="text-sm">{message.text}</p>
                    )}
                    
                    {/* Renderizar botones si están presentes */}
                    {message.type === 'buttons' && message.buttons && message.buttons.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {message.buttons.map((btn, index) => (
                          <Button 
                            key={index}
                            variant="outline" 
                            size="sm"
                            onClick={() => handleButtonAction(btn.action)}
                            className="text-xs"
                          >
                            {btn.label}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              
              {/* Indicador de carga */}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-secondary text-secondary-foreground p-3 rounded-lg">
                    <div className="flex space-x-2">
                      <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Elemento para hacer scroll automático */}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>
          
          {/* Sugerencias */}
          {suggestions.length > 0 && !isLoading && (
            <div className="p-2 border-t border-border">
              <p className="text-xs text-muted-foreground mb-1">Sugerencias:</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {suggestions.map((suggestion, index) => (
                  <Button 
                    key={index} 
                    variant="secondary" 
                    size="sm" 
                    className="text-xs whitespace-nowrap"
                    onClick={() => {
                      setInputValue(suggestion.label);
                      setTimeout(() => sendMessage(), 100);
                    }}
                  >
                    {suggestion.label}
                  </Button>
                ))}
              </div>
            </div>
          )}
          
          {/* Input de mensaje */}
          <div className="p-3 border-t border-border flex items-center gap-2">
            <Button 
              variant={isVoiceRecording ? "destructive" : "ghost"} 
              size="icon"
              onClick={handleVoiceInput}
              className="shrink-0"
            >
              <Mic size={20} />
            </Button>
            
            <Input
              placeholder="Escribe un mensaje..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              className="flex-1"
              disabled={isLoading}
            />
            
            <Button 
              variant="ghost" 
              size="icon"
              disabled={!inputValue.trim() || isLoading}
              onClick={sendMessage}
              className="shrink-0"
            >
              <Send size={20} />
            </Button>
          </div>
        </TabsContent>
        
        {/* Contenido de la pestaña Recursos */}
        <TabsContent value="resources" className="h-[500px] p-4">
          <h3 className="font-semibold mb-2">Recursos útiles</h3>
          <p className="text-sm text-muted-foreground">
            Recursos en línea próximamente. Mientras tanto, pregunta directamente al asistente
            sobre creación de avatares, streaming, integración o buenas prácticas.
          </p>
        </TabsContent>
        
        {/* Contenido de la pestaña Ajustes */}
        <TabsContent value="settings" className="h-[500px] p-4 overflow-y-auto">
          <h3 className="font-semibold mb-4">Configuración del Asistente</h3>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Idioma</label>
              <select className="w-full p-2 mt-1 bg-background border border-border rounded-md">
                <option value="es">Español</option>
                <option value="en">Inglés</option>
                <option value="fr">Francés</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Voz del asistente</label>
              <select className="w-full p-2 mt-1 bg-background border border-border rounded-md">
                <option value="female">Femenina</option>
                <option value="male">Masculina</option>
                <option value="neutral">Neutral</option>
              </select>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Modo oscuro</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Notificaciones</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" defaultChecked />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
            
            {/* Sección de verificación del sistema */}
            <div className="mt-6 pt-4 border-t border-border">
              <h3 className="font-semibold mb-4">Verificación del Sistema</h3>
              <a 
                href="/verification" 
                className="text-primary hover:underline text-sm inline-block mb-4"
                target="_blank"
                rel="noopener noreferrer"
              >
                Ver Página de Verificación Completa ↗
              </a>
              <p className="text-sm text-muted-foreground mb-4">
                Ejecuta verificaciones del sistema para confirmar que todas las funcionalidades están operando correctamente.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    setActiveTab('chat');
                    const verificationMessage: Message = {
                      id: Date.now().toString(),
                      text: "Ejecuta una verificación chat fase 1",
                      sender: 'user',
                      timestamp: new Date(),
                      type: 'text'
                    };
                    setMessages(prev => [...prev, verificationMessage]);
                    
                    // Simulamos el envío al backend
                    setTimeout(() => {
                      setIsLoading(true);
                      sendMessage();
                    }, 100);
                  }}
                >
                  Verificación Chat (Fase 1)
                </Button>
                
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    setActiveTab('chat');
                    const verificationMessage: Message = {
                      id: Date.now().toString(),
                      text: "Verificación universal",
                      sender: 'user',
                      timestamp: new Date(),
                      type: 'text'
                    };
                    setMessages(prev => [...prev, verificationMessage]);
                    
                    // Simulamos el envío al backend
                    setTimeout(() => {
                      setIsLoading(true);
                      sendMessage();
                    }, 100);
                  }}
                >
                  Verificación Universal
                </Button>
                
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    setActiveTab('chat');
                    const verificationMessage: Message = {
                      id: Date.now().toString(),
                      text: "Realiza una verificación completa del sistema",
                      sender: 'user',
                      timestamp: new Date(),
                      type: 'text'
                    };
                    setMessages(prev => [...prev, verificationMessage]);
                    
                    // Simulamos el envío al backend
                    setTimeout(() => {
                      setIsLoading(true);
                      sendMessage();
                    }, 100);
                  }}
                >
                  Verificación Completa (5 fases)
                </Button>
                
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    setActiveTab('chat');
                    const verificationMessage: Message = {
                      id: Date.now().toString(),
                      text: "Verificación fase 2 panel lateral",
                      sender: 'user',
                      timestamp: new Date(),
                      type: 'text'
                    };
                    setMessages(prev => [...prev, verificationMessage]);
                    
                    // Simulamos el envío al backend
                    setTimeout(() => {
                      setIsLoading(true);
                      sendMessage();
                    }, 100);
                  }}
                >
                  Verificación Panel Lateral (Fase 2)
                </Button>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ChatWindow;