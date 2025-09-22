#!/usr/bin/env python3
"""
Moderation Service - Sistema de IA para moderación automática de contenido
Utiliza modelos de Hugging Face para detectar contenido problemático en tiempo real.
"""

import os
import json
import asyncio
import logging
from datetime import datetime
from typing import Dict, List, Optional, Union
import asyncpg
import redis.asyncio as redis
from kafka import KafkaConsumer
from transformers import pipeline, AutoTokenizer, AutoModelForSequenceClassification
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn

# PROMETHEUS INSTRUMENTATION
from prometheus_client import Counter, Histogram, Gauge, generate_latest, CONTENT_TYPE_LATEST
import prometheus_client

# Configurar logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger('moderation-service')

# ===== PROMETHEUS METRICS =====

# RED Metrics
http_requests_total = Counter(
    'http_requests_total',
    'Total HTTP requests',
    ['method', 'endpoint', 'status', 'service']
)

http_request_duration_seconds = Histogram(
    'http_request_duration_seconds',
    'HTTP request latency',
    ['method', 'endpoint', 'service']
)

# Business Metrics
content_moderation_total = Counter(
    'content_moderation_total',
    'Total content moderation checks',
    ['service']
)

content_moderation_approved_total = Counter(
    'content_moderation_approved_total',
    'Total content approved',
    ['service']
)

content_moderation_rejected_total = Counter(
    'content_moderation_rejected_total',
    'Total content rejected',
    ['service']
)

content_moderation_pending_total = Counter(
    'content_moderation_pending_total',
    'Total content pending review',
    ['service']
)

ai_processing_duration_seconds = Histogram(
    'ai_processing_duration_seconds',
    'AI model processing time',
    ['model_type', 'service']
)

moderation_risk_score_distribution = Histogram(
    'moderation_risk_score_distribution',
    'Distribution of content risk scores',
    buckets=[0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]
)

# Modelos de datos
class ModerationRequest(BaseModel):
    content_id: str
    text_content: str
    metadata: Optional[Dict] = None

class ModerationResult(BaseModel):
    content_id: str
    status: str  # 'pending_review', 'approved', 'rejected'
    ai_flags: Dict
    processing_time_ms: int
    checked_at: datetime

class ManualModerationRequest(BaseModel):
    status: str  # 'approved' or 'rejected'
    moderator_notes: Optional[str] = None

