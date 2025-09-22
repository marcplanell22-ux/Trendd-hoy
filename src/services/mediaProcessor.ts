// Simulación del media-processor-service (Python FastAPI)
export interface VideoProcessingJob {
  contentId: string;
  originalUrl: string;
  userId: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress: number;
  processedVersions?: ProcessedVideo[];
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
}

export interface ProcessedVideo {
  quality: '1080p' | '720p' | '480p';
  url: string;
  size: number;
  duration: number;
}

// Simulación del consumidor de Kafka para content.uploaded
class MediaProcessorService {
  private processingQueue: Map<string, VideoProcessingJob> = new Map();
  private eventBus: EventTarget = new EventTarget();

  constructor() {
    this.startProcessingWorker();
  }

  // Simula el consumidor de Kafka que escucha content.uploaded
  async processUploadedContent(contentId: string, originalUrl: string, userId: string) {
    const job: VideoProcessingJob = {
      contentId,
      originalUrl,
      userId,
      status: 'queued',
      progress: 0
    };

    this.processingQueue.set(contentId, job);
    this.notifyJobUpdate(job);
    
    console.log(`[MEDIA-PROCESSOR] Received content.uploaded event for ${contentId}`);
    return job;
  }

  // Worker que procesa los jobs de forma asíncrona
  private async startProcessingWorker() {
    setInterval(() => {
      const queuedJobs = Array.from(this.processingQueue.values())
        .filter(job => job.status === 'queued');
      
      queuedJobs.forEach(job => this.processJob(job));
    }, 1000);
  }

  // Simula el procesamiento con FFmpeg
  private async processJob(job: VideoProcessingJob) {
    try {
      job.status = 'processing';
      job.startedAt = new Date();
      job.progress = 0;
      this.notifyJobUpdate(job);

      console.log(`[MEDIA-PROCESSOR] Starting transcoding for ${job.contentId}`);
      
      // Simular procesamiento de video con diferentes calidades
      const qualities = ['480p', '720p', '1080p'] as const;
      const processedVersions: ProcessedVideo[] = [];

      for (let i = 0; i < qualities.length; i++) {
        const quality = qualities[i];
        job.progress = Math.round(((i + 0.5) / qualities.length) * 100);
        this.notifyJobUpdate(job);

        // Simular tiempo de procesamiento (más tiempo para calidades altas)
        const processingTime = this.getProcessingTime(quality);
        await this.delay(processingTime);

        // Simular subida a cloud storage
        const cloudUrl = await this.uploadToCloudStorage(job.contentId, quality);
        
        const processedVideo: ProcessedVideo = {
          quality,
          url: cloudUrl,
          size: this.getEstimatedSize(quality),
          duration: 30 + Math.random() * 120 // Duración simulada
        };

        processedVersions.push(processedVideo);
        console.log(`[MEDIA-PROCESSOR] Completed ${quality} version for ${job.contentId}`);
      }

      job.processedVersions = processedVersions;
      job.status = 'completed';
      job.progress = 100;
      job.completedAt = new Date();
      this.notifyJobUpdate(job);

      // Publicar evento content.processed
      await this.publishContentProcessedEvent(job);
      
      console.log(`[MEDIA-PROCESSOR] Processing completed for ${job.contentId}`);
      
    } catch (error) {
      job.status = 'failed';
      job.error = error instanceof Error ? error.message : 'Unknown error';
      this.notifyJobUpdate(job);
      console.error(`[MEDIA-PROCESSOR] Failed to process ${job.contentId}:`, error);
    }
  }

  // Simula la integración con Google Cloud Storage / Amazon S3
  private async uploadToCloudStorage(contentId: string, quality: string): Promise<string> {
    // Simular tiempo de subida
    await this.delay(1000 + Math.random() * 2000);
    
    // En un entorno real, esto sería la URL real del bucket
    return `https://trend-media-storage.googleapis.com/media/${contentId}/${quality}.mp4`;
  }

  // Simula publicar evento en Kafka topic: content.processed
  private async publishContentProcessedEvent(job: VideoProcessingJob) {
    const event = {
      contentId: job.contentId,
      status: job.status,
      processedVersions: job.processedVersions,
      completedAt: job.completedAt
    };

    // En un entorno real, esto sería un producer de Kafka
    console.log(`[KAFKA] Publishing to content.processed:`, event);
    
    // Notificar al content-service para actualizar la base de datos
    this.eventBus.dispatchEvent(new CustomEvent('content.processed', { detail: event }));
  }

  private getProcessingTime(quality: string): number {
    // Simular tiempos de procesamiento realistas
    const times = {
      '480p': 3000 + Math.random() * 2000,
      '720p': 5000 + Math.random() * 3000,
      '1080p': 8000 + Math.random() * 4000
    };
    return times[quality as keyof typeof times];
  }

  private getEstimatedSize(quality: string): number {
    // Tamaños estimados en MB
    const sizes = {
      '480p': 10 + Math.random() * 5,
      '720p': 25 + Math.random() * 10,
      '1080p': 50 + Math.random() * 20
    };
    return Math.round(sizes[quality as keyof typeof sizes]);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private notifyJobUpdate(job: VideoProcessingJob) {
    this.eventBus.dispatchEvent(new CustomEvent('job.updated', { detail: job }));
  }

  // API pública para obtener el estado de un job
  getJobStatus(contentId: string): VideoProcessingJob | undefined {
    return this.processingQueue.get(contentId);
  }

  // Suscribirse a actualizaciones de jobs
  onJobUpdate(callback: (job: VideoProcessingJob) => void) {
    this.eventBus.addEventListener('job.updated', (event: any) => {
      callback(event.detail);
    });
  }

  // Suscribirse a eventos content.processed
  onContentProcessed(callback: (event: any) => void) {
    this.eventBus.addEventListener('content.processed', (event: any) => {
      callback(event.detail);
    });
  }
}

// Singleton instance
export const mediaProcessorService = new MediaProcessorService();