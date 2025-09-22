// Simulación del content-service (Go con Gin)
import { mediaProcessorService } from './mediaProcessor';

export interface ContentMetadata {
  id: string;
  userId: string;
  title: string;
  description: string;
  originalUrl: string;
  status: 'uploading' | 'processing' | 'ready' | 'failed';
  streamingUrls?: {
    [quality: string]: string;
  };
  duration?: number;
  fileSize?: number;
  createdAt: Date;
  updatedAt: Date;
  processingProgress?: number;
}

class ContentService {
  private content: Map<string, ContentMetadata> = new Map();
  private eventBus: EventTarget = new EventTarget();

  constructor() {
    // Suscribirse a eventos content.processed del media-processor-service
    mediaProcessorService.onContentProcessed(this.handleContentProcessed.bind(this));
    mediaProcessorService.onJobUpdate(this.handleJobUpdate.bind(this));
  }

  // POST /api/v1/content/upload - Endpoint público
  async uploadContent(userId: string, title: string, description: string, file: File): Promise<ContentMetadata> {
    const contentId = this.generateContentId();
    
    // Simular subida del archivo original a almacenamiento temporal
    const originalUrl = await this.uploadToTempStorage(file);
    
    // Crear metadatos iniciales en PostgreSQL (simulado)
    const metadata: ContentMetadata = {
      id: contentId,
      userId,
      title,
      description,
      originalUrl,
      status: 'uploading',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    this.content.set(contentId, metadata);
    console.log(`[CONTENT-SERVICE] Created content metadata for ${contentId}`);
    
    // Publicar evento en Kafka topic: content.uploaded
    await this.publishContentUploadedEvent(contentId, originalUrl, userId);
    
    // Actualizar estado a processing
    metadata.status = 'processing';
    metadata.processingProgress = 0;
    metadata.updatedAt = new Date();
    this.notifyContentUpdate(metadata);
    
    return metadata;
  }

  // GET /api/v1/content/{contentId} - Endpoint público
  getContent(contentId: string): ContentMetadata | null {
    return this.content.get(contentId) || null;
  }

  // Simula publicar evento en Kafka topic: content.uploaded
  private async publishContentUploadedEvent(contentId: string, originalUrl: string, userId: string) {
    console.log(`[KAFKA] Publishing to content.uploaded:`, { contentId, originalUrl, userId });
    
    // Iniciar procesamiento asíncrono
    await mediaProcessorService.processUploadedContent(contentId, originalUrl, userId);
  }

  // Handler para eventos content.processed del media-processor-service
  private handleContentProcessed(event: any) {
    const { contentId, processedVersions, completedAt } = event;
    const metadata = this.content.get(contentId);
    
    if (!metadata) {
      console.error(`[CONTENT-SERVICE] Content not found: ${contentId}`);
      return;
    }

    // Actualizar metadatos en PostgreSQL (simulado)
    metadata.status = 'ready';
    metadata.processingProgress = 100;
    metadata.streamingUrls = {};
    
    // Mapear las URLs de streaming por calidad
    processedVersions?.forEach((version: any) => {
      if (metadata.streamingUrls) {
        metadata.streamingUrls[version.quality] = version.url;
      }
    });
    
    metadata.updatedAt = new Date();
    
    console.log(`[CONTENT-SERVICE] Updated content ${contentId} to READY status`);
    console.log(`[CONTENT-SERVICE] Streaming URLs:`, metadata.streamingUrls);
    
    this.notifyContentUpdate(metadata);
  }

  // Handler para actualizaciones de progreso
  private handleJobUpdate(job: any) {
    const metadata = this.content.get(job.contentId);
    if (metadata) {
      metadata.processingProgress = job.progress;
      metadata.updatedAt = new Date();
      
      if (job.status === 'failed') {
        metadata.status = 'failed';
      }
      
      this.notifyContentUpdate(metadata);
    }
  }

  // Simula subida a almacenamiento temporal
  private async uploadToTempStorage(file: File): Promise<string> {
    // Simular tiempo de subida
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));
    
    // En un entorno real, esto sería la URL del almacenamiento temporal
    return `https://trend-temp-storage.googleapis.com/temp/${Date.now()}_${file.name}`;
  }

  private generateContentId(): string {
    return `content_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private notifyContentUpdate(metadata: ContentMetadata) {
    this.eventBus.dispatchEvent(new CustomEvent('content.updated', { detail: metadata }));
  }

  // API pública para suscribirse a actualizaciones
  onContentUpdate(callback: (metadata: ContentMetadata) => void) {
    this.eventBus.addEventListener('content.updated', (event: any) => {
      callback(event.detail);
    });
  }

  // Obtener todo el contenido de un usuario
  getUserContent(userId: string): ContentMetadata[] {
    return Array.from(this.content.values()).filter(content => content.userId === userId);
  }

  // Obtener contenido listo para streaming
  getReadyContent(): ContentMetadata[] {
    return Array.from(this.content.values()).filter(content => content.status === 'ready');
  }
}

// Singleton instance
export const contentService = new ContentService();