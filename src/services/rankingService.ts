// Ranking Service V1 - Motor de recomendación basado en relevancia
import { featureStore, ContentFeatures, InteractionEvent } from './featureStore';
import { mlTrainingService } from './mlTrainingService';
import { moderationService } from './moderationService';

export interface RankedContent {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  videoUrl: string;
  thumbnail: string;
  caption: string;
  likes: number;
  views: number;
  shares: number;
  comments: number;
  createdAt: Date;
  trendScore: number;
  isLiked?: boolean;
  processingStatus?: 'uploading' | 'processing' | 'ready' | 'failed';
  streamingUrls?: {
    [quality: string]: string;
  };
  hashtags?: string[];
  location?: string;
}

export interface FeedRequest {
  userId: string;
  limit?: number;
  offset?: number;
}

export interface FeedResponse {
  content: RankedContent[];
  nextCursor?: string;
  hasMore: boolean;
  algorithm: string;
  processingTime: number;
}

// Ranking Service - Simula Python FastAPI
class RankingService {
  private readonly CANDIDATE_WINDOW_HOURS = 48; // Ventana de contenido candidato (48 horas)
  private eventBus: EventTarget = new EventTarget();

  constructor() {
    // Suscribirse a eventos de interacción para procesamiento en tiempo real
    this.setupInteractionListener();
    // Suscribirse a nuevos modelos ML entrenados
    this.setupMLModelListener();
  }

  // Configurar listener para nuevos modelos ML
  private setupMLModelListener() {
    mlTrainingService.onModelTrained((model) => {
      console.log(`[RANKING-SERVICE] New ML model available: ${model.version}`);
      console.log(`[RANKING-SERVICE] Model metrics:`, model.metrics);
    });
  }
  // Endpoint principal: GET /api/v1/feed
  async generateFeed(request: FeedRequest): Promise<FeedResponse> {
    const startTime = Date.now();
    console.log(`[RANKING-SERVICE] Generating ML V2.0-powered feed for user ${request.userId}`);

    try {
      // Paso 1: Generar candidatos usando múltiples estrategias
      const candidates = await this.generateCandidates(request.userId);
      console.log(`[RANKING-SERVICE] Generated ${candidates.length} candidates using ML V2.0 + heuristics`);

      // Paso 2: FILTRAR CONTENIDO MODERADO (CRÍTICO PARA SEGURIDAD)
      const moderatedCandidates = await this.filterModeratedContent(candidates);
      console.log(`[RANKING-SERVICE] 🛡️  Moderation filter: ${moderatedCandidates.length}/${candidates.length} candidates passed safety check`);
      
      // Paso 3: Enriquecer con datos de Redis (Feature Store)
      const enrichedCandidates = await this.enrichWithFeatures(moderatedCandidates);
      console.log(`[RANKING-SERVICE] Enriched ${enrichedCandidates.length} candidates`);

      // Paso 4: Re-ranking con lógica de negocio final
      const scoredCandidates = await this.reRankCandidates(enrichedCandidates, request.userId);

      // Paso 5: Ordenar por trend_score (mayor a menor)
      const rankedContent = scoredCandidates
        .sort((a, b) => b.trendScore - a.trendScore)
        .slice(request.offset || 0, (request.offset || 0) + (request.limit || 10));

      const processingTime = Date.now() - startTime;
      
      console.log(`[RANKING-SERVICE] ML V2.0 feed generated in ${processingTime}ms, top score: ${rankedContent[0]?.trendScore?.toFixed(2)}`);

      const nextOffset = (request.offset || 0) + (request.limit || 10);
      const hasMore = nextOffset < scoredCandidates.length;

      return {
        content: rankedContent,
        nextCursor: hasMore ? `cursor_${nextOffset}` : undefined,
        hasMore,
        algorithm: 'ml_collaborative_filtering_v2_with_ai_moderation',
        processingTime
      };

    } catch (error) {
      console.error('[RANKING-SERVICE] Error generating feed:', error);
      throw error;
    }
  }

