// Moderation Service V1 - Sistema de IA para moderación de contenido
export interface ModerationResult {
  contentId: string;
  status: 'pending_review' | 'approved' | 'rejected';
  aiFlags: {
    toxicity?: number;
    hate_speech?: number;
    spam?: number;
    harassment?: number;
    adult_content?: number;
    violence?: number;
    overall_risk_score: number;
    flagged_categories: string[];
  };
  moderatorNotes?: string;
  lastCheckedAt: Date;
  processingTimeMs: number;
}

export interface ContentModerationRecord {
  contentId: string;
  status: 'pending_review' | 'approved' | 'rejected';
  moderatorNotes?: string;
  lastCheckedAt: Date;
  aiFlags: any;
}

// Simulación del moderation-service (Python FastAPI + Hugging Face Transformers)
class ModerationService {
  private moderationRecords: Map<string, ContentModerationRecord> = new Map();
  private kafka: ModerationKafkaSimulator = new ModerationKafkaSimulator();
  private eventBus: EventTarget = new EventTarget();
  private aiModel: ToxicityClassifier = new ToxicityClassifier();

  constructor() {
    this.setupKafkaConsumers();
    this.initializeAIModel();
  }

  // Configurar consumidores de Kafka
  private setupKafkaConsumers() {
    // Consumidor principal: content.processed
    this.kafka.subscribe('content.processed', (event: any) => {
      console.log(`[MODERATION-SERVICE] 🚨 New content received for moderation:`, event);
      this.moderateContent(event).catch(error => {
        console.error(`[MODERATION-SERVICE] Failed to moderate content ${event.contentId}:`, error);
      });
    });

    // Consumidor secundario: content.uploaded (análisis temprano)
    this.kafka.subscribe('content.uploaded', (event: any) => {
      console.log(`[MODERATION-SERVICE] 📋 Early moderation check for uploaded content:`, event);
      // Análisis temprano durante el procesamiento de video
      this.performEarlyModeration(event).catch(console.error);
    });
  }

  // Inicializar modelo de IA (simula carga de modelo de Hugging Face)
  private async initializeAIModel() {
    console.log(`[MODERATION-SERVICE] 🤖 Loading AI models...`);
    
    // Simular carga de modelos pre-entrenados
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    console.log(`[MODERATION-SERVICE] ✅ AI Models loaded:`);
    console.log(`[MODERATION-SERVICE] - Toxicity Detection: unitary/toxic-bert`);
    console.log(`[MODERATION-SERVICE] - Hate Speech Detection: martin-ha/toxic-comment-model`);
    console.log(`[MODERATION-SERVICE] - Spam Detection: custom-spam-classifier-v2`);
    console.log(`[MODERATION-SERVICE] - Adult Content: custom-nsfw-text-classifier`);
  }

  // Moderar contenido completamente procesado
  async moderateContent(event: any): Promise<ModerationResult> {
    const { contentId, metadata } = event;
    const startTime = Date.now();
    
    console.log(`[MODERATION-SERVICE] 🔍 Starting AI moderation for content ${contentId}...`);

    try {
      // Extraer texto para análisis
      const textToAnalyze = this.extractTextForAnalysis(metadata);
      console.log(`[MODERATION-SERVICE] 📝 Extracted text: "${textToAnalyze.substring(0, 100)}..."`);

      // Ejecutar modelos de IA en paralelo
      const aiFlags = await this.runAIModels(textToAnalyze);
      
      // Determinar estado basado en los resultados de IA
      const status = this.determineStatus(aiFlags);
      
      const moderationResult: ModerationResult = {
        contentId,
        status,
        aiFlags,
        lastCheckedAt: new Date(),
        processingTimeMs: Date.now() - startTime
      };

      // Guardar en base de datos (simulado)
      await this.saveModerationResult(moderationResult);

      // Publicar resultado
      this.kafka.publish('content.moderated', {
        contentId,
        status,
        riskScore: aiFlags.overall_risk_score,
        flaggedCategories: aiFlags.flagged_categories,
        moderatedAt: new Date()
      });

      console.log(`[MODERATION-SERVICE] ✅ Moderation completed for ${contentId}: ${status} (${moderationResult.processingTimeMs}ms)`);
      console.log(`[MODERATION-SERVICE] 🎯 Risk Score: ${aiFlags.overall_risk_score.toFixed(2)}, Flags: [${aiFlags.flagged_categories.join(', ')}]`);

      return moderationResult;

    } catch (error) {
      console.error(`[MODERATION-SERVICE] ❌ Moderation failed for ${contentId}:`, error);
      throw error;
    }
  }