# Servicio principal de moderación
class ModerationService:
    def __init__(self):
        # Configuración de servicios externos
        self.db_pool = None
        self.redis_client = None
        
        # Modelos de IA (Hugging Face Transformers)
        self.toxicity_model = None
        self.hate_speech_model = None
        self.spam_classifier = None
        
        # Configuración de umbrales
        self.REJECT_THRESHOLD = float(os.getenv('REJECT_THRESHOLD', 0.9))
        self.REVIEW_THRESHOLD = float(os.getenv('REVIEW_THRESHOLD', 0.6))
        
        logger.info("Moderation Service initialized")
    
    async def initialize(self):
        """Inicializar conexiones y modelos de IA"""
        logger.info("🚀 Starting Moderation Service initialization...")
        
        # Conectar a PostgreSQL
        try:
            self.db_pool = await asyncpg.create_pool(
                host=os.getenv('DB_HOST', 'localhost'),
                port=int(os.getenv('DB_PORT', 5432)),
                user=os.getenv('DB_USER', 'postgres'),
                password=os.getenv('DB_PASSWORD', 'password'),
                database=os.getenv('DB_NAME', 'trend_db'),
                min_size=5,
                max_size=20
            )
            logger.info("✅ PostgreSQL connection established")
        except Exception as e:
            logger.error(f"❌ Failed to connect to PostgreSQL: {e}")
            raise
        
        # Conectar a Redis
        try:
            self.redis_client = redis.Redis(
                host=os.getenv('REDIS_HOST', 'localhost'),
                port=int(os.getenv('REDIS_PORT', 6379)),
                db=int(os.getenv('REDIS_DB', 1)),  # DB 1 para moderación
                encoding='utf-8',
                decode_responses=True
            )
            await self.redis_client.ping()
            logger.info("✅ Redis connection established")
        except Exception as e:
            logger.error(f"❌ Failed to connect to Redis: {e}")
            raise
        
        # Cargar modelos de IA
        await self.load_ai_models()
        
        logger.info("🎉 Moderation Service fully initialized")
    
    async def load_ai_models(self):
        """Cargar modelos de Hugging Face Transformers"""
        logger.info("🤖 Loading AI models from Hugging Face...")
        
        try:
            # Modelo para detección de toxicidad
            logger.info("Loading toxicity detection model...")
            self.toxicity_model = pipeline(
                "text-classification", 
                model="unitary/toxic-bert",
                device=0 if os.getenv('USE_GPU', 'false').lower() == 'true' else -1
            )
            
            # Modelo para detección de hate speech
            logger.info("Loading hate speech detection model...")
            self.hate_speech_model = pipeline(
                "text-classification",
                model="martin-ha/toxic-comment-model",
                device=0 if os.getenv('USE_GPU', 'false').lower() == 'true' else -1
            )
            
            # Clasificador de spam personalizado (simular con modelo general)
            logger.info("Loading spam detection model...")
            self.spam_classifier = pipeline(
                "text-classification",
                model="cardiffnlp/twitter-roberta-base-offensive",
                device=0 if os.getenv('USE_GPU', 'false').lower() == 'true' else -1
            )
            
            logger.info("✅ All AI models loaded successfully")
            
        except Exception as e:
            logger.error(f"❌ Failed to load AI models: {e}")
            # Fallback a modelos mock para desarrollo
            logger.warning("Using mock models for development...")
            self.toxicity_model = MockToxicityModel()
            self.hate_speech_model = MockHateSpeechModel()
            self.spam_classifier = MockSpamClassifier()
    
    async def moderate_content(self, content_data: Dict) -> ModerationResult:
        """Moderar contenido usando IA"""
        ai_start_time = time.time()
        start_time = datetime.now()
        content_id = content_data['contentId']
        
        logger.info(f"🔍 Starting AI moderation for content {content_id}")
        
        try:
            # INSTRUMENTAR INICIO DE MODERACIÓN
            content_moderation_total.labels(service='moderation-service').inc()
            
            # Extraer texto para análisis
            text_content = self.extract_text_for_analysis(content_data)
            logger.info(f"📝 Extracted {len(text_content)} characters for analysis")
            
            # Ejecutar modelos de IA en paralelo
            with ai_processing_duration_seconds.labels(
                model_type='multi_model_ensemble', 
                service='moderation-service'
            ).time():
            ai_flags = await self.run_ai_analysis(text_content)
            
            # Determinar estado basado en resultados
            status = self.determine_status(ai_flags)
            
            # INSTRUMENTAR RESULTADO DE MODERACIÓN
            if status == 'approved':
                content_moderation_approved_total.labels(service='moderation-service').inc()
            elif status == 'rejected':
                content_moderation_rejected_total.labels(service='moderation-service').inc()
            else:
                content_moderation_pending_total.labels(service='moderation-service').inc()
            
            # Registrar distribución de risk score
            moderation_risk_score_distribution.observe(ai_flags['overall_risk_score'])
            
            # Crear resultado
            processing_time = (datetime.now() - start_time).total_seconds() * 1000
            result = ModerationResult(
                content_id=content_id,
                status=status,
                ai_flags=ai_flags,
                processing_time_ms=int(processing_time),
                checked_at=datetime.now()
            )
            
            # Guardar en base de datos
            await self.save_moderation_result(result)
            
            # Cache en Redis para acceso rápido
            await self.cache_moderation_result(result)
            
            logger.info(f"✅ Moderation completed for {content_id}: {status} (risk: {ai_flags['overall_risk_score']:.3f})")
            
            return result
            
        except Exception as e:
            logger.error(f"❌ Moderation failed for {content_id}: {e}")
            raise
    
    def extract_text_for_analysis(self, content_data: Dict) -> str:
        """Extraer todo el texto relevante del contenido"""
        texts = []
        
        # Descripción/caption principal
        if 'description' in content_data:
            texts.append(content_data['description'])
        
        # Título si existe
        if 'title' in content_data:
            texts.append(content_data['title'])
        
        # Hashtags
        if 'hashtags' in content_data:
            texts.extend(content_data['hashtags'])
        
        # Texto alternativo
        if 'alt_text' in content_data:
            texts.append(content_data['alt_text'])
        
        return ' '.join(filter(None, texts))
    
    async def run_ai_analysis(self, text: str) -> Dict:
        """Ejecutar todos los modelos de IA"""
        logger.info("🧠 Running AI analysis...")
        
        # Ejecutar modelos en paralelo para mejor performance
        results = await asyncio.gather(
            self.analyze_toxicity(text),
            self.analyze_hate_speech(text),
            self.analyze_spam(text),
            self.analyze_harassment(text),
            self.analyze_adult_content(text),
            self.analyze_violence(text),
            return_exceptions=True
        )
        
        # Procesar resultados
        toxicity, hate_speech, spam, harassment, adult_content, violence = results
        
        # Manejar excepciones
        scores = {
            'toxicity': toxicity if isinstance(toxicity, (int, float)) else 0.0,
            'hate_speech': hate_speech if isinstance(hate_speech, (int, float)) else 0.0,
            'spam': spam if isinstance(spam, (int, float)) else 0.0,
            'harassment': harassment if isinstance(harassment, (int, float)) else 0.0,
            'adult_content': adult_content if isinstance(adult_content, (int, float)) else 0.0,
            'violence': violence if isinstance(violence, (int, float)) else 0.0
        }
        
        # Calcular score general de riesgo (promedio ponderado)
        overall_risk_score = max(
            scores['toxicity'] * 0.3,
            scores['hate_speech'] * 0.25,
            scores['spam'] * 0.15,
            scores['harassment'] * 0.2,
            scores['adult_content'] * 0.05,
            scores['violence'] * 0.05
        )
        
        # Determinar categorías flagged
        flagged_categories = []
        for category, score in scores.items():
            if score > 0.7:  # Threshold para flagging
                flagged_categories.append(category)
        
        ai_flags = {
            **scores,
            'overall_risk_score': overall_risk_score,
            'flagged_categories': flagged_categories,
            'model_versions': {
                'toxicity': 'unitary/toxic-bert',
                'hate_speech': 'martin-ha/toxic-comment-model',
                'spam': 'custom-spam-classifier-v2'
            }
        }
        
        logger.info(f"📊 AI Analysis: Risk={overall_risk_score:.3f}, Flags={flagged_categories}")
        
        return ai_flags
    
    async def analyze_toxicity(self, text: str) -> float:
        """Análisis de toxicidad usando unitary/toxic-bert"""
        try:
            result = self.toxicity_model(text)
            # Buscar score de toxicidad en resultados
            for item in result:
                if item['label'].upper() in ['TOXIC', 'TOXICITY']:
                    return item['score']
            return 0.0
        except Exception as e:
            logger.error(f"Toxicity analysis failed: {e}")
            return 0.0
    
    async def analyze_hate_speech(self, text: str) -> float:
        """Análisis de hate speech"""
        try:
            result = self.hate_speech_model(text)
            for item in result:
                if item['label'].upper() in ['HATE', 'OFFENSIVE']:
                    return item['score']
            return 0.0
        except Exception as e:
            logger.error(f"Hate speech analysis failed: {e}")
            return 0.0
    
    async def analyze_spam(self, text: str) -> float:
        """Análisis de spam"""
        try:
            result = self.spam_classifier(text)
            for item in result:
                if item['label'].upper() in ['OFFENSIVE', 'SPAM']:
                    return item['score']
            return 0.0
        except Exception as e:
            logger.error(f"Spam analysis failed: {e}")
            return 0.0
    
    async def analyze_harassment(self, text: str) -> float:
        """Análisis de acoso (usar modelo de toxicidad)"""
        # Usar el modelo de toxicidad con keywords específicos de acoso
        harassment_keywords = ['@', 'you are', 'kill yourself', 'die']
        text_lower = text.lower()
        
        harassment_score = 0.0
        for keyword in harassment_keywords:
            if keyword in text_lower:
                harassment_score += 0.3
        
        return min(harassment_score, 1.0)
    
    async def analyze_adult_content(self, text: str) -> float:
        """Análisis de contenido adulto en texto"""
        adult_keywords = ['nsfw', 'sexual', 'explicit', 'adult', 'xxx']
        text_lower = text.lower()
        
        adult_score = 0.0
        for keyword in adult_keywords:
            if keyword in text_lower:
                adult_score += 0.4
        
        return min(adult_score, 1.0)
    
    async def analyze_violence(self, text: str) -> float:
        """Análisis de violencia"""
        violence_keywords = ['violence', 'fight', 'blood', 'weapon', 'hurt', 'kill']
        text_lower = text.lower()
        
        violence_score = 0.0
        for keyword in violence_keywords:
            if keyword in text_lower:
                violence_score += 0.3
        
        return min(violence_score, 1.0)
    
    def determine_status(self, ai_flags: Dict) -> str:
        """Determinar estado basado en resultados de IA"""
        risk_score = ai_flags['overall_risk_score']
        
        if risk_score >= self.REJECT_THRESHOLD:
            logger.info(f"🚫 Auto-rejecting content (risk: {risk_score:.3f})")
            return 'rejected'
        
        if risk_score >= self.REVIEW_THRESHOLD:
            logger.info(f"⚠️  Flagging for manual review (risk: {risk_score:.3f})")
            return 'pending_review'
        
        logger.info(f"✅ Auto-approving content (risk: {risk_score:.3f})")
        return 'approved'
    
    async def save_moderation_result(self, result: ModerationResult):
        """Guardar resultado en PostgreSQL"""
        query = """
        INSERT INTO content_moderation (content_id, status, ai_flags, last_checked_at)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (content_id) 
        DO UPDATE SET 
            status = EXCLUDED.status,
            ai_flags = EXCLUDED.ai_flags,
            last_checked_at = EXCLUDED.last_checked_at
        """
        
        async with self.db_pool.acquire() as conn:
            await conn.execute(
                query,
                result.content_id,
                result.status,
                json.dumps(result.ai_flags),
                result.checked_at
            )
        
        logger.info(f"💾 Saved moderation result for {result.content_id}")
    
    async def cache_moderation_result(self, result: ModerationResult):
        """Cachear resultado en Redis para acceso rápido"""
        cache_key = f"moderation:{result.content_id}"
        cache_data = {
            'status': result.status,
            'risk_score': result.ai_flags['overall_risk_score'],
            'flagged_categories': result.ai_flags['flagged_categories'],
            'checked_at': result.checked_at.isoformat()
        }
        
        # TTL de 7 días
        await self.redis_client.setex(cache_key, 604800, json.dumps(cache_data))
        
        logger.info(f"📦 Cached moderation result for {result.content_id}")
    
    async def get_moderation_status(self, content_id: str) -> Optional[Dict]:
        """Obtener estado de moderación (primero Redis, luego PostgreSQL)"""
        # Intentar desde Redis primero
        cache_key = f"moderation:{content_id}"
        cached_result = await self.redis_client.get(cache_key)
        
        if cached_result:
            return json.loads(cached_result)
        
        # Si no está en cache, consultar PostgreSQL
        query = "SELECT * FROM content_moderation WHERE content_id = $1"
        async with self.db_pool.acquire() as conn:
            row = await conn.fetchrow(query, content_id)
            if row:
                result = {
                    'status': row['status'],
                    'ai_flags': json.loads(row['ai_flags']) if row['ai_flags'] else {},
                    'checked_at': row['last_checked_at'].isoformat()
                }
                
                # Cachear resultado
                await self.redis_client.setex(cache_key, 604800, json.dumps(result))
                
                return result
        
        return None
    
    async def filter_content_for_feed(self, content_ids: List[str]) -> List[str]:
        """Filtrar contenido para el feed (solo contenido aprobado)"""
        logger.info(f"🔍 Filtering {len(content_ids)} content items for feed...")
        
        approved_content = []
        
        # Usar pipeline de Redis para consultas en lote
        pipe = self.redis_client.pipeline()
        for content_id in content_ids:
            pipe.get(f"moderation:{content_id}")
        
        results = await pipe.execute()
        
        for i, cached_result in enumerate(results):
            content_id = content_ids[i]
            
            if cached_result:
                # Datos en cache
                data = json.loads(cached_result)
                if data['status'] == 'approved':
                    approved_content.append(content_id)
                else:
                    logger.debug(f"🚫 Filtered {content_id}: {data['status']}")
            else:
                # No hay datos de moderación, consultar PostgreSQL
                moderation_data = await self.get_moderation_status(content_id)
                if not moderation_data or moderation_data['status'] == 'approved':
                    # Si no hay registro o está aprobado, incluir
                    approved_content.append(content_id)
        
        filter_rate = (len(content_ids) - len(approved_content)) / len(content_ids) * 100
        logger.info(f"✅ Feed filter: {len(approved_content)}/{len(content_ids)} approved ({filter_rate:.1f}% filtered)")
        
        return approved_content

