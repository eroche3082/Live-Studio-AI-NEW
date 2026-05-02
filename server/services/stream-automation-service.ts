import { storage } from '../storage';
import { rtmpService } from './rtmp-service';
import { Show, Stream, InsertStream } from '@shared/schema';

/**
 * Servicio para la automatización de transmisiones 24/7
 * - Programación de transmisiones
 * - Bucles de contenido automatizados
 * - Rotación de segmentos
 */
export class StreamAutomationService {
  private activeAutomations: Map<number, NodeJS.Timeout> = new Map();
  
  /**
   * Crea una transmisión automatizada 24/7 basada en un show
   * @param userId ID del usuario
   * @param showId ID del show a transmitir en bucle
   * @param title Título de la transmisión
   * @param description Descripción de la transmisión
   * @returns Información de la transmisión creada
   */
  async create24_7Stream(
    userId: number,
    showId: number,
    title: string,
    description: string
  ): Promise<Stream> {
    // Verificar que el show existe
    const show = await storage.getShow(showId);
    if (!show) {
      throw new Error(`El show ${showId} no existe`);
    }
    
    // Crear transmisión con el servicio RTMP
    const stream = await rtmpService.createStream(
      userId,
      title,
      description,
      show.avatarId,
      showId
    );
    
    // Marcar la transmisión como automatizada
    const automationData = {
      isAutomated: true,
      loopEnabled: true,
      automationSettings: {
        schedule: 'continuous', // continuous, daily, weekly
        segmentOrder: 'sequential', // sequential, random
        transitionType: 'smooth', // smooth, cut, fade
        restartOnFailure: true
      }
    };
    
    // Actualizar con los ajustes de automatización
    const updatedStream = await storage.updateStream(stream.id, automationData);
    
    // Iniciar la automatización (simular inicio del bucle infinito)
    this.startStreamAutomation(updatedStream.id);
    
    return updatedStream;
  }
  
  /**
   * Inicia la automatización de una transmisión
   * @param streamId ID de la transmisión
   */
  async startStreamAutomation(streamId: number): Promise<void> {
    const stream = await storage.getStream(streamId);
    if (!stream) {
      throw new Error(`La transmisión ${streamId} no existe`);
    }
    
    // Establecer estado como "live"
    await rtmpService.updateStreamStatus(streamId, 'live');
    
    // Simular un bucle que monitoriza y mantiene la transmisión activa
    // En un entorno real, esto sería un proceso separado o un worker
    const interval = setInterval(async () => {
      try {
        // Verificar si la transmisión sigue activa
        const currentStream = await storage.getStream(streamId);
        
        if (!currentStream || currentStream.status !== 'live') {
          // Si la transmisión ya no está activa o fue detenida, detener la automatización
          this.stopStreamAutomation(streamId);
          return;
        }
        
        // Aquí iría la lógica para verificar salud de la transmisión,
        // rotar contenido, etc.
        console.log(`Stream automation running for stream ${streamId}`);
        
        // Actualizar métricas (simulación)
        const viewerIncrement = Math.floor(Math.random() * 5); // 0-4 nuevos viewers
        await storage.updateStream(streamId, {
          viewers: (currentStream.viewers || 0) + viewerIncrement,
          maxViewers: Math.max((currentStream.maxViewers || 0), (currentStream.viewers || 0) + viewerIncrement)
        });
        
      } catch (error) {
        console.error(`Error en automatización de stream ${streamId}:`, error);
      }
    }, 60000); // Comprobar cada minuto
    
    // Guardar referencia al intervalo para poder detenerlo después
    this.activeAutomations.set(streamId, interval);
  }
  
  /**
   * Detiene la automatización de una transmisión
   * @param streamId ID de la transmisión
   */
  async stopStreamAutomation(streamId: number): Promise<void> {
    // Detener el intervalo de automatización
    const interval = this.activeAutomations.get(streamId);
    if (interval) {
      clearInterval(interval);
      this.activeAutomations.delete(streamId);
    }
    
    try {
      // Marcar la transmisión como finalizada
      await rtmpService.updateStreamStatus(streamId, 'ended');
    } catch (error) {
      console.error(`Error finalizando automatización de stream ${streamId}:`, error);
    }
  }
  
