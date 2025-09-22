// ML Training Service V1 - Simulación del microservicio de entrenamiento (Python con TensorFlow/PyTorch)
import { MLDataset, featureEngineeringService, MLDatasetRow } from './featureEngineeringService';

export interface UserEmbedding {
  userId: string;
  embedding: number[]; // Vector de 64 dimensiones
  lastTrained: Date;
}

export interface ContentEmbedding {
  contentId: string;
  embedding: number[]; // Vector de 64 dimensiones
  lastTrained: Date;
}

export interface MLModel {
  version: string;
  trainedAt: Date;
  userEmbeddings: Map<string, UserEmbedding>;
  contentEmbeddings: Map<string, ContentEmbedding>;
  hyperparameters: {
    embeddingDim: number;
    learningRate: number;
    epochs: number;
    batchSize: number;
  };
  metrics: {
    trainLoss: number;
    validationLoss: number;
    precision: number;
    recall: number;
    f1Score: number;
  };
}

// Simulación del ml-training-service (Python con Scikit-learn/TensorFlow)
class MLTrainingService {
  private currentModel: MLModel | null = null;
  private trainingHistory: MLDataset[] = [];
  private eventBus: EventTarget = new EventTarget();
  private isTraining: boolean = false;
  
  constructor() {
    this.setupTrainingScheduler();
    this.subscribeToDatasetGeneration();
    this.initializeCloudStorage();
  }

  // Inicializar conexión simulada a almacenamiento en nube
  private initializeCloudStorage() {
    console.log(`[ML-TRAINING] Initializing cloud storage connection...`);
    console.log(`[ML-TRAINING] Connected to S3 bucket: trend-ml-datasets`);
    console.log(`[ML-TRAINING] Redis connection established: localhost:6379`);
  }

  // Configurar entrenamiento automático programado
  private setupTrainingScheduler() {
    // En producción esto sería diario (como especificado), aquí cada 5 minutos para demo
    setInterval(() => {
      if (!this.isTraining && this.trainingHistory.length >= 100) {
        console.log(`[ML-TRAINING] Scheduled training triggered with ${this.trainingHistory.length} samples`);
        this.trainModel().catch(error => {
          console.error(`[ML-TRAINING] Scheduled training failed:`, error);
        });
      }
    }, 5 * 60 * 1000); // 5 minutos para demo (sería 24h en producción)
  }

  // Suscribirse a actualizaciones de dataset
  private subscribeToDatasetGeneration() {
    featureEngineeringService.onDatasetGenerated((dataset: MLDataset, filename: string) => {
      console.log(`[ML-TRAINING] 📥 New dataset available: ${filename}`);
      console.log(`[ML-TRAINING] Dataset contains ${dataset.totalRows} interaction records`);
      
      // Procesar nuevo dataset
      this.processNewDataset(dataset);
      
      // Si tenemos suficientes datos, entrenar automáticamente
      if (this.trainingHistory.length >= 500 && !this.isTraining) {
        console.log(`[ML-TRAINING] 🚀 Auto-triggering training with ${this.trainingHistory.length} samples`);
        setTimeout(() => {
          this.trainModel().catch(console.error);
        }, 2000); // Delay pequeño para permitir que se procesen más eventos
      }
    });
  }

  // Procesar nuevo dataset de entrenamiento
  private processNewDataset(dataset: MLDataset) {
    console.log(`[ML-TRAINING] 🔄 Processing dataset from ${dataset.timeWindow.startTime.toISOString()}`);
    
    // Descargar dataset desde cloud storage (simulado)
    const downloadedRows = this.simulateCloudStorageDownload(dataset);
    
    // Convertir a formato de training history
    const trainingExamples = downloadedRows.map(row => ({
      userId: row.userId,
      contentId: row.contentId,
      interactionType: row.interactionType,
      interactionStrength: this.mapInteractionToStrength(row.interactionType),
      timestamp: row.timestamp,
      userFeatures: this.extractUserFeatures(row.userId),
      contentFeatures: this.extractContentFeatures(row.contentId)
    }));
    
    // Agregar a historial de entrenamiento
    this.trainingHistory = [...this.trainingHistory, ...trainingExamples];
    
    // Mantener solo últimos 30 días de datos de entrenamiento
    this.cleanupOldTrainingData();
    
    console.log(`[ML-TRAINING] ✅ Processed ${trainingExamples.length} new training examples`);
    console.log(`[ML-TRAINING] Total training history: ${this.trainingHistory.length} examples`);
  }

