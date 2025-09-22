// Feature Engineering Service V1 - Simulación del microservicio de ingeniería de características (Python)
import { featureStore, InteractionEvent, ContentFeatures } from './featureStore';

export interface UserInteractionProfile {
  userId: string;
  totalViews: number;
  totalLikes: number;
  totalShares: number;
  totalComments: number;
  preferredCategories: string[];
  averageEngagementRate: number;
  lastActive: Date;
}

export interface ContentProfile {
  contentId: string;
  authorId: string;
  category: string;
  hashtags: string[];
  engagementScore: number;
  viralityScore: number;
  freshnessFactor: number;
  qualityScore: number;
}

export interface MLDatasetRow {
  userId: string;
  contentId: string;
  interactionType: 'like' | 'view' | 'share' | 'comment' | 'follow';
  timestamp: Date;
}

export interface MLDataset {
  rows: MLDatasetRow[];
  totalRows: number;
  generatedAt: Date;
  timeWindow: {
    startTime: Date;
    endTime: Date;
  };
}

export interface CloudStorageConfig {
  provider: 'aws' | 'gcp' | 'azure';
  bucket: string;
  region?: string;
  accessKey?: string;
  secretKey?: string;
}

// Simulación del feature-engineering-service (Python con Pandas/Spark)
class FeatureEngineeringService {
  private interactionHistory: InteractionEvent[] = [];
  private batchBuffer: InteractionEvent[] = []; // Buffer para procesamiento en lotes
  private kafka: FeatureKafkaSimulator = new FeatureKafkaSimulator();
  private eventBus: EventTarget = new EventTarget();
  private cloudStorage: CloudStorageSimulator = new CloudStorageSimulator();
  private lastBatchProcessing: Date = new Date();
  private readonly BATCH_INTERVAL_HOURS = 1; // Procesar cada hora

  constructor() {
    this.setupKafkaConsumers();
    this.startPeriodicProcessing();
    this.startBatchProcessor();
  }

  // Configurar consumidores de Kafka
  private setupKafkaConsumers() {
    // Consumir eventos de interacción
    this.kafka.subscribe('user.interacted', (event: InteractionEvent) => {
      console.log(`[FEATURE-ENGINEERING] Consumed user.interacted for batch processing:`, event);
      this.addToBatch(event);
    });

    // Consumir eventos de seguimiento
    this.kafka.subscribe('user.followed', (event: any) => {
      console.log(`[FEATURE-ENGINEERING] Consumed user.followed for batch processing:`, event);
      const interactionEvent: InteractionEvent = {
        userId: event.followerUserId,
        contentId: `user:${event.followingUserId}`,
        interactionType: 'like', // Follow es similar a un like fuerte
        timestamp: event.timestamp
      };
      this.addToBatch(interactionEvent);
    });

    // Consumir eventos de contenido procesado
    this.kafka.subscribe('content.processed', (event: any) => {
      console.log(`[FEATURE-ENGINEERING] Consumed content.processed for indexing:`, event);
      // Este evento se usa para indexar contenido, no para dataset de entrenamiento
    });
    
    // Consumir eventos de comentarios
    this.kafka.subscribe('comment.posted', (event: any) => {
      console.log(`[FEATURE-ENGINEERING] Consumed comment.posted for batch processing:`, event);
      const interactionEvent: InteractionEvent = {
        userId: event.authorUserId,
        contentId: event.contentId,
        interactionType: 'comment',
        timestamp: event.timestamp
      };
      this.addToBatch(interactionEvent);
    });
  }

  // Añadir evento al buffer de procesamiento en lotes
  private addToBatch(event: InteractionEvent) {
    this.batchBuffer.push(event);
    console.log(`[FEATURE-ENGINEERING] Added to batch buffer. Total events in buffer: ${this.batchBuffer.length}`);
  }

  // Procesador de lotes que se ejecuta cada hora
  private startBatchProcessor() {
    setInterval(() => {
      this.processBatch();
    }, this.BATCH_INTERVAL_HOURS * 60 * 60 * 1000); // Cada hora en producción, cada minuto para demo
    
    console.log(`[FEATURE-ENGINEERING] Batch processor started. Will process every ${this.BATCH_INTERVAL_HOURS} hour(s)`);
  }