  // Análisis temprano durante subida (opcional)
  private async performEarlyModeration(event: any): Promise<void> {
    const { contentId, metadata } = event;
    
    console.log(`[MODERATION-SERVICE] ⚡ Early moderation check for ${contentId}...`);
    
    // Análisis rápido solo del texto
    const textToAnalyze = metadata.description || metadata.title || '';
    if (textToAnalyze.trim().length === 0) return;

    const quickFlags = await this.runQuickTextAnalysis(textToAnalyze);
    
    // Si hay alto riesgo, marcar inmediatamente
    if (quickFlags.overall_risk_score > 0.8) {
      console.log(`[MODERATION-SERVICE] 🚫 High-risk content detected early, flagging for immediate review`);
      
      const earlyResult: ModerationResult = {
        contentId,
        status: 'pending_review',
        aiFlags: quickFlags,
        lastCheckedAt: new Date(),
        processingTimeMs: 0
      };
      
      await this.saveModerationResult(earlyResult);
    }
  }

  // Extraer texto relevante para análisis
  private extractTextForAnalysis(metadata: any): string {
    const texts = [
      metadata.description || '',
      metadata.title || '',
      metadata.hashtags?.join(' ') || '',
      metadata.alt_text || ''
    ];
    
    return texts.filter(t => t.trim().length > 0).join(' ');
  }