  // Simular descarga desde cloud storage (S3/GCS)
  private simulateCloudStorageDownload(dataset: MLDataset): MLDatasetRow[] {
    console.log(`[ML-TRAINING] 📦 Downloading dataset from cloud storage...`);
    
    // Simular tiempo de descarga basado en tamaño
    const downloadTime = Math.min(dataset.totalRows * 0.1, 2000);
    
    return dataset.rows; // En realidad ya tenemos los datos, pero simula el proceso
  }

  // Limpiar datos de entrenamiento antiguos (30 días)
  private cleanupOldTrainingData() {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const originalCount = this.trainingHistory.length;
    
    this.trainingHistory = this.trainingHistory.filter(
      example => example.timestamp > thirtyDaysAgo
    );
    
    const cleanedCount = originalCount - this.trainingHistory.length;
    if (cleanedCount > 0) {
      console.log(`[ML-TRAINING] 🧹 Cleaned up ${cleanedCount} old training examples (>30 days)`);
    }
  }

  // Mapear tipo de interacción a fuerza (para compatibilidad)
  private mapInteractionToStrength(type: string): number {
    const strengthMap = {
      'view': 1,
      'like': 3,
      'comment': 4,
      'share': 5,
      'follow': 2 // Agregar follow como interacción
    };
    return strengthMap[type as keyof typeof strengthMap] || 1;
  }

  // Extraer características reales del usuario
  private extractUserFeatures(userId: string): any {
    // En un sistema real, esto consultaría la base de datos de usuarios
    const userInteractions = this.trainingHistory.filter(h => h.userId === userId);
    const totalViews = userInteractions.filter(h => h.interactionType === 'view').length;
    const totalLikes = userInteractions.filter(h => h.interactionType === 'like').length;
    const totalShares = userInteractions.filter(h => h.interactionType === 'share').length;
    
    const engagementRate = userInteractions.length > 0 
      ? (totalLikes + totalShares) / userInteractions.length 
      : 0;
    
    return { 
      userId, 
      totalViews: totalViews || Math.floor(Math.random() * 200) + 50,
      totalLikes: totalLikes || Math.floor(Math.random() * 100) + 10, 
      averageEngagementRate: engagementRate || Math.random() * 0.5 + 0.2
    };
  }

  // Extraer características reales del contenido
  private extractContentFeatures(contentId: string): any {
    // En un sistema real, esto consultaría la base de datos de contenido
    const contentInteractions = this.trainingHistory.filter(h => h.contentId === contentId);
    const likes = contentInteractions.filter(h => h.interactionType === 'like').length;
    const views = contentInteractions.filter(h => h.interactionType === 'view').length;
    const shares = contentInteractions.filter(h => h.interactionType === 'share').length;
    
    const engagementScore = likes + (shares * 2);
    const qualityScore = views > 0 ? Math.min(engagementScore / views, 1) : 0;
    
    return { 
      contentId, 
      category: this.inferContentCategory(contentId), 
      engagementScore: engagementScore || Math.floor(Math.random() * 50) + 5, 
      qualityScore: qualityScore || Math.random() * 0.5 + 0.3
    };
  }

  // Inferir categoría de contenido basado en ID o características
  private inferContentCategory(contentId: string): string {
    const categories = ['tech', 'fitness', 'food', 'music', 'travel', 'art', 'comedy'];
    const hash = this.hashString(contentId);
    return categories[hash % categories.length];
  }