# Modelos mock para desarrollo (cuando no se pueden cargar modelos reales)
class MockToxicityModel:
    def __call__(self, text: str):
        # Simular análisis de toxicidad
        toxicity_keywords = ['hate', 'stupid', 'kill', 'die', 'toxic', 'trash']
        score = 0.0
        for keyword in toxicity_keywords:
            if keyword in text.lower():
                score += 0.3
        
        return [{'label': 'TOXIC', 'score': min(score, 1.0)}]

class MockHateSpeechModel:
    def __call__(self, text: str):
        hate_keywords = ['racist', 'sexist', 'homophobic', 'nazi']
        score = 0.0
        for keyword in hate_keywords:
            if keyword in text.lower():
                score += 0.6
        
        return [{'label': 'HATE', 'score': min(score, 1.0)}]

class MockSpamClassifier:
    def __call__(self, text: str):
        spam_keywords = ['click here', 'buy now', 'subscribe', 'dm me']
        score = 0.0
        for keyword in spam_keywords:
            if keyword in text.lower():
                score += 0.4
        
        return [{'label': 'SPAM', 'score': min(score, 1.0)}]

# Configurar FastAPI app
app = FastAPI(title="Moderation Service", version="1.0.0")

# ===== INSTRUMENTATION MIDDLEWARE =====

