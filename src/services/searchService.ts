// Search Service V1 - Simulación del search-service (Python con Elasticsearch)
export interface SearchQuery {
  query: string;
  limit?: number;
  offset?: number;
}

export interface UserSearchResult {
  userId: string;
  username: string;
  displayName: string;
  profilePicture: string;
  bio?: string;
  verified?: boolean;
  followers: number;
  score: number;
}

export interface ContentSearchResult {
  contentId: string;
  description: string;
  authorUsername: string;
  authorAvatar: string;
  authorUserId: string;
  thumbnail: string;
  videoUrl: string;
  likes: number;
  views: number;
  createdAt: Date;
  score: number;
}

export interface SearchResponse {
  users: UserSearchResult[];
  content: ContentSearchResult[];
  totalUsers: number;
  totalContent: number;
  queryTime: number;
  suggestions?: string[];
}

// Simulación de índices de Elasticsearch
interface UserIndex {
  userId: string;
  username: string;
  displayName: string;
  bio: string;
  profilePicture: string;
  verified: boolean;
  followers: number;
  indexedAt: Date;
}

interface ContentIndex {
  contentId: string;
  description: string;
  hashtags: string[];
  authorUsername: string;
  authorUserId: string;
  authorAvatar: string;
  thumbnail: string;
  videoUrl: string;
  likes: number;
  views: number;
  createdAt: Date;
  indexedAt: Date;
}

// Simulación del search-service (Python FastAPI + Elasticsearch)
class SearchService {
  private usersIndex: Map<string, UserIndex> = new Map();
  private contentIndex: Map<string, ContentIndex> = new Map();
  private eventBus: EventTarget = new EventTarget();
  private kafka: SearchKafkaSimulator = new SearchKafkaSimulator();

  constructor() {
    this.setupKafkaConsumers();
    this.seedInitialData();
  }

  // Simular consumidores de Kafka
  private setupKafkaConsumers() {
    // Consumidor para user.registered y user.profile.updated
    this.kafka.subscribe('user.registered', (event: any) => {
      console.log(`[SEARCH-SERVICE] Consumed user.registered:`, event);
      this.indexUser(event);
    });

    this.kafka.subscribe('user.profile.updated', (event: any) => {
      console.log(`[SEARCH-SERVICE] Consumed user.profile.updated:`, event);
      this.indexUser(event);
    });

    // Consumidor para content.processed
    this.kafka.subscribe('content.processed', (event: any) => {
      console.log(`[SEARCH-SERVICE] Consumed content.processed:`, event);
      this.indexContent(event);
    });
  }

  // Indexar usuario en Elasticsearch (simulado)
  private indexUser(userData: any) {
    const userDoc: UserIndex = {
      userId: userData.userId || userData.id,
      username: userData.username,
      displayName: userData.displayName || userData.username,
      bio: userData.bio || '',
      profilePicture: userData.profilePicture || userData.avatar,
      verified: userData.verified || false,
      followers: userData.followers || 0,
      indexedAt: new Date()
    };

    this.usersIndex.set(userDoc.userId, userDoc);
    console.log(`[SEARCH-SERVICE] Indexed user: ${userDoc.username}`);
  }

  // Indexar contenido en Elasticsearch (simulado)
  private indexContent(contentData: any) {
    const contentDoc: ContentIndex = {
      contentId: contentData.contentId || contentData.id,
      description: contentData.description || contentData.caption,
      hashtags: this.extractHashtags(contentData.description || contentData.caption),
      authorUsername: contentData.authorUsername || contentData.username,
      authorUserId: contentData.authorUserId || contentData.userId,
      authorAvatar: contentData.authorAvatar || contentData.userAvatar,
      thumbnail: contentData.thumbnail,
      videoUrl: contentData.videoUrl,
      likes: contentData.likes || 0,
      views: contentData.views || 0,
      createdAt: contentData.createdAt || new Date(),
      indexedAt: new Date()
    };

    this.contentIndex.set(contentDoc.contentId, contentDoc);
    console.log(`[SEARCH-SERVICE] Indexed content: ${contentDoc.contentId}`);
  }

