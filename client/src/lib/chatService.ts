import { apiRequest } from "./queryClient";

// Definir tipos para los mensajes del chat
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatResponse {
  message: ChatMessage;
  buttons?: { label: string; action: string }[];
}

// Clase para manejar el historial de conversación
export class ConversationHistory {
  private messages: ChatMessage[] = [];
  private maxLength: number = 20;

  constructor(systemPrompt?: string) {
    // Inicializar con un mensaje del sistema si se proporciona
    if (systemPrompt) {
      this.addMessage({
        role: 'system',
        content: systemPrompt
      });
    }
  }

  // Agregar un mensaje a la conversación
  addMessage(message: ChatMessage): void {
    this.messages.push(message);
    
    // Mantener el historial dentro del límite
    if (this.messages.length > this.maxLength) {
      // Mantener el mensaje del sistema si existe
      const systemMessage = this.messages.find(m => m.role === 'system');
      
      // Eliminar mensajes antiguos, pero preservar el mensaje del sistema
      this.messages = this.messages.slice(this.messages.length - this.maxLength);
      
      // Asegurarse de que el mensaje del sistema esté al principio
      if (systemMessage && !this.messages.find(m => m.role === 'system')) {
        this.messages.unshift(systemMessage);
      }
    }
  }

  // Obtener todos los mensajes
  getMessages(): ChatMessage[] {
    return [...this.messages];
  }

  // Limpiar el historial pero mantener el mensaje del sistema
  clear(): void {
    const systemMessage = this.messages.find(m => m.role === 'system');
    this.messages = [];
    if (systemMessage) {
      this.messages.push(systemMessage);
    }
  }
}

// Clase principal para interactuar con Vertex AI
export class ChatService {
  private history: ConversationHistory;
  
  constructor() {
    // Establecer un prompt del sistema para guiar el comportamiento del asistente
    const systemPrompt = `
      Eres Live Studio AI, el asistente oficial de la plataforma Live Studio.
      Tu función es ayudar a los usuarios a crear y gestionar avatares, configurar transmisiones en vivo, 
      y utilizar todas las funciones de la plataforma. Responde siempre de manera clara y concisa.
      Proporciona respuestas informativas y útiles relacionadas con la creación de avatares y transmisiones.
    `;
    
    this.history = new ConversationHistory(systemPrompt);
  }
  
  // Método para enviar un mensaje al asistente
  async sendMessage(message: string): Promise<ChatResponse> {
    // Guardar el mensaje del usuario en el historial
    this.history.addMessage({
      role: 'user',
      content: message
    });
    
    try {
      // En producción, aquí se haría la llamada a la API de Vertex AI
      // Por ahora simulamos la respuesta para el desarrollo inicial del UI
      
      // Simular un tiempo de respuesta
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Generar una respuesta basada en palabras clave en el mensaje
      let response: ChatResponse;
      
      if (message.toLowerCase().includes('avatar') || message.toLowerCase().includes('crear')) {
        response = {
          message: {
            role: 'assistant',
            content: 'Puedo ayudarte a crear un nuevo avatar para tu stream. ¿Qué tipo de avatar te gustaría crear?'
          },
          buttons: [
            { label: 'Avatar Presentador', action: 'create_presenter_avatar' },
            { label: 'Avatar Anime', action: 'create_anime_avatar' },
            { label: 'Avatar Realista', action: 'create_realistic_avatar' }
          ]
        };
      } else if (message.toLowerCase().includes('stream') || message.toLowerCase().includes('transmisión')) {
        response = {
          message: {
            role: 'assistant',
            content: 'Puedo ayudarte a configurar una nueva transmisión en vivo. ¿Qué plataforma te interesa?'
          },
          buttons: [
            { label: 'YouTube', action: 'setup_youtube_stream' },
            { label: 'Twitch', action: 'setup_twitch_stream' },
            { label: 'Personalizado RTMP', action: 'setup_custom_rtmp' }
          ]
        };
      } else {
        response = {
          message: {
            role: 'assistant',
            content: 'Entiendo. ¿En qué más puedo ayudarte con tus avatares o transmisiones en vivo?'
          }
        };
      }
      
      // Guardar la respuesta del asistente en el historial
      this.history.addMessage(response.message);
      
      return response;
      
      // En producción, el código sería similar a esto:
      /*
      const result = await apiRequest('POST', '/api/chat', {
        messages: this.history.getMessages()
      });
      
      if (result.ok) {
        const data = await result.json();
        this.history.addMessage(data.message);
        return data;
      } else {
        throw new Error('Error al comunicarse con el asistente');
      }
      */
    } catch (error) {
      console.error('Error en el chat:', error);
      
      // En caso de error, proporcionar una respuesta de error
      const errorResponse: ChatResponse = {
        message: {
          role: 'assistant',
          content: 'Lo siento, parece que ha ocurrido un error. Por favor, inténtalo de nuevo más tarde.'
        }
      };
      
      this.history.addMessage(errorResponse.message);
      return errorResponse;
    }
  }
  
  // Método para procesar una acción de botón
  async handleButtonAction(action: string): Promise<ChatResponse> {
    // Simular el procesamiento de la acción
    this.history.addMessage({
      role: 'user',
      content: `[Acción seleccionada: ${action}]`
    });
    
    // En producción, aquí se haría la llamada a la API correspondiente según la acción
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const response: ChatResponse = {
      message: {
        role: 'assistant',
        content: `Perfecto, vamos a proceder con la acción: ${action}. ¿Hay algo específico que quieras personalizar?`
      }
    };
    
    this.history.addMessage(response.message);
    return response;
  }
  
  // Obtener el historial de conversación
  getConversationHistory(): ChatMessage[] {
    return this.history.getMessages();
  }
  
  // Limpiar el historial de conversación
  clearHistory(): void {
    this.history.clear();
  }
}

// Exportar una instancia única del servicio
export const chatService = new ChatService();