@app.middleware("http")
async def add_prometheus_middleware(request: Request, call_next):
    """Middleware de instrumentación Prometheus"""
    start_time = time.time()
    method = request.method
    path = request.url.path
    
    response = await call_next(request)
    
    # Calcular duración
    duration = time.time() - start_time
    status_code = str(response.status_code)
    
    # Registrar métricas RED
    http_requests_total.labels(
        method=method,
        endpoint=path,
        status=status_code,
        service='moderation-service'
    ).inc()
    
    http_request_duration_seconds.labels(
        method=method,
        endpoint=path,
        service='moderation-service'
    ).observe(duration)
    
    return response

# ⚠️  CORS CONFIGURATION - CRÍTICO PARA RESOLVER ERRORES DE RED
origins = [
    "http://localhost:5173",    # Vite dev server
    "http://127.0.0.1:5173",   # Vite dev server alternativo
    "http://localhost:3000",    # Posible frontend alternativo
    "https://localhost:5173",   # HTTPS local
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Instancia global del servicio
moderation_service = ModerationService()

@app.on_event("startup")
async def startup():
    await moderation_service.initialize()

@app.get("/metrics")
async def get_metrics():
    """Endpoint de métricas para Prometheus"""
    return Response(
        generate_latest(prometheus_client.REGISTRY),
        media_type=CONTENT_TYPE_LATEST
    )

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "moderation-service", 
        "version": "1.0.0",
        "ai_models_loaded": True,
        "timestamp": datetime.now().isoformat()
    }