  // GET /api/v1/search - Endpoint principal de búsqueda
  async search(searchQuery: SearchQuery): Promise<SearchResponse> {
    const startTime = Date.now();
    const query = searchQuery.query.toLowerCase().trim();
    
    console.log(`[SEARCH-SERVICE] Executing search: "${query}"`);

    if (!query || query.length < 2) {
      return {
        users: [],
        content: [],
        totalUsers: 0,
        totalContent: 0,
        queryTime: Date.now() - startTime,
        suggestions: this.getPopularSearches()
      };
    }

    // Simular búsqueda en índice de usuarios
    const userResults = this.searchUsers(query, searchQuery.limit || 10);
    
    // Simular búsqueda en índice de contenido
    const contentResults = this.searchContent(query, searchQuery.limit || 10);

    const response: SearchResponse = {
      users: userResults.map(this.mapUserResult),
      content: contentResults.map(this.mapContentResult),
      totalUsers: userResults.length,
      totalContent: contentResults.length,
      queryTime: Date.now() - startTime,
      suggestions: query.length < 3 ? this.getSuggestions(query) : undefined
    };

    console.log(`[SEARCH-SERVICE] Search completed in ${response.queryTime}ms: ${response.totalUsers} users, ${response.totalContent} content`);
    
    return response;
  }