  // Ejecutar modelos de IA (simula Hugging Face Transformers)
  private async runAIModels(text: string): Promise<ModerationResult['aiFlags']> {
    console.log(`[MODERATION-SERVICE] 🧠 Running AI analysis on text (${text.length} chars)...`);
    
    // Simular tiempo de inferencia de modelos
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));

    // Simular resultados de diferentes modelos de IA
    const toxicityScore = await this.aiModel.analyzeToxicity(text);
    const hateSpeechScore = await this.aiModel.analyzeHateSpeech(text);
    const spamScore = await this.aiModel.analyzeSpam(text);
    const harassmentScore = await this.aiModel.analyzeHarassment(text);
    const adultContentScore = await this.aiModel.analyzeAdultContent(text);
    const violenceScore = await this.aiModel.analyzeViolence(text);

    // Calcular score general de riesgo (promedio ponderado)
    const overallRiskScore = Math.max(
      toxicityScore * 0.3,
      hateSpeechScore * 0.25,
      spamScore * 0.15,
      harassmentScore * 0.2,
      adultContentScore * 0.05,
      violenceScore * 0.05
    );

    // Determinar categorías marcadas (threshold > 0.7)
    const flaggedCategories = [];
    if (toxicityScore > 0.7) flaggedCategories.push('toxicity');
    if (hateSpeechScore > 0.7) flaggedCategories.push('hate_speech');
    if (spamScore > 0.7) flaggedCategories.push('spam');
    if (harassmentScore > 0.7) flaggedCategories.push('harassment');
    if (adultContentScore > 0.7) flaggedCategories.push('adult_content');
    if (violenceScore > 0.7) flaggedCategories.push('violence');

    const aiFlags = {
      toxicity: toxicityScore,
      hate_speech: hateSpeechScore,
      spam: spamScore,
      harassment: harassmentScore,
      adult_content: adultContentScore,
      violence: violenceScore,
      overall_risk_score: overallRiskScore,
      flagged_categories: flaggedCategories
    };

    console.log(`[MODERATION-SERVICE] 📊 AI Analysis Results:`, {
      overall_risk_score: overallRiskScore.toFixed(3),
      flagged_categories: flaggedCategories.length > 0 ? flaggedCategories : ['clean']
    });

    return aiFlags;
  }

  // Análisis rápido de texto (modelo más ligero)
  private async runQuickTextAnalysis(text: string): Promise<ModerationResult['aiFlags']> {
    // Simulación de análisis rápido con modelo más pequeño
    await new Promise(resolve => setTimeout(resolve, 200));
    
    // Usar keyword matching + modelo simple para detección rápida
    const quickToxicity = this.aiModel.quickToxicityCheck(text);
    const quickSpam = this.aiModel.quickSpamCheck(text);
    
    const overallRisk = Math.max(quickToxicity, quickSpam);
    
    return {
      toxicity: quickToxicity,
      spam: quickSpam,
      overall_risk_score: overallRisk,
      flagged_categories: overallRisk > 0.8 ? ['high_risk'] : []
    };
  }

  // Determinar estado basado en resultados de IA
  private determineStatus(aiFlags: ModerationResult['aiFlags']): 'pending_review' | 'approved' | 'rejected' {
    const riskScore = aiFlags.overall_risk_score;
    
    // Umbrales configurables
    const REJECT_THRESHOLD = 0.9;  // Auto-rechazar si riesgo > 90%
    const REVIEW_THRESHOLD = 0.6;  // Revisión manual si riesgo > 60%
    
    if (riskScore >= REJECT_THRESHOLD) {
      console.log(`[MODERATION-SERVICE] 🚫 Auto-rejecting content (risk: ${riskScore.toFixed(3)})`);
      return 'rejected';
    }
    
    if (riskScore >= REVIEW_THRESHOLD) {
      console.log(`[MODERATION-SERVICE] ⚠️  Flagging for manual review (risk: ${riskScore.toFixed(3)})`);
      return 'pending_review';
    }
    
    console.log(`[MODERATION-SERVICE] ✅ Auto-approving content (risk: ${riskScore.toFixed(3)})`);
    return 'approved';
  }

  // Guardar resultado en PostgreSQL (simulado)
  private async saveModerationResult(result: ModerationResult): Promise<void> {
    const record: ContentModerationRecord = {
      contentId: result.contentId,
      status: result.status,
      moderatorNotes: result.moderatorNotes,
      lastCheckedAt: result.lastCheckedAt,
      aiFlags: result.aiFlags
    };

    this.moderationRecords.set(result.contentId, record);
    
    console.log(`[MODERATION-SERVICE] 💾 Saved moderation record for ${result.contentId}`);
  }

  // API pública: GET /api/v1/moderation/content/{contentId}
  async getModerationStatus(contentId: string): Promise<ContentModerationRecord | null> {
    return this.moderationRecords.get(contentId) || null;
  }

  // API pública: GET /api/v1/moderation/content/status
  async getContentModerationStatus(contentIds: string[]): Promise<Map<string, ContentModerationRecord>> {
    const results = new Map<string, ContentModerationRecord>();
    
    for (const contentId of contentIds) {
      const record = this.moderationRecords.get(contentId);
      if (record) {
        results.set(contentId, record);
      }
    }
    
    return results;
  }

  // API pública: POST /api/v1/moderation/manual-review
  async updateModerationStatus(contentId: string, status: 'approved' | 'rejected', moderatorNotes?: string): Promise<void> {
    const record = this.moderationRecords.get(contentId);
    if (!record) {
      throw new Error('Content moderation record not found');
    }

    record.status = status;
    record.moderatorNotes = moderatorNotes;
    record.lastCheckedAt = new Date();

    console.log(`[MODERATION-SERVICE] 👮 Manual review completed for ${contentId}: ${status}`);

    // Publicar evento de moderación manual
    this.kafka.publish('content.manual_moderated', {
      contentId,
      status,
      moderatorNotes,
      moderatedAt: new Date()
    });
  }

  // Filtrar contenido para el feed (usado por ranking-service)
  async filterContentForFeed(contentIds: string[]): Promise<string[]> {
    console.log(`[MODERATION-SERVICE] 🔍 Filtering ${contentIds.length} content items for feed...`);
    
    const approvedContent: string[] = [];
    
    for (const contentId of contentIds) {
      const record = this.moderationRecords.get(contentId);
      
      // Si no hay registro de moderación, asumir que está aprobado (contenido legacy)
      if (!record) {
        approvedContent.push(contentId);
        continue;
      }
      
      // Solo incluir contenido aprobado
      if (record.status === 'approved') {
        approvedContent.push(contentId);
      } else {
        console.log(`[MODERATION-SERVICE] 🚫 Filtered out ${contentId}: ${record.status}`);
      }
    }
    
    console.log(`[MODERATION-SERVICE] ✅ Feed filter: ${approvedContent.length}/${contentIds.length} content items approved`);
    
    return approvedContent;
  }

  // Obtener estadísticas de moderación
  getServiceStats() {
    const totalRecords = this.moderationRecords.size;
    const approved = Array.from(this.moderationRecords.values()).filter(r => r.status === 'approved').length;
    const rejected = Array.from(this.moderationRecords.values()).filter(r => r.status === 'rejected').length;
    const pendingReview = Array.from(this.moderationRecords.values()).filter(r => r.status === 'pending_review').length;
    
    return {
      totalRecords,
      approved,
      rejected,
      pendingReview,
      approvalRate: totalRecords > 0 ? (approved / totalRecords) * 100 : 0,
      averageRiskScore: this.calculateAverageRiskScore()
    };
  }

  private calculateAverageRiskScore(): number {
    const records = Array.from(this.moderationRecords.values());
    if (records.length === 0) return 0;
    
    const totalRisk = records.reduce((sum, record) => {
      return sum + (record.aiFlags?.overall_risk_score || 0);
    }, 0);
    
    return totalRisk / records.length;
  }

  // Suscribirse a eventos de moderación
  onContentModerated(callback: (result: ModerationResult) => void) {
    this.eventBus.addEventListener('content.moderated', (event: any) => {
      callback(event.detail);
    });
  }
}

