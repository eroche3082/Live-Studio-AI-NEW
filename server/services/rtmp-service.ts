import { storage } from '../storage';
import { InsertStream, Stream } from '@shared/schema';

/**
 * Servicio para gestionar transmisiones RTMP y compatibilidad con OBS
 */
export class RTMPService {
  /**
   * Crea una nueva transmisión
   */
  async createStream(
    userId: number,
    title: string,
    description: string = '',
    avatarId: number | null = null,
    showId: number | null = null
  ): Promise<Stream> {
    const streamKey = this.generateStreamKey();
    const rtmpUrl = process.env.RTMP_BASE_URL || 'rtmp://streaming.livestudio.ai/live';
    
    const streamData: InsertStream = {
      userId,
      title,
      status: 'created',
      streamKey,
      rtmpUrl,
      playbackUrl: `https://streaming.livestudio.ai/live/${streamKey}`,
      showId,
      viewers: 0,
      maxViewers: 0,
      duration: 0
    };
    
    return await storage.createStream(streamData);
  }
  
  /**
   * Genera una clave de transmisión única
   */
  generateStreamKey(): string {
    return 'ls-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now().toString(36);
  }
  
  /**
   * Regenera la clave de transmisión para una transmisión existente
   */
  async regenerateStreamKey(streamId: number): Promise<Stream> {
    const stream = await storage.getStream(streamId);
    if (!stream) {
      throw new Error(`La transmisión ${streamId} no existe`);
    }
    
    const streamKey = this.generateStreamKey();
    const rtmpUrl = process.env.RTMP_BASE_URL || 'rtmp://streaming.livestudio.ai/live';
    
    return await storage.updateStream(streamId, {
      streamKey,
      rtmpUrl,
      playbackUrl: `https://streaming.livestudio.ai/live/${streamKey}`
    });
  }
  
  /**
   * Actualiza el estado de una transmisión
   */
  async updateStreamStatus(streamId: number, status: string): Promise<Stream> {
    if (!['created', 'scheduled', 'live', 'ended'].includes(status)) {
      throw new Error(`Estado no válido: ${status}`);
    }
    
    return await storage.updateStreamStatus(streamId, status);
  }
  
  /**
   * Obtiene las transmisiones en vivo actuales
   */
  async getLiveStreams(): Promise<Stream[]> {
    // En una implementación real, esto consultaría el servidor RTMP para verificar transmisiones activas
    try {
      // Simulamos obtener una lista de streams activos de la base de datos
      const streams = await storage.getStreamsByStatus('live');
      return streams;
    } catch (error) {
      console.error('Error getting live streams:', error);
      return [];
    }
  }
  
  /**
   * Obtiene instrucciones para configurar OBS para una transmisión específica
   */
  async getOBSInstructions(streamId: number): Promise<{
    streamId: number;
    rtmpUrl: string;
    streamKey: string;
    instructions: string[];
  }> {
    const stream = await storage.getStream(streamId);
    if (!stream) {
      throw new Error(`La transmisión ${streamId} no existe`);
    }
    
    return {
      streamId: stream.id,
      rtmpUrl: stream.rtmpUrl || 'rtmp://streaming.livestudio.ai/live',
      streamKey: stream.streamKey || this.generateStreamKey(),
      instructions: [
        'Descarga e instala OBS Studio desde obsproject.com',
        'Abre OBS y ve a Ajustes > Stream',
        'Selecciona "Personalizado" como Servicio',
        'Copia la URL del servidor RTMP y pégala en "Servidor"',
        'Copia la clave de transmisión y pégala en "Clave de transmisión"',
        'Configura tus fuentes de video y audio',
        'Haz clic en "Iniciar transmisión" cuando estés listo'
      ]
    };
  }
  
  /**
   * Verifica el estado de una transmisión en el servidor RTMP
   */
  async isStreamActive(streamId: number): Promise<boolean> {
    // En una implementación real, esto verificaría con el servidor RTMP
    const stream = await storage.getStream(streamId);
    return stream?.status === 'live';
  }
}

export const rtmpService = new RTMPService();