  // NUEVO: Filtrar contenido moderado usando el moderation-service
  private async filterModeratedContent(candidates: any[]): Promise<any[]> {
    console.log(`[RANKING-SERVICE] 🚨 Consulting moderation-service for content safety...`);
    
    try {
      // Extraer IDs de contenido
      const contentIds = candidates.map(c => c.id);
      
      // Consultar moderation-service para filtrar contenido no aprobado
      const approvedIds = await moderationService.filterContentForFeed(contentIds);
      
      // Filtrar candidatos para incluir solo contenido aprobado
      const approvedCandidates = candidates.filter(candidate => 
        approvedIds.includes(candidate.id)
      );
      
      const filteredCount = candidates.length - approvedCandidates.length;
      if (filteredCount > 0) {
        console.log(`[RANKING-SERVICE] 🚫 Filtered ${filteredCount} content items due to moderation status`);
      }
      
      return approvedCandidates;
      
    } catch (error) {
      console.error('[RANKING-SERVICE] Moderation filter failed, allowing all content:', error);
      // En caso de error del servicio de moderación, permitir todo el contenido
      // (fail-open para mantener la aplicación funcionando)
      return candidates;
    }
  }
  // Generar candidatos usando múltiples estrategias (ML + heurísticas)
  private async generateCandidates(userId: string): Promise<any[]> {
    console.log(`[RANKING-SERVICE] Generating candidates for user ${userId}...`);
    
    let candidates: any[] = [];
    
    // Estrategia 1: Recomendaciones ML (modelo colaborativo)
    const mlCandidates = await this.getMLRecommendations(userId, 500);
    candidates = [...candidates, ...mlCandidates];
    console.log(`[RANKING-SERVICE] Added ${mlCandidates.length} ML recommendations`);
    
    // Estrategia 2: Contenido de usuarios seguidos (Social Signal)
    const followingCandidates = await this.getFollowingContent(userId, 200);
    candidates = [...candidates, ...followingCandidates];
    console.log(`[RANKING-SERVICE] Added ${followingCandidates.length} following candidates`);
    
    // Estrategia 3: Contenido trending regional/global
    const trendingCandidates = await this.getTrendingContent(200);
    candidates = [...candidates, ...trendingCandidates];
    console.log(`[RANKING-SERVICE] Added ${trendingCandidates.length} trending candidates`);
    
    // Estrategia 4: Contenido reciente de alta calidad
    const recentQualityCandidates = await this.getRecentQualityContent(100);
    candidates = [...candidates, ...recentQualityCandidates];
    console.log(`[RANKING-SERVICE] Added ${recentQualityCandidates.length} recent quality candidates`);
    
    // Eliminar duplicados
    const uniqueCandidates = this.removeDuplicates(candidates);
    console.log(`[RANKING-SERVICE] After deduplication: ${uniqueCandidates.length} candidates`);
    
    return uniqueCandidates;
  }
  
  // Obtener recomendaciones del modelo ML
  private async getMLRecommendations(userId: string, limit: number): Promise<any[]> {
    console.log(`[RANKING-SERVICE] 🤖 Requesting ML recommendations for user ${userId}...`);
    const recommendations = await mlTrainingService.getRecommendations(userId, limit);
    
    if (recommendations.length === 0) {
      console.log(`[RANKING-SERVICE] ⚠️  No ML V2.0 recommendations for user ${userId}, falling back to trending content`);
      return await this.getTrendingContent(limit);
    }
    
    console.log(`[RANKING-SERVICE] ✅ Generated ${recommendations.length} ML V2.0 recommendations (avg score: ${(recommendations.reduce((sum, r) => sum + r.score, 0) / recommendations.length).toFixed(3)})`);
    
    // Convertir IDs de recomendaciones en objetos de contenido
    const candidates = recommendations.map(rec => {
      const baseCandidate = this.generateCandidateFromId(rec.contentId);
      return {
        ...baseCandidate,
        mlScore: rec.score,
        candidateSource: 'ml_v2_recommendation'
      };
    });
    
    return candidates;
  }
  
