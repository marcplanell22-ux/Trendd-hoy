// Feature Store V1 - Simulación del agregador de características en tiempo real
export interface InteractionEvent {
  contentId: string;
  userId: string;
  interactionType: 'like' | 'view' | 'share' | 'comment';
  timestamp: Date;
}

export interface ContentFeatures {
  contentId: string;
  likes: number;
  views: number;
  shares: number;
  comments: number;
  lastUpdated: Date;
  createdAt: Date;
  trendScore?: number;
}

// Simulación del Feature Store con Redis + TTL
class FeatureStore {
  private store: Map<string, ContentFeatures> = new Map();
  private readonly TTL_HOURS = 48; // 48 horas TTL como especificado
  private eventBus: EventTarget = new EventTarget();

  constructor() {
    this.startCleanupWorker();
  }

  // Simula el consumidor de Kafka que escucha user.interacted
  async processInteractionEvent(event: InteractionEvent) {
    const key = `content:${event.contentId}:interactions`;
    
    // Obtener características existentes o crear nuevas
    let features = this.store.get(key) || {
      contentId: event.contentId,
      likes: 0,
      views: 0,
      shares: 0,
      comments: 0,
      lastUpdated: new Date(),
      createdAt: new Date() // En un sistema real, esto vendría de la base de datos
    };

    // Actualizar contadores según el tipo de interacción
    switch (event.interactionType) {
      case 'like':
        features.likes++;
        break;
      case 'view':
        features.views++;
        break;
      case 'share':
        features.shares++;
        break;
      case 'comment':
        features.comments++;
        break;
    }

    features.lastUpdated = new Date();
    
    // Simular escritura en Redis con TTL
    this.store.set(key, features);
    
    console.log(`[FEATURE-STORE] Updated ${key}:`, {
      likes: features.likes,
      views: features.views,
      shares: features.shares,
      comments: features.comments
    });

    // Notificar cambios para actualizaciones en tiempo real
    this.eventBus.dispatchEvent(new CustomEvent('features.updated', { 
      detail: { contentId: event.contentId, features } 
    }));
  }

  // Obtener características de contenido desde Redis (simulado)
  async getContentFeatures(contentId: string): Promise<ContentFeatures | null> {
    const key = `content:${contentId}:interactions`;
    const features = this.store.get(key);
    
    if (!features) return null;
    
    // Verificar TTL - si ha expirado, eliminar del store
    const hoursOld = (Date.now() - features.lastUpdated.getTime()) / (1000 * 60 * 60);
    if (hoursOld > this.TTL_HOURS) {
      this.store.delete(key);
      console.log(`[FEATURE-STORE] Expired data for ${key} (${hoursOld.toFixed(1)}h old)`);
      return null;
    }
    
    return features;
  }

  // Obtener múltiples características de contenido (batch operation)
  async getBatchContentFeatures(contentIds: string[]): Promise<Map<string, ContentFeatures>> {
    const results = new Map<string, ContentFeatures>();
    
    for (const contentId of contentIds) {
      const features = await this.getContentFeatures(contentId);
      if (features) {
        results.set(contentId, features);
      }
    }
    
    return results;
  }

  // Worker para limpiar datos expirados (simula TTL automático de Redis)
  private startCleanupWorker() {
    setInterval(() => {
      const now = Date.now();
      const expiredKeys: string[] = [];
      
      for (const [key, features] of this.store.entries()) {
        const hoursOld = (now - features.lastUpdated.getTime()) / (1000 * 60 * 60);
        if (hoursOld > this.TTL_HOURS) {
          expiredKeys.push(key);
        }
      }
      
      expiredKeys.forEach(key => {
        this.store.delete(key);
        console.log(`[FEATURE-STORE] Auto-cleanup expired key: ${key}`);
      });
      
      if (expiredKeys.length > 0) {
        console.log(`[FEATURE-STORE] Cleaned up ${expiredKeys.length} expired entries`);
      }
    }, 60000); // Ejecutar cada minuto
  }

  // API pública para suscribirse a actualizaciones
  onFeaturesUpdate(callback: (contentId: string, features: ContentFeatures) => void) {
    this.eventBus.addEventListener('features.updated', (event: any) => {
      callback(event.detail.contentId, event.detail.features);
    });
  }

  // Estadísticas del Feature Store
  getStoreStats() {
    return {
      totalEntries: this.store.size,
      entries: Array.from(this.store.entries()).map(([key, features]) => ({
        key,
        features,
        ageHours: (Date.now() - features.lastUpdated.getTime()) / (1000 * 60 * 60)
      }))
    };
  }

  // Simular datos iniciales para contenido existente
  async seedInitialData(contentItems: any[]) {
    for (const content of contentItems) {
      // Simular algunas interacciones iniciales
      const initialViews = content.views || Math.floor(Math.random() * 10000);
      const initialLikes = content.likes || Math.floor(Math.random() * initialViews * 0.1);
      const initialShares = content.shares || Math.floor(Math.random() * initialLikes * 0.05);
      const initialComments = content.comments || Math.floor(Math.random() * initialLikes * 0.02);

      const features: ContentFeatures = {
        contentId: content.id,
        likes: initialLikes,
        views: initialViews,
        shares: initialShares,
        comments: initialComments,
        lastUpdated: new Date(),
        createdAt: content.createdAt || new Date()
      };

      const key = `content:${content.id}:interactions`;
      this.store.set(key, features);
    }
    
    console.log(`[FEATURE-STORE] Seeded ${contentItems.length} content items`);
  }
}

// Singleton instance
export const featureStore = new FeatureStore();