  // Procesar lote de eventos acumulados
  private async processBatch() {
    if (this.batchBuffer.length === 0) {
      console.log(`[FEATURE-ENGINEERING] No events in batch buffer to process`);
      return;
    }

    const batchStartTime = this.lastBatchProcessing;
    const batchEndTime = new Date();
    const eventsToProcess = [...this.batchBuffer];
    
    console.log(`[FEATURE-ENGINEERING] Starting batch processing of ${eventsToProcess.length} events`);
    console.log(`[FEATURE-ENGINEERING] Time window: ${batchStartTime.toISOString()} to ${batchEndTime.toISOString()}`);

    try {
      // Paso 1: Limpiar y normalizar datos (simula Pandas DataFrame)
      const cleanedData = this.cleanAndNormalizeData(eventsToProcess);
      console.log(`[FEATURE-ENGINEERING] Cleaned ${cleanedData.length} events (removed ${eventsToProcess.length - cleanedData.length} invalid events)`);

      // Paso 2: Generar dataset estructurado
      const dataset = this.generateMLDataset(cleanedData, batchStartTime, batchEndTime);
      console.log(`[FEATURE-ENGINEERING] Generated ML dataset with ${dataset.totalRows} rows`);

      // Paso 3: Exportar a formato Parquet (simulado)
      const filename = this.generateFilename(batchEndTime);
      await this.exportDataset(dataset, filename);

      // Paso 4: Subir a almacenamiento en la nube
      await this.uploadToCloud(filename, dataset);

      // Paso 5: Limpiar buffer procesado
      this.batchBuffer = [];
      this.lastBatchProcessing = batchEndTime;
      
      // Notificar que hay un nuevo dataset disponible
      this.eventBus.dispatchEvent(new CustomEvent('dataset.generated', { 
        detail: { dataset, filename, uploadedAt: new Date() }
      }));

    } catch (error) {
      console.error(`[FEATURE-ENGINEERING] Batch processing failed:`, error);
    }
  }

  // Limpiar y normalizar datos (simula Pandas DataFrame processing)
  private cleanAndNormalizeData(events: InteractionEvent[]): InteractionEvent[] {
    console.log(`[FEATURE-ENGINEERING] Cleaning and normalizing ${events.length} events...`);
    
    return events.filter(event => {
      // Filtrar eventos inválidos
      if (!event.userId || !event.contentId || !event.interactionType || !event.timestamp) {
        console.warn(`[FEATURE-ENGINEERING] Filtering invalid event:`, event);
        return false;
      }
      
      // Normalizar IDs (asegurar formato consistente)
      event.userId = event.userId.toString().trim();
      event.contentId = event.contentId.toString().trim();
      
      // Filtrar interacciones muy antiguas (más de 7 días)
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      if (event.timestamp < sevenDaysAgo) {
        return false;
      }
      
      return true;
    });
  }

  // Generar dataset estructurado para ML
  private generateMLDataset(events: InteractionEvent[], startTime: Date, endTime: Date): MLDataset {
    const rows: MLDatasetRow[] = events.map(event => ({
      userId: event.userId,
      contentId: event.contentId,
      interactionType: event.interactionType,
      timestamp: event.timestamp
    }));

    // Deduplicar interacciones idénticas en el mismo timestamp
    const uniqueRows = this.deduplicateRows(rows);

    return {
      rows: uniqueRows,
      totalRows: uniqueRows.length,
      generatedAt: new Date(),
      timeWindow: {
        startTime,
        endTime
      }
    };
  }