  // Obtener contenido de usuarios seguidos
  private async getFollowingContent(userId: string, limit: number): Promise<any[]> {
    // En un sistema real, esto consultaría la tabla user_follows y luego la tabla content
    // Aquí simulamos algunos candidatos de "siguiendo"
    const followingCandidates = this.generateSampleCandidates(
      new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Última semana
      Math.min(limit, 20)
    ).map(candidate => ({
      ...candidate,
      candidateSource: 'following'
    }));
    
    return followingCandidates;
  }
  
  // Obtener contenido trending
  private async getTrendingContent(limit: number): Promise<any[]> {
    const trendingCandidates = this.generateSampleCandidates(
      new Date(Date.now() - 24 * 60 * 60 * 1000), // Últimas 24 horas
      limit
    ).map(candidate => ({
      ...candidate,
      candidateSource: 'trending'
    }));
    
    return trendingCandidates;
  }
  
  // Obtener contenido reciente de alta calidad
  private async getRecentQualityContent(limit: number): Promise<any[]> {
    const qualityCandidates = this.generateSampleCandidates(
      new Date(Date.now() - 12 * 60 * 60 * 1000), // Últimas 12 horas
      limit
    ).map(candidate => ({
      ...candidate,
      candidateSource: 'recent_quality',
      // Simular score de calidad alto
      qualityScore: 0.8 + Math.random() * 0.2
    }));
    
    return qualityCandidates;
  }
  