  // Búsqueda en índice de usuarios (simula Elasticsearch query)
  private searchUsers(query: string, limit: number): (UserIndex & { score: number })[] {
    const results: (UserIndex & { score: number })[] = [];

    for (const user of this.usersIndex.values()) {
      let score = 0;

      // Coincidencia exacta de username (score más alto)
      if (user.username.toLowerCase() === query) {
        score = 100;
      }
      // Username comienza con la query
      else if (user.username.toLowerCase().startsWith(query)) {
        score = 80;
      }
      // Username contiene la query
      else if (user.username.toLowerCase().includes(query)) {
        score = 60;
      }
      // DisplayName contiene la query
      else if (user.displayName.toLowerCase().includes(query)) {
        score = 50;
      }
      // Bio contiene la query
      else if (user.bio.toLowerCase().includes(query)) {
        score = 30;
      }

      // Boost para usuarios verificados
      if (score > 0 && user.verified) {
        score += 10;
      }

      // Boost basado en followers
      if (score > 0) {
        score += Math.min(user.followers / 1000, 20);
      }

      if (score > 0) {
        results.push({ ...user, score });
      }
    }

    // Ordenar por score y limitar resultados
    return results
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  // Búsqueda en índice de contenido (simula Elasticsearch query)
  private searchContent(query: string, limit: number): (ContentIndex & { score: number })[] {
    const results: (ContentIndex & { score: number })[] = [];

    for (const content of this.contentIndex.values()) {
      let score = 0;

      // Búsqueda en descripción
      const description = content.description.toLowerCase();
      if (description.includes(query)) {
        // Más score si aparece al principio
        if (description.startsWith(query)) {
          score = 80;
        } else {
          score = 60;
        }
      }

      // Búsqueda en hashtags
      for (const hashtag of content.hashtags) {
        if (hashtag.toLowerCase().includes(query)) {
          score = Math.max(score, 70);
          break;
        }
      }

      // Búsqueda en autor
      if (content.authorUsername.toLowerCase().includes(query)) {
        score = Math.max(score, 50);
      }

      // Boost basado en engagement
      if (score > 0) {
        const engagementScore = (content.likes + content.views / 10) / 1000;
        score += Math.min(engagementScore, 15);
      }

      // Boost para contenido reciente
      if (score > 0) {
        const daysOld = (Date.now() - content.createdAt.getTime()) / (1000 * 60 * 60 * 24);
        if (daysOld < 7) {
          score += 5;
        }
      }

      if (score > 0) {
        results.push({ ...content, score });
      }
    }

    // Ordenar por score y limitar resultados
    return results
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  // Mapear resultado de usuario
  private mapUserResult(user: UserIndex & { score: number }): UserSearchResult {
    return {
      userId: user.userId,
      username: user.username,
      displayName: user.displayName,
      profilePicture: user.profilePicture,
      bio: user.bio,
      verified: user.verified,
      followers: user.followers,
      score: Math.round(user.score * 100) / 100
    };
  }

  // Mapear resultado de contenido
  private mapContentResult(content: ContentIndex & { score: number }): ContentSearchResult {
    return {
      contentId: content.contentId,
      description: content.description,
      authorUsername: content.authorUsername,
      authorAvatar: content.authorAvatar,
      authorUserId: content.authorUserId,
      thumbnail: content.thumbnail,
      videoUrl: content.videoUrl,
      likes: content.likes,
      views: content.views,
      createdAt: content.createdAt,
      score: Math.round(content.score * 100) / 100
    };
  }

  // Extraer hashtags de texto
  private extractHashtags(text: string): string[] {
    return text.match(/#\w+/g) || [];
  }

  // Obtener búsquedas populares
  private getPopularSearches(): string[] {
    return ['trending', 'music', 'fitness', 'food', 'travel', 'tech', 'art', 'comedy'];
  }

  // Obtener sugerencias basadas en query parcial
  private getSuggestions(query: string): string[] {
    const suggestions = [
      'trending music', 'fitness tips', 'food recipes', 'travel vlogs',
      'tech reviews', 'art tutorials', 'comedy skits', 'dance videos'
    ];
    
    return suggestions
      .filter(s => s.toLowerCase().includes(query.toLowerCase()))
      .slice(0, 3);
  }

  // Método público para publicar eventos (usado por otros servicios)
  publishEvent(topic: string, event: any) {
    this.kafka.publish(topic, event);
  }

  // Sembrar datos iniciales para demostración
  private seedInitialData() {
    // Sembrar usuarios
    const sampleUsers = [
      {
        userId: 'user_tech_guru',
        username: 'tech_guru',
        displayName: 'Tech Guru',
        bio: 'Technology expert and content creator 🚀',
        profilePicture: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?w=400',
        verified: true,
        followers: 25000
      },
      {
        userId: 'user_creative_soul',
        username: 'creative_soul',
        displayName: 'Creative Soul',
        bio: 'Artist and creative content maker ✨',
        profilePicture: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?w=400',
        verified: false,
        followers: 15000
      },
      {
        userId: 'user_fitness_coach',
        username: 'fitness_coach',
        displayName: 'Fitness Coach',
        bio: 'Personal trainer and wellness advocate 💪',
        profilePicture: 'https://images.pexels.com/photos/697509/pexels-photo-697509.jpeg?w=400',
        verified: true,
        followers: 30000
      }
    ];

    sampleUsers.forEach(user => this.indexUser(user));

    // Sembrar contenido
    const sampleContent = [
      {
        contentId: 'content_tech_1',
        description: 'Amazing tech tips that will blow your mind! 🚀 #TechTips #Innovation #Viral',
        authorUsername: 'tech_guru',
        authorUserId: 'user_tech_guru',
        authorAvatar: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?w=400',
        thumbnail: 'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?w=400',
        videoUrl: 'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?w=800',
        likes: 5000,
        views: 25000,
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000)
      },
      {
        contentId: 'content_art_1',
        description: 'Creating art from everyday objects ✨ #Art #Creative #Trending',
        authorUsername: 'creative_soul',
        authorUserId: 'user_creative_soul',
        authorAvatar: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?w=400',
        thumbnail: 'https://images.pexels.com/photos/1190297/pexels-photo-1190297.jpeg?w=400',
        videoUrl: 'https://images.pexels.com/photos/1190297/pexels-photo-1190297.jpeg?w=800',
        likes: 3000,
        views: 15000,
        createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000)
      }
    ];

    sampleContent.forEach(content => this.indexContent(content));

    console.log(`[SEARCH-SERVICE] Seeded ${sampleUsers.length} users and ${sampleContent.length} content items`);
  }

  // Estadísticas del servicio
  getServiceStats() {
    return {
      usersIndexed: this.usersIndex.size,
      contentIndexed: this.contentIndex.size,
      lastIndexedUser: Array.from(this.usersIndex.values())[this.usersIndex.size - 1]?.indexedAt,
      lastIndexedContent: Array.from(this.contentIndex.values())[this.contentIndex.size - 1]?.indexedAt
    };
  }
}

// Simulador de Kafka para el search-service
class SearchKafkaSimulator {
  private topics: Map<string, ((event: any) => void)[]> = new Map();

  subscribe(topic: string, handler: (event: any) => void) {
    const handlers = this.topics.get(topic) || [];
    handlers.push(handler);
    this.topics.set(topic, handlers);
    console.log(`[SEARCH-KAFKA] Subscribed to topic: ${topic}`);
  }

  publish(topic: string, event: any) {
    const handlers = this.topics.get(topic) || [];
    console.log(`[SEARCH-KAFKA] Publishing to topic ${topic}:`, event);
    
    // Simular propagación asíncrona de eventos
    setTimeout(() => {
      handlers.forEach(handler => {
        try {
          handler(event);
        } catch (error) {
          console.error(`[SEARCH-KAFKA] Error in handler for topic ${topic}:`, error);
        }
      });
    }, 10); // 10ms delay para simular propagación de red
  }
}

// Singleton instance
export const searchService = new SearchService();