// Simulador de modelos de IA para análisis de toxicidad
class ToxicityClassifier {
  // Simula unitary/toxic-bert de Hugging Face
  async analyzeToxicity(text: string): Promise<number> {
    // Simular tiempo de inferencia
    await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 200));
    
    // Keywords de toxicidad para simulación
    const toxicKeywords = ['hate', 'stupid', 'kill', 'die', 'toxic', 'garbage', 'trash', 'loser'];
    const normalizedText = text.toLowerCase();
    
    let toxicityScore = 0;
    
    // Análisis de keywords
    for (const keyword of toxicKeywords) {
      if (normalizedText.includes(keyword)) {
        toxicityScore += 0.3;
      }
    }
    
    // Análisis de patrones (simular modelo transformer)
    if (normalizedText.includes('you are') && normalizedText.includes('stupid')) {
      toxicityScore += 0.4;
    }
    
    // Agregar ruido aleatorio para simular incertidumbre del modelo
    toxicityScore += Math.random() * 0.2;
    
    return Math.min(toxicityScore, 1.0);
  }

  // Simula martin-ha/toxic-comment-model
  async analyzeHateSpeech(text: string): Promise<number> {
    await new Promise(resolve => setTimeout(resolve, 150 + Math.random() * 200));
    
    const hateSpeechKeywords = ['racist', 'sexist', 'homophobic', 'terrorist', 'nazi'];
    const normalizedText = text.toLowerCase();
    
    let hateSpeechScore = 0;
    for (const keyword of hateSpeechKeywords) {
      if (normalizedText.includes(keyword)) {
        hateSpeechScore += 0.6;
      }
    }
    
    hateSpeechScore += Math.random() * 0.1;
    return Math.min(hateSpeechScore, 1.0);
  }

  // Análisis de spam
  async analyzeSpam(text: string): Promise<number> {
    await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 100));
    
    const spamIndicators = [
      'click here', 'buy now', 'limited time', 'free money', 'guaranteed',
      'subscribe for', 'follow me for', 'dm me', 'link in bio'
    ];
    
    const normalizedText = text.toLowerCase();
    let spamScore = 0;
    
    for (const indicator of spamIndicators) {
      if (normalizedText.includes(indicator)) {
        spamScore += 0.25;
      }
    }
    
    // Penalizar exceso de emojis o caracteres especiales
    const emojiCount = (text.match(/[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]/gu) || []).length;
    if (emojiCount > 10) {
      spamScore += 0.2;
    }
    
    spamScore += Math.random() * 0.1;
    return Math.min(spamScore, 1.0);
  }

  // Análisis de acoso
  async analyzeHarassment(text: string): Promise<number> {
    await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 150));
    
    const harassmentPatterns = ['@[a-zA-Z0-9_]+.*stupid', '@[a-zA-Z0-9_]+.*ugly', 'kill yourself'];
    const normalizedText = text.toLowerCase();
    
    let harassmentScore = 0;
    for (const pattern of harassmentPatterns) {
      if (new RegExp(pattern).test(normalizedText)) {
        harassmentScore += 0.5;
      }
    }
    
    harassmentScore += Math.random() * 0.1;
    return Math.min(harassmentScore, 1.0);
  }

  // Análisis de contenido adulto (en texto)
  async analyzeAdultContent(text: string): Promise<number> {
    await new Promise(resolve => setTimeout(resolve, 80 + Math.random() * 120));
    
    const adultKeywords = ['sexual', 'explicit', 'adult', 'nsfw'];
    const normalizedText = text.toLowerCase();
    
    let adultScore = 0;
    for (const keyword of adultKeywords) {
      if (normalizedText.includes(keyword)) {
        adultScore += 0.4;
      }
    }
    
    adultScore += Math.random() * 0.1;
    return Math.min(adultScore, 1.0);
  }

  // Análisis de violencia
  async analyzeViolence(text: string): Promise<number> {
    await new Promise(resolve => setTimeout(resolve, 90 + Math.random() * 150));
    
    const violenceKeywords = ['violence', 'fight', 'blood', 'weapon', 'hurt', 'pain'];
    const normalizedText = text.toLowerCase();
    
    let violenceScore = 0;
    for (const keyword of violenceKeywords) {
      if (normalizedText.includes(keyword)) {
        violenceScore += 0.3;
      }
    }
    
    violenceScore += Math.random() * 0.1;
    return Math.min(violenceScore, 1.0);
  }

  // Análisis rápido para moderación temprana
  quickToxicityCheck(text: string): number {
    const toxicKeywords = ['hate', 'stupid', 'kill', 'die', 'toxic'];
    const normalizedText = text.toLowerCase();
    
    let score = 0;
    for (const keyword of toxicKeywords) {
      if (normalizedText.includes(keyword)) {
        score += 0.4;
      }
    }
    
    return Math.min(score, 1.0);
  }

  quickSpamCheck(text: string): number {
    const spamIndicators = ['click here', 'buy now', 'subscribe for', 'dm me'];
    const normalizedText = text.toLowerCase();
    
    let score = 0;
    for (const indicator of spamIndicators) {
      if (normalizedText.includes(indicator)) {
        score += 0.5;
      }
    }
    
    return Math.min(score, 1.0);
  }
}