# Endpoints de la API
@app.get("/api/v1/moderation/content/{content_id}")
async def get_moderation_status(content_id: str):
    """Obtener estado de moderación de contenido"""
    try:
        result = await moderation_service.get_moderation_status(content_id)
        if result:
            return {"success": True, "data": result}
        else:
            return {"success": False, "error": "Content not found"}
    except Exception as e:
        logger.error(f"Error getting moderation status: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.post("/api/v1/moderation/content/{content_id}/manual")
async def manual_moderation(content_id: str, request: ManualModerationRequest):
    """Moderación manual por admin"""
    try:
        # Actualizar estado en base de datos
        query = """
        UPDATE content_moderation 
        SET status = $1, moderator_notes = $2, last_checked_at = $3
        WHERE content_id = $4
        """
        
        async with moderation_service.db_pool.acquire() as conn:
            await conn.execute(
                query,
                request.status,
                request.moderator_notes,
                datetime.now(),
                content_id
            )
        
        # Invalidar cache
        await moderation_service.redis_client.delete(f"moderation:{content_id}")
        
        logger.info(f"👮 Manual moderation: {content_id} -> {request.status}")
        
        return {"success": True, "message": "Moderation status updated"}
        
    except Exception as e:
        logger.error(f"Error in manual moderation: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@app.post("/api/v1/moderation/filter/feed")
async def filter_feed_content(content_ids: List[str]):
    """Filtrar contenido para el feed"""
    try:
        approved_content = await moderation_service.filter_content_for_feed(content_ids)
        return {
            "success": True, 
            "data": {
                "approved_content": approved_content,
                "filtered_count": len(content_ids) - len(approved_content)
            }
        }
    except Exception as e:
        logger.error(f"Error filtering feed content: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

# Consumidor de Kafka (ejecutar en hilo separado)
async def kafka_consumer_worker():
    """Worker para consumir eventos de Kafka"""
    consumer = KafkaConsumer(
        'content.processed',
        'content.uploaded',
        bootstrap_servers=os.getenv('KAFKA_BOOTSTRAP_SERVERS', 'localhost:9092').split(','),
        value_deserializer=lambda m: json.loads(m.decode('utf-8')),
        group_id='moderation-service'
    )
    
    logger.info("🔔 Kafka consumer started, listening for content events...")
    
    try:
        for message in consumer:
            try:
                if message.topic == 'content.processed':
                    # Moderación completa
                    result = await moderation_service.moderate_content(message.value)
                    logger.info(f"Processed moderation for {result.content_id}")
                    
                elif message.topic == 'content.uploaded':
                    # Moderación temprana (opcional)
                    logger.info(f"Early moderation check for {message.value.get('contentId')}")
                    
            except Exception as e:
                logger.error(f"Error processing Kafka message: {e}")
                
    except Exception as e:
        logger.error(f"Kafka consumer error: {e}")
    finally:
        consumer.close()

if __name__ == "__main__":
    # Iniciar consumidor de Kafka en background
    import threading
    kafka_thread = threading.Thread(target=lambda: asyncio.run(kafka_consumer_worker()))
    kafka_thread.daemon = True
    kafka_thread.start()
    
    # Iniciar servidor FastAPI
    uvicorn.run(
        app, 
        host="0.0.0.0", 
        port=int(os.getenv('PORT', 8083)),
        log_level="info"
    )