  // Entrenar modelo de Collaborative Filtering (Matrix Factorization)
  async trainModel(): Promise<MLModel> {
    if (this.isTraining) {
      console.log(`[ML-TRAINING] Training already in progress...`);
      return this.currentModel!;
    }

    this.isTraining = true;
    const startTime = Date.now();
    
    console.log(`[ML-TRAINING] 🧠 Starting Matrix Factorization training...`);
    console.log(`[ML-TRAINING] Training dataset: ${this.trainingHistory.length} interaction examples`);

    try {
      // Simular hiperparámetros
      const hyperparams = { // Parámetros típicos de TruncatedSVD
        embeddingDim: 64,
        learningRate: 0.01,
        epochs: 100,
        batchSize: 256
      };

      // Preparar datos para entrenamiento
      const { userIds, contentIds, interactions } = this.prepareTrainingData();
      
      console.log(`[ML-TRAINING] 📊 Training Matrix:`);
      console.log(`[ML-TRAINING] - Users: ${userIds.length}`);
      console.log(`[ML-TRAINING] - Content Items: ${contentIds.length}`);
      console.log(`[ML-TRAINING] - Interactions: ${interactions.length}`);
      console.log(`[ML-TRAINING] - Embedding Dimensions: ${hyperparams.embeddingDim}`);

      // Simular entrenamiento de Matrix Factorization (TruncatedSVD)
      const { userEmbeddings, contentEmbeddings, metrics } = await this.simulateMatrixFactorization(
        userIds, contentIds, interactions, hyperparams
      );

      const newModel: MLModel = {
        version: `collaborative_filtering_v2_${Date.now()}`,
        trainedAt: new Date(),
        userEmbeddings,
        contentEmbeddings,
        hyperparameters: hyperparams,
        metrics
      };

      // Guardar embeddings en Redis y modelo en S3
      await this.saveModelToStorage(newModel);
      
      this.currentModel = newModel;
      const trainingTime = (Date.now() - startTime) / 1000;
      
      console.log(`[ML-TRAINING] ✅ Training completed successfully!`);
      console.log(`[ML-TRAINING] ⏱️  Training time: ${trainingTime.toFixed(2)}s`);
      console.log(`[ML-TRAINING] 📈 Model Performance:`, metrics);
      console.log(`[ML-TRAINING] 🎯 ML V2.0: Generated ${userEmbeddings.size} user embeddings, ${contentEmbeddings.size} content embeddings`);

      // Notificar que el modelo está listo para el ranking-service
      this.eventBus.dispatchEvent(new CustomEvent('model.trained', { detail: newModel }));

      return newModel;

    } catch (error) {
      console.error(`[ML-TRAINING] Training failed:`, error);
      throw error;
    } finally {
      this.isTraining = false;
    }
  }

  // Preparar datos para entrenamiento
  private prepareTrainingData() {
    console.log(`[ML-TRAINING] 🔧 Preparing sparse interaction matrix...`);
    
    const userIds = [...new Set(this.trainingHistory.map(d => d.userId))];
    const contentIds = [...new Set(this.trainingHistory.map(d => d.contentId))].filter(id => !id.startsWith('user:'));
    
    // Crear matriz de interacciones user-content (sparse matrix simulation)
    const interactions: { userId: string; contentId: string; rating: number }[] = [];
    for (const dataPoint of this.trainingHistory) {
      interactions.push({
        userId: dataPoint.userId,
        contentId: dataPoint.contentId,
        rating: dataPoint.interactionStrength
      });
    }

    console.log(`[ML-TRAINING] ✅ Prepared sparse matrix: ${userIds.length}x${contentIds.length} (${interactions.length} non-zero entries)`);
    
    return { userIds, contentIds, interactions };
  }

  // Simular Matrix Factorization (Collaborative Filtering)
  private async simulateMatrixFactorization( // Simula TruncatedSVD de scikit-learn
    userIds: string[],
    contentIds: string[],
    interactions: { userId: string; contentId: string; rating: number }[],
    hyperparams: any
  ) {
    // Simular tiempo de entrenamiento
    await this.simulateTrainingTime(hyperparams.epochs);
    
    console.log(`[ML-TRAINING] 🔄 Running Matrix Factorization (TruncatedSVD)...`);
    console.log(`[ML-TRAINING] - Components: ${hyperparams.embeddingDim}`);
    console.log(`[ML-TRAINING] - Learning Rate: ${hyperparams.learningRate}`);
    
    const userEmbeddings = new Map<string, UserEmbedding>();
    const contentEmbeddings = new Map<string, ContentEmbedding>();

    // Generar embeddings aleatorios pero coherentes para cada usuario
    for (const userId of userIds) {
      const embedding = this.generateUserEmbedding(userId, hyperparams.embeddingDim);
      userEmbeddings.set(userId, {
        userId,
        embedding,
        lastTrained: new Date()
      });
    }

    // Generar embeddings para contenido
    for (const contentId of contentIds) {
      const embedding = this.generateContentEmbedding(contentId, hyperparams.embeddingDim);
      contentEmbeddings.set(contentId, {
        contentId,
        embedding,
        lastTrained: new Date()
      });
    }

    // Simular métricas de entrenamiento
    const metrics = {
      trainLoss: Math.random() * 0.3 + 0.2,      // 0.2-0.5
      validationLoss: Math.random() * 0.35 + 0.25, // 0.25-0.6
      precision: Math.random() * 0.25 + 0.7,     // 0.7-0.95
      recall: Math.random() * 0.25 + 0.65,       // 0.65-0.9
      f1Score: Math.random() * 0.25 + 0.67       // 0.67-0.92
    };
    
    console.log(`[ML-TRAINING] 📊 Training Metrics: Loss=${metrics.trainLoss.toFixed(3)}, F1=${metrics.f1Score.toFixed(3)}`);

    return { userEmbeddings, contentEmbeddings, metrics };
  }