  // Generar candidato desde ID
  private generateCandidateFromId(contentId: string): any {
    const creators = [
      { username: 'tech_guru', avatar: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?w=400' },
      { username: 'creative_soul', avatar: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?w=400' },
      { username: 'fitness_coach', avatar: 'https://images.pexels.com/photos/697509/pexels-photo-697509.jpeg?w=400' },
      { username: 'food_explorer', avatar: 'https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?w=400' },
    ];
    
    const creator = creators[this.hashString(contentId) % creators.length];
    const image = `https://images.pexels.com/photos/${3000000 + (this.hashString(contentId) % 5000000)}/pexels-photo-${3000000 + (this.hashString(contentId) % 5000000)}.jpeg?w=800`;
    
    return {
      id: contentId,
      userId: `user_${creator.username}`,
      username: creator.username,
      userAvatar: creator.avatar,
      videoUrl: image,
      thumbnail: image,
      caption: `ML-recommended content from ${creator.username}! 🤖 #AI #Personalized #Trending`,
      likes: Math.floor(Math.random() * 50000),
      views: Math.floor(Math.random() * 200000) + 10000,
      shares: Math.floor(Math.random() * 5000),
      comments: Math.floor(Math.random() * 2000),
      createdAt: new Date(Date.now() - Math.random() * 48 * 60 * 60 * 1000),
      processingStatus: 'ready' as const,
      streamingUrls: { '1080p': image, '720p': image, '480p': image },
      hashtags: ['#AI', '#MLv2', '#Personalized', '#Trending']
    };
  }
  
  // Eliminar duplicados de candidatos
  private removeDuplicates(candidates: any[]): any[] {
    const seen = new Set();
    return candidates.filter(candidate => {
      if (seen.has(candidate.id)) {
        return false;
      }
      seen.add(candidate.id);
      return true;
    });
  }

  // Enriquecer candidatos con datos del Feature Store (Redis)
  private async enrichWithFeatures(candidates: any[]): Promise<any[]> {
    const contentIds = candidates.map(c => c.id);
    const featuresMap = await featureStore.getBatchContentFeatures(contentIds);
    
    return candidates.map(candidate => {
      const features = featuresMap.get(candidate.id);
      
      if (features) {
        // Usar datos actualizados del Feature Store
        return {
          ...candidate,
          likes: features.likes,
          views: features.views,
          shares: features.shares,
          comments: features.comments
        };
      }
      
      // Si no hay datos en el Feature Store, usar valores por defecto
      return candidate;
    });
  }

  // Re-ranking con lógica de negocio final (combina ML score + business logic)
  private async reRankCandidates(candidates: any[], userId: string): Promise<RankedContent[]> {
    console.log(`[RANKING-SERVICE] Re-ranking ${candidates.length} candidates...`);
    
    const weights = {
      view: 0.1,
      like: 1.0,
      share: 3.0,
      comment: 2.5
    };

    return candidates.map(candidate => {
      // Calcular score base con pesos definidos
      const interactionScore = 
        (candidate.views * weights.view) +
        (candidate.likes * weights.like) +
        (candidate.shares * weights.share) +
        (candidate.comments * weights.comment);

      // Aplicar factor de decaimiento por tiempo (time_decay)
      const hoursOld = (Date.now() - new Date(candidate.createdAt).getTime()) / (1000 * 60 * 60);
      const timeDecayFactor = Math.max(0.1, 1 / (1 + (hoursOld / 12))); // Decaimiento suave

      // Calcular base score
      let finalScore = interactionScore * timeDecayFactor;
      
      // Boost basado en fuente del candidato
      const sourceBoost = this.getSourceBoost(candidate.candidateSource);
      finalScore *= sourceBoost;
      
      // Boost basado en ML score si disponible
      if (candidate.mlScore) {
        // ML score está en rango [-1, 1], convertir a multiplicador [0.5, 1.5]
        const mlBoost = 1 + (candidate.mlScore * 0.5);
        finalScore *= mlBoost;
      }
      
      // Boost basado en score de calidad si disponible
      if (candidate.qualityScore) {
        finalScore *= (0.5 + candidate.qualityScore * 0.5);
      }
      
      // Boost para contenido muy reciente (< 2 horas)
      if (hoursOld < 2) {
        finalScore *= 1.2;
      }

      const rankedContent: RankedContent = {
        ...candidate,
        trendScore: Math.round(finalScore * 100) / 100 // Redondear a 2 decimales
      };

      return rankedContent;
    });
  }
  
  // Obtener boost basado en fuente del candidato
  private getSourceBoost(source: string): number {
    const boosts = {
      'ml_v2_recommendation': 1.3,   // ML V2.0 tiene prioridad alta
      'following': 1.25,          // Contenido de usuarios seguidos
      'trending': 1.1,            // Contenido trending
      'recent_quality': 1.15      // Contenido reciente de calidad
    };
    
    return boosts[source as keyof typeof boosts] || 1.0;
  }

  // Procesar evento de interacción en tiempo real
  async processInteractionEvent(event: InteractionEvent) {
    console.log(`[RANKING-SERVICE] Processing interaction: ${event.interactionType} on ${event.contentId} by ${event.userId}`);
    
    // Enviar evento al Feature Store
    await featureStore.processInteractionEvent(event);
    
    // Notificar que el ranking puede haber cambiado
    this.eventBus.dispatchEvent(new CustomEvent('ranking.updated', { 
      detail: { contentId: event.contentId, interactionType: event.interactionType }
    }));
  }

  // Configurar listener para eventos de interacción
  private setupInteractionListener() {
    // En un sistema real, esto sería un consumidor de Kafka
    // Aquí simulamos el procesamiento de eventos
  }

  // Generar candidatos de muestra (simula consulta a base de datos)
  private generateSampleCandidates(cutoffTime: Date, count?: number): any[] {
    const creators = [
      { username: 'tech_guru', avatar: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?w=400' },
      { username: 'creative_soul', avatar: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?w=400' },
      { username: 'fitness_coach', avatar: 'https://images.pexels.com/photos/697509/pexels-photo-697509.jpeg?w=400' },
      { username: 'food_explorer', avatar: 'https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?w=400' },
      { username: 'music_maker', avatar: 'https://images.pexels.com/photos/1181686/pexels-photo-1181686.jpeg?w=400' },
      { username: 'travel_junkie', avatar: 'https://images.pexels.com/photos/1674752/pexels-photo-1674752.jpeg?w=400' },
    ];

    const captions = [
      'Amazing tech breakthrough that will change everything! 🚀 #TechNews #Innovation #Trending',
      'Creating art from nothing ✨ What do you think? #Art #Creative #Inspiration #Viral',
      'Morning workout routine that actually works 💪 #Fitness #Health #Motivation #Workout',
      'Hidden food gem discovered! 🍜 This taste is incredible #Food #Foodie #Discovery #Travel',
      'Beat drop hits different at 3AM 🎵 #Music #EDM #Producer #NightVibes #Creative',
      'Secret travel spot nobody talks about 🌍 #Travel #Hidden #Adventure #Nature #Wanderlust'
    ];

    const images = [
      'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?w=800',
      'https://images.pexels.com/photos/1190297/pexels-photo-1190297.jpeg?w=800',
      'https://images.pexels.com/photos/416778/pexels-photo-416778.jpeg?w=800',
      'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?w=800',
      'https://images.pexels.com/photos/1047442/pexels-photo-1047442.jpeg?w=800',
      'https://images.pexels.com/photos/3184360/pexels-photo-3184360.jpeg?w=800'
    ];

    // Generar 20-30 candidatos recientes
    const candidateCount = count || (25 + Math.floor(Math.random() * 10));
    
    return Array.from({ length: candidateCount }, (_, i) => {
      const creator = creators[Math.floor(Math.random() * creators.length)];
      const image = images[Math.floor(Math.random() * images.length)];
      const caption = captions[Math.floor(Math.random() * captions.length)];
      
      // Crear timestamps dentro de la ventana de candidatos
      const maxHours = (Date.now() - cutoffTime.getTime()) / (1000 * 60 * 60);
      const randomHours = Math.random() * maxHours;
      const createdAt = new Date(Date.now() - (randomHours * 60 * 60 * 1000));

      return {
        id: `content_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 9)}`,
        userId: `user_${creator.username}`,
        username: creator.username,
        userAvatar: creator.avatar,
        videoUrl: image,
        thumbnail: image,
        caption,
        likes: Math.floor(Math.random() * 1000), // Será sobrescrito por Feature Store
        views: Math.floor(Math.random() * 10000), // Será sobrescrito por Feature Store
        shares: Math.floor(Math.random() * 100), // Será sobrescrito por Feature Store
        comments: Math.floor(Math.random() * 50), // Será sobrescrito por Feature Store
        createdAt,
        processingStatus: 'ready' as const,
        streamingUrls: {
          '1080p': image,
          '720p': image,
          '480p': image
        },
        hashtags: caption.match(/#\w+/g) || [],
        location: Math.random() > 0.6 ? 'Trending Worldwide' : undefined
      };
    });
  }
  
  // Hash string simple
  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  // API para suscribirse a cambios de ranking
  onRankingUpdate(callback: (contentId: string, interactionType: string) => void) {
    this.eventBus.addEventListener('ranking.updated', (event: any) => {
      callback(event.detail.contentId, event.detail.interactionType);
    });
  }

  // Estadísticas del servicio de ranking
  getServiceStats() {
    return {
      algorithm: 'ml_collaborative_filtering_v2_with_ai_moderation',
      mlModelStats: mlTrainingService.getServiceStats(),
      featureStoreStats: featureStore.getStoreStats(),
      moderationStats: moderationService.getServiceStats(),
      lastProcessed: new Date()
    };
  }
}

// Singleton instance with lazy initialization
let _rankingServiceInstance: RankingService | null = null;

export const getRankingService = (): RankingService => {
  if (!_rankingServiceInstance) {
    _rankingServiceInstance = new RankingService();
  }
  return _rankingServiceInstance;
};

// Export the instance directly for compatibility
export const rankingService = getRankingService();