// Simulador de Kafka para moderación
class ModerationKafkaSimulator {
  private topics: Map<string, ((event: any) => void)[]> = new Map();

  subscribe(topic: string, handler: (event: any) => void) {
    const handlers = this.topics.get(topic) || [];
    handlers.push(handler);
    this.topics.set(topic, handlers);
    console.log(`[MODERATION-KAFKA] Subscribed to topic: ${topic}`);
  }

  publish(topic: string, event: any) {
    const handlers = this.topics.get(topic) || [];
    console.log(`[MODERATION-KAFKA] Publishing to topic ${topic}:`, event);
    
    setTimeout(() => {
      handlers.forEach(handler => {
        try {
          handler(event);
        } catch (error) {
          console.error(`[MODERATION-KAFKA] Error in handler for topic ${topic}:`, error);
        }
      });
    }, 10);
  }
}

// Singleton instance
export const moderationService = new ModerationService();

// Integrar con content-service para moderación automática
import { contentService } from './contentService';

// Suscribirse a eventos de contenido procesado
contentService.onContentUpdate((metadata) => {
  if (metadata.status === 'ready') {
    // Trigger moderación automática
    console.log(`[MODERATION-SERVICE] 🚨 Auto-moderating newly processed content: ${metadata.id}`);
    
    const contentData = {
      contentId: metadata.id,
      description: metadata.description,
      title: metadata.title,
      userId: metadata.userId
    };
    
    // Simular evento de Kafka content.processed
    moderationService.moderateContent(contentData).catch(error => {
      console.error(`[MODERATION-SERVICE] Failed to moderate ${metadata.id}:`, error);
    });
  }
});