  // Generar embedding coherente para usuario
  private generateUserEmbedding(userId: string, dim: number): number[] {
    const userProfile = featureEngineeringService.getUserProfile(userId);
    const embedding = new Array(dim);
    
    // Usar hash del userId como seed para consistencia
    const seed = this.hashString(userId);
    
    for (let i = 0; i < dim; i++) {
      // Generar números pseudo-aleatorios basados en el seed y las características del usuario
      let value = Math.sin(seed + i * 1.234) * 0.5;
      
      // Incorporar características del usuario si están disponibles
      if (userProfile) {
        // Influencia de tasa de engagement
        value += (userProfile.averageEngagementRate - 0.5) * 0.3;
        
        // Influencia de categorías preferidas
        if (userProfile.preferredCategories.includes('tech')) value += 0.1;
        if (userProfile.preferredCategories.includes('fitness')) value -= 0.1;
        if (userProfile.preferredCategories.includes('music')) value += 0.05;
      }
      
      // Normalizar a rango [-1, 1]
      embedding[i] = Math.max(-1, Math.min(1, value));
    }
    
    return embedding;
  }

  // Generar embedding coherente para contenido
  private generateContentEmbedding(contentId: string, dim: number): number[] {
    const contentProfile = featureEngineeringService.getContentProfile(contentId);
    const embedding = new Array(dim);
    
    const seed = this.hashString(contentId);
    
    for (let i = 0; i < dim; i++) {
      let value = Math.cos(seed + i * 0.987) * 0.5;
      
      if (contentProfile) {
        // Incorporar características del contenido
        value += (contentProfile.qualityScore - 0.5) * 0.4;
        value += (contentProfile.viralityScore - 0.5) * 0.3;
        value += (contentProfile.freshnessFactor - 0.5) * 0.2;
        
        // Influencia de la categoría
        const categoryInfluence = this.getCategoryInfluence(contentProfile.category, i);
        value += categoryInfluence;
      }
      
      embedding[i] = Math.max(-1, Math.min(1, value));
    }
    
    return embedding;
  }

  // Obtener influencia de categoría en dimensión específica
  private getCategoryInfluence(category: string, dimension: number): number {
    const categoryMap: { [key: string]: number } = {
      'tech': 0.1,
      'fitness': -0.1,
      'food': 0.05,
      'music': 0.08,
      'travel': -0.05,
      'art': 0.12,
      'comedy': -0.08
    };
    
    const baseInfluence = categoryMap[category] || 0;
    return baseInfluence * Math.sin(dimension * 0.5);
  }