  // Deduplicar filas idénticas
  private deduplicateRows(rows: MLDatasetRow[]): MLDatasetRow[] {
    const seen = new Set<string>();
    return rows.filter(row => {
      const key = `${row.userId}:${row.contentId}:${row.interactionType}:${row.timestamp.getTime()}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  // Generar nombre de archivo con timestamp
  private generateFilename(timestamp: Date): string {
    const year = timestamp.getFullYear();
    const month = String(timestamp.getMonth() + 1).padStart(2, '0');
    const day = String(timestamp.getDate()).padStart(2, '0');
    const hour = String(timestamp.getHours()).padStart(2, '0');
    
    return `datasets/training/${year}-${month}-${day}-${hour}.parquet`;
  }

  // Exportar dataset a archivo (simula conversión a Parquet)
  private async exportDataset(dataset: MLDataset, filename: string): Promise<void> {
    console.log(`[FEATURE-ENGINEERING] Exporting dataset to ${filename}...`);
    
    // Simular tiempo de procesamiento de Pandas/PyArrow
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));
    
    // En un entorno real, aquí se usaría:
    // df = pd.DataFrame(dataset.rows)
    // df.to_parquet(filename, engine='pyarrow')
    
    console.log(`[FEATURE-ENGINEERING] Dataset exported successfully. Size: ${dataset.totalRows} rows`);
  }

  // Subir archivo a almacenamiento en la nube
  private async uploadToCloud(filename: string, dataset: MLDataset): Promise<void> {
    console.log(`[FEATURE-ENGINEERING] Uploading ${filename} to cloud storage...`);
    
    const config: CloudStorageConfig = {
      provider: 'aws',
      bucket: 'trend-ml-datasets',
      region: 'us-west-2'
    };
    
    try {
      await this.cloudStorage.upload(filename, dataset, config);
      console.log(`[FEATURE-ENGINEERING] Successfully uploaded to ${config.provider}://${config.bucket}/${filename}`);
    } catch (error) {
      console.error(`[FEATURE-ENGINEERING] Cloud upload failed:`, error);
      throw error;
    }
  }

  // Procesar evento de interacción
  private async processInteractionEvent(event: InteractionEvent) { // Mantener para compatibilidad
    // Agregar al historial de interacciones
    this.interactionHistory.push(event);
    
    // Mantener solo los últimos 30 días de historia
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    this.interactionHistory = this.interactionHistory.filter(
      interaction => interaction.timestamp > thirtyDaysAgo
    );

    // También agregar al batch para procesamiento
    this.addToBatch(event);
  }

  // Generar dataset para entrenamiento de ML (simula Pandas/Spark)
  async generateMLDataset(): Promise<MLDataset> { // Mantener para compatibilidad
    const cleanedData = this.cleanAndNormalizeData(this.interactionHistory);
    return this.generateMLDataset(cleanedData, new Date(Date.now() - 24 * 60 * 60 * 1000), new Date());
  }

  // Procesamiento periódico (simula cron job cada hora)
  private startPeriodicProcessing() {
    setInterval(async () => {
      console.log(`[FEATURE-ENGINEERING] Starting periodic maintenance...`);
      
      // Limpiar historial de interacciones antiguas
      this.cleanupOldInteractions();
      
      console.log(`[FEATURE-ENGINEERING] Periodic maintenance completed`);
    }, 60000); // Cada minuto para demo (en prod sería cada hora)
  }

  // Limpiar interacciones antiguas del historial
  private cleanupOldInteractions() {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const beforeCount = this.interactionHistory.length;
    this.interactionHistory = this.interactionHistory.filter(
      interaction => interaction.timestamp > thirtyDaysAgo
    );
    const afterCount = this.interactionHistory.length;
    
    if (beforeCount > afterCount) {
      console.log(`[FEATURE-ENGINEERING] Cleaned up ${beforeCount - afterCount} old interactions`);
    }
  }

  // Funciones auxiliares
  // API pública
  getBatchStatus() {
    return {
      bufferSize: this.batchBuffer.length,
      lastProcessing: this.lastBatchProcessing,
      nextProcessing: new Date(this.lastBatchProcessing.getTime() + this.BATCH_INTERVAL_HOURS * 60 * 60 * 1000),
      totalInteractions: this.interactionHistory.length
    };
  }

  onDatasetGenerated(callback: (dataset: MLDataset, filename: string) => void) {
    this.eventBus.addEventListener('dataset.generated', (event: any) => {
      callback(event.detail);
    });
  }

  getServiceStats() {
    return {
      totalInteractions: this.interactionHistory.length,
      batchBufferSize: this.batchBuffer.length,
      lastBatchProcessing: this.lastBatchProcessing,
      batchInterval: `${this.BATCH_INTERVAL_HOURS} hour(s)`
    };
  }

  // Método para publicar eventos (usado por otros servicios)
  publishEvent(topic: string, event: any) {
    this.kafka.publish(topic, event);
  }
}

// Simulador de Kafka para feature engineering
class FeatureKafkaSimulator {
  private topics: Map<string, ((event: any) => void)[]> = new Map();

  subscribe(topic: string, handler: (event: any) => void) {
    const handlers = this.topics.get(topic) || [];
    handlers.push(handler);
    this.topics.set(topic, handlers);
    console.log(`[FEATURE-KAFKA] Subscribed to topic: ${topic}`);
  }

  publish(topic: string, event: any) {
    const handlers = this.topics.get(topic) || [];
    console.log(`[FEATURE-KAFKA] Publishing to topic ${topic}:`, event);
    
    // Simular propagación asíncrona de eventos
    setTimeout(() => {
      handlers.forEach(handler => {
        try {
          handler(event);
        } catch (error) {
          console.error(`[FEATURE-KAFKA] Error in handler for topic ${topic}:`, error);
        }
      });
    }, 10); // 10ms delay para simular propagación de red
  }
}

// Simulador de almacenamiento en la nube
class CloudStorageSimulator {
  async upload(filename: string, dataset: MLDataset, config: CloudStorageConfig): Promise<void> {
    // Simular tiempo de subida basado en el tamaño del dataset
    const uploadTime = Math.min(dataset.totalRows * 10, 5000); // Max 5 segundos
    await new Promise(resolve => setTimeout(resolve, uploadTime));
    
    // Simular diferentes proveedores
    switch (config.provider) {
      case 'aws':
        console.log(`[CLOUD-STORAGE] Uploaded to S3: s3://${config.bucket}/${filename}`);
        break;
      case 'gcp':
        console.log(`[CLOUD-STORAGE] Uploaded to GCS: gs://${config.bucket}/${filename}`);
        break;
      case 'azure':
        console.log(`[CLOUD-STORAGE] Uploaded to Azure Blob: https://${config.bucket}.blob.core.windows.net/${filename}`);
        break;
    }
    
    // Simular metadatos del archivo subido
    const metadata = {
      size: dataset.totalRows * 150, // ~150 bytes por fila
      lastModified: new Date(),
      contentType: 'application/octet-stream', // Parquet
      etag: `"${Date.now().toString(36)}"`
    };
    
    console.log(`[CLOUD-STORAGE] Upload metadata:`, metadata);
  }
}

// Singleton instance
export const featureEngineeringService = new FeatureEngineeringService();