  /**
   * Programa una transmisión automatizada para iniciar en una fecha específica
   * @param userId ID del usuario
   * @param showId ID del show
   * @param startDate Fecha y hora de inicio
   * @param duration Duración en minutos
   * @param title Título de la transmisión
   * @param description Descripción de la transmisión
   * @returns Información de la transmisión programada
   */
  async scheduleStream(
    userId: number,
    showId: number,
    startDate: Date,
    duration: number,
    title: string,
    description: string
  ): Promise<Stream> {
    // Verificar que el show existe
    const show = await storage.getShow(showId);
    if (!show) {
      throw new Error(`El show ${showId} no existe`);
    }
    
    // Crear transmisión con estado "scheduled"
    const streamData: InsertStream = {
      userId,
      title,
      description,
      streamKey: rtmpService.generateStreamKey(),
      rtmpUrl: process.env.RTMP_BASE_URL || 'rtmp://streaming.livestudio.ai/live',
      playbackUrl: `https://streaming.livestudio.ai/live/${rtmpService.generateStreamKey()}`,
      status: 'scheduled',
      startedAt: null,
      endedAt: null,
      avatarId: show.avatarId || null,
      showId,
      viewers: 0,
      maxViewers: 0,
      duration: 0,
      scheduledStartTime: startDate,
      scheduledDuration: duration
    };
    
    const stream = await storage.createStream(streamData);
    
    // Calcular milisegundos hasta la hora de inicio
    const now = new Date();
    const msUntilStart = startDate.getTime() - now.getTime();
    
    // Si la fecha es en el futuro, programar inicio
    if (msUntilStart > 0) {
      // En una implementación real, esto sería un job en una cola de tareas
      // como Bull o similar, no un setTimeout que se perdería al reiniciar el servidor
      setTimeout(() => {
        this.startStreamAutomation(stream.id)
          .catch(err => console.error(`Error iniciando transmisión programada ${stream.id}:`, err));
        
        // Programar finalización si hay duración definida
        if (duration > 0) {
          setTimeout(() => {
            this.stopStreamAutomation(stream.id)
              .catch(err => console.error(`Error finalizando transmisión programada ${stream.id}:`, err));
          }, duration * 60 * 1000);
        }
      }, msUntilStart);
    }
    
    return stream;
  }
  
  /**
   * Obtiene todas las transmisiones automatizadas activas de un usuario
   * @param userId ID del usuario
   * @returns Lista de transmisiones automatizadas
   */
  async getActiveAutomatedStreams(userId: number): Promise<Stream[]> {
    const streams = await storage.getStreamsByUserId(userId);
    return streams.filter(stream => 
      (stream.status === 'live' || stream.status === 'scheduled') && 
      stream.isAutomated === true
    );
  }
  
  /**
   * Configura los ajustes de automatización de una transmisión
   * @param streamId ID de la transmisión
   * @param settings Ajustes de automatización
   * @returns Transmisión actualizada
   */
  async updateAutomationSettings(
    streamId: number,
    settings: {
      loopEnabled?: boolean;
      schedule?: 'continuous' | 'daily' | 'weekly';
      segmentOrder?: 'sequential' | 'random';
      transitionType?: 'smooth' | 'cut' | 'fade';
      restartOnFailure?: boolean;
    }
  ): Promise<Stream> {
    const stream = await storage.getStream(streamId);
    if (!stream) {
      throw new Error(`La transmisión ${streamId} no existe`);
    }
    
    // Actualizar configuración
    const updatedSettings = {
      isAutomated: true,
      automationSettings: {
        ...(stream.automationSettings || {}),
        ...settings
      }
    };
    
    return await storage.updateStream(streamId, updatedSettings);
  }
}

// Exportar instancia singleton del servicio
export const streamAutomationService = new StreamAutomationService();