  // Hash string simple para generar seeds consistentes
  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash) / 2147483647; // Normalize to [0, 1]
  }

  // Simular tiempo de entrenamiento
  private async simulateTrainingTime(epochs: number) {
    const totalTime = Math.min(epochs * 50, 5000); // Max 5 segundos para demo
    await new Promise(resolve => setTimeout(resolve, totalTime));
  }

  // Simular guardado del modelo en Redis/S3
  private async saveModelToStorage(model: MLModel) {
    console.log(`[ML-TRAINING] 💾 Saving model ${model.version}...`);
    
    // Simular guardado de embeddings en Redis (bulk pipeline)
    console.log(`[ML-TRAINING] 📝 Uploading user embeddings to Redis...`);
    await this.simulateRedisUpload(model.userEmbeddings, 'user_embedding');
    
    console.log(`[ML-TRAINING] 📝 Uploading content embeddings to Redis...`);
    await this.simulateRedisUpload(model.contentEmbeddings, 'content_embedding');
    
    // Simular guardado del modelo completo en S3
    console.log(`[ML-TRAINING] 📦 Uploading complete model to S3...`);
    await this.simulateS3ModelUpload(model);
    
    console.log(`[ML-TRAINING] ✅ Model saved successfully!`);
    console.log(`[ML-TRAINING] - Redis: ${model.userEmbeddings.size} user + ${model.contentEmbeddings.size} content embeddings`);
    console.log(`[ML-TRAINING] - S3: Complete model archived for versioning`);
  }

  // Simular subida masiva a Redis con pipeline
  private async simulateRedisUpload(embeddings: Map<string, any>, keyPrefix: string) {
    const batchSize = 100; // Redis pipeline típico
    const batches = Math.ceil(embeddings.size / batchSize);
    
    for (let i = 0; i < batches; i++) {
      // Simular tiempo de batch upload
      await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 100));
    }
    
    console.log(`[ML-TRAINING] ✅ Uploaded ${embeddings.size} ${keyPrefix}s to Redis in ${batches} batches`);
  }

  // Simular subida del modelo completo a S3
  private async simulateS3ModelUpload(model: MLModel) {
    const modelSize = (model.userEmbeddings.size + model.contentEmbeddings.size) * model.hyperparameters.embeddingDim * 4; // 4 bytes per float
    const uploadTime = Math.min(modelSize / 1000000 * 1000, 3000); // Max 3 seconds
    
    await new Promise(resolve => setTimeout(resolve, uploadTime));
    
    const modelPath = `models/${model.version}.pkl`;
    console.log(`[ML-TRAINING] 📁 Model saved to s3://trend-ml-models/${modelPath} (${(modelSize/1024/1024).toFixed(1)}MB)`);
  }

  // Calcular similitud coseno entre dos vectores
  private cosineSimilarity(vectorA: number[], vectorB: number[]): number {
    const dotProduct = vectorA.reduce((sum, a, i) => sum + a * vectorB[i], 0);
    const magnitudeA = Math.sqrt(vectorA.reduce((sum, a) => sum + a * a, 0));
    const magnitudeB = Math.sqrt(vectorB.reduce((sum, b) => sum + b * b, 0));
    
    if (magnitudeA === 0 || magnitudeB === 0) return 0;
    return dotProduct / (magnitudeA * magnitudeB);
  }

  // API pública - Obtener recomendaciones para usuario
  getRecommendations(userId: string, topK: number = 500): { contentId: string; score: number }[] {
    if (!this.currentModel) {
      console.log(`[ML-TRAINING] No trained model available for recommendations`);
      return [];
    }

    const userEmbedding = this.currentModel.userEmbeddings.get(userId);
    if (!userEmbedding) {
      console.log(`[ML-TRAINING] User ${userId} not found in trained model`);
      return [];
    }

    const recommendations: { contentId: string; score: number }[] = [];

    // Calcular similitud con todos los contenidos
    for (const [contentId, contentEmbedding] of this.currentModel.contentEmbeddings) {
      if (contentId.startsWith('user:')) continue; // Skip user-follow embeddings
      
      const similarity = this.cosineSimilarity(userEmbedding.embedding, contentEmbedding.embedding);
      recommendations.push({ contentId, score: similarity });
    }

    // Ordenar por score y tomar top K
    return recommendations
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  // API pública - Obtener modelo actual
  getCurrentModel(): MLModel | null {
    return this.currentModel;
  }

  // API pública - Suscribirse a nuevos modelos entrenados
  onModelTrained(callback: (model: MLModel) => void) {
    this.eventBus.addEventListener('model.trained', (event: any) => {
      callback(event.detail);
    });
  }

  // API pública - Forzar reentrenamiento
  async forceRetrain(): Promise<MLModel> {
    return this.trainModel();
  }

  // Estadísticas del servicio
  getServiceStats() {
    return {
      currentModelVersion: this.currentModel?.version || 'none',
      lastTrainedAt: this.currentModel?.trainedAt || null,
      trainingDataSize: this.trainingHistory.length,
      isTraining: this.isTraining,
      modelMetrics: this.currentModel?.metrics || null,
      embeddingStats: this.currentModel ? {
        users: this.currentModel.userEmbeddings.size,
        content: this.currentModel.contentEmbeddings.size
      } : null
    };
  }
}

// Singleton instance
export const mlTrainingService = new MLTrainingService();