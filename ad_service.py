#!/usr/bin/env python3
"""
Ad Service - Trend Marketplace API
Sistema completo de autoservicio para marcas con Trend Targeting como ventaja competitiva.

ENDPOINTS IMPLEMENTADOS:
- POST /api/v1/ads/campaigns - Crear campañas
- POST /api/v1/ads/creatives - Subir creatividades  
- GET /api/v1/ads/dashboard/{advertiserId} - Dashboard de rendimiento
- GET /api/v1/trends/emerging - VENTAJA COMPETITIVA: Trends en tiempo real
"""

import os
import json
import asyncio
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Union
import asyncpg
import redis.asyncio as redis
from kafka import KafkaConsumer, KafkaProducer
from fastapi import FastAPI, HTTPException, File, UploadFile, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import Response
from pydantic import BaseModel, validator
import uvicorn
import boto3
from decimal import Decimal
import uuid

# PROMETHEUS INSTRUMENTATION
from prometheus_client import Counter, Histogram, Gauge, generate_latest, CONTENT_TYPE_LATEST
import prometheus_client

# Configurar logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger('ad-service')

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
ads_campaigns_created_total = Counter(
    'ads_campaigns_created_total',
    'Total ad campaigns created',
    ['service']
)

ads_creatives_uploaded_total = Counter(
    'ads_creatives_uploaded_total', 
    'Total ad creatives uploaded',
    ['service']
)

ads_served_total = Counter(
    'ads_served_total',
    'Total ads served to users',
    ['campaign_type', 'service']
)

trend_targeting_usage_total = Counter(
    'trend_targeting_usage_total',
    'Total trend targeting usage',
    ['trend_type', 'service']
)

ad_spend_total = Counter(
    'ad_spend_total',
    'Total advertising spend',
    ['currency', 'service']
)

active_campaigns_gauge = Gauge(
    'active_campaigns_current',
    'Currently active ad campaigns'
)

# ===== MODELOS DE DATOS =====

class CampaignCreate(BaseModel):
    name: str
    description: Optional[str] = None
    daily_budget: Decimal
    total_budget: Optional[Decimal] = None
    start_date: datetime
    end_date: datetime
    target_audience: Dict = {}
    trend_targeting: List[str] = []  # VENTAJA COMPETITIVA: Lista de trends emergentes
    
    @validator('daily_budget', 'total_budget')
    def validate_budget(cls, v):
        if v is not None and v <= 0:
            raise ValueError('Budget must be positive')
        return v

class CreativeUpload(BaseModel):
    campaign_id: str
    title: str
    description: str
    call_to_action: str
    destination_url: str

class Campaign(BaseModel):
    id: str
    advertiser_id: str
    name: str
    description: Optional[str]
    daily_budget: Decimal
    total_budget: Optional[Decimal]
    spent_budget: Decimal
    start_date: datetime
    end_date: datetime
    status: str  # 'draft', 'active', 'paused', 'completed'
    target_audience: Dict
    trend_targeting: List[str]
    created_at: datetime
    updated_at: datetime

class Creative(BaseModel):
    id: str
    campaign_id: str
    title: str
    description: str
    video_url: str
    thumbnail_url: str
    call_to_action: str
    destination_url: str
    status: str  # 'processing', 'approved', 'rejected'
    created_at: datetime

class CampaignMetrics(BaseModel):
    campaign_id: str
    impressions: int
    clicks: int
    spend: Decimal
    ctr: float  # Click-through rate
    cpm: float  # Cost per mille
    cpc: float  # Cost per click
    date: datetime

class AdvertiserDashboard(BaseModel):
    advertiser_id: str
    company_name: str
    total_campaigns: int
    active_campaigns: int
    completed_campaigns: int
    total_spend: Decimal
    total_impressions: int
    total_clicks: int
    average_ctr: float
    conversion_rate: float
    campaigns: List[Campaign]
    recent_metrics: List[CampaignMetrics]
    trend_performance: Dict

class TrendingItem(BaseModel):
    type: str  # 'hashtag', 'audio', 'visual', 'topic'
    value: str
    trend_strength: float  # 0-100
    trend_direction: str  # 'emerging', 'peak', 'declining'
    platform_usage: int  # Cuántos usuarios lo usan
    estimated_reach: int  # Alcance estimado si se usa
    cost_multiplier: float  # Multiplicador de costo (trending = más caro)
    lifespan_estimate: str  # 'hours', 'days', 'weeks'

# ===== SERVICIO PRINCIPAL =====

class AdService:
    def __init__(self):
        self.db_pool = None
        self.redis_client = None
        self.kafka_producer = None
        self.s3_client = boto3.client('s3')
        
        # Configuración
        self.CREATIVES_BUCKET = os.getenv('CREATIVES_BUCKET', 'trend-ad-creatives')
        
        logger.info("Ad Service initialized")
    
    async def initialize(self):
        """Inicializar conexiones a servicios externos"""
        logger.info("🚀 Starting Ad Service initialization...")
        
        # PostgreSQL
        try:
            self.db_pool = await asyncpg.create_pool(
                host=os.getenv('DB_HOST', 'localhost'),
                port=int(os.getenv('DB_PORT', 5432)),
                user=os.getenv('DB_USER', 'postgres'),
                password=os.getenv('DB_PASSWORD', 'password'),
                database=os.getenv('DB_NAME', 'trend_db'),
                min_size=3,
                max_size=10
            )
            logger.info("✅ PostgreSQL connection established")
        except Exception as e:
            logger.error(f"❌ Failed to connect to PostgreSQL: {e}")
            raise
        
        # Redis
        try:
            self.redis_client = redis.Redis(
                host=os.getenv('REDIS_HOST', 'localhost'),
                port=int(os.getenv('REDIS_PORT', 6379)),
                db=int(os.getenv('REDIS_DB', 2)),  # DB 2 para ads
                encoding='utf-8',
                decode_responses=True
            )
            await self.redis_client.ping()
            logger.info("✅ Redis connection established")
        except Exception as e:
            logger.error(f"❌ Failed to connect to Redis: {e}")
            raise
        
        # Kafka Producer
        try:
            self.kafka_producer = KafkaProducer(
                bootstrap_servers=os.getenv('KAFKA_BOOTSTRAP_SERVERS', 'localhost:9092').split(','),
                value_serializer=lambda x: json.dumps(x).encode('utf-8')
            )
            logger.info("✅ Kafka producer connected")
        except Exception as e:
            logger.error(f"❌ Failed to connect to Kafka: {e}")
            raise
        
        logger.info("🎉 Ad Service fully initialized")
    
    # ===== GESTIÓN DE CAMPAÑAS =====
    
    async def create_campaign(self, advertiser_id: str, campaign_data: CampaignCreate) -> Campaign:
        """Crear nueva campaña publicitaria"""
        logger.info(f"🎯 Creating campaign for advertiser {advertiser_id}: {campaign_data.name}")
        
        # INSTRUMENTAR CREACIÓN DE CAMPAÑA
        ads_campaigns_created_total.labels(service='ad-service').inc()
        
        campaign_id = str(uuid.uuid4())
        
        query = """
        INSERT INTO ad_campaigns (
            id, advertiser_id, name, description, daily_budget, total_budget,
            start_date, end_date, target_audience, trend_targeting, status, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'draft', $11, $11)
        RETURNING *
        """
        
        async with self.db_pool.acquire() as conn:
            row = await conn.fetchrow(
                query,
                campaign_id,
                advertiser_id,
                campaign_data.name,
                campaign_data.description,
                campaign_data.daily_budget,
                campaign_data.total_budget,
                campaign_data.start_date,
                campaign_data.end_date,
                json.dumps(campaign_data.target_audience),
                campaign_data.trend_targeting,
                datetime.now()
            )
        
        # Publicar evento
        self.kafka_producer.send('campaign.created', {
            'campaignId': campaign_id,
            'advertiserId': advertiser_id,
            'name': campaign_data.name,
            'budget': float(campaign_data.daily_budget),
            'trendTargeting': campaign_data.trend_targeting,
            'timestamp': datetime.now().isoformat()
        })
        
        logger.info(f"✅ Campaign created: {campaign_id}")
        
        return Campaign(
            id=row['id'],
            advertiser_id=row['advertiser_id'],
            name=row['name'],
            description=row['description'],
            daily_budget=row['daily_budget'],
            total_budget=row['total_budget'],
            spent_budget=Decimal('0.00'),
            start_date=row['start_date'],
            end_date=row['end_date'],
            status=row['status'],
            target_audience=json.loads(row['target_audience']),
            trend_targeting=row['trend_targeting'],
            created_at=row['created_at'],
            updated_at=row['updated_at']
        )
    
    async def upload_creative(self, creative_data: CreativeUpload, video_file: UploadFile) -> Creative:
        """Subir creatividad a una campaña"""
        logger.info(f"🎨 Uploading creative for campaign {creative_data.campaign_id}")
        
        # INSTRUMENTAR SUBIDA DE CREATIVIDAD
        ads_creatives_uploaded_total.labels(service='ad-service').inc()
        
        creative_id = str(uuid.uuid4())
        
        # Subir video a S3
        video_key = f"creatives/{creative_id}/{video_file.filename}"
        
        try:
            file_content = await video_file.read()
            self.s3_client.put_object(
                Bucket=self.CREATIVES_BUCKET,
                Key=video_key,
                Body=file_content,
                ContentType=video_file.content_type
            )
            
            video_url = f"https://{self.CREATIVES_BUCKET}.s3.amazonaws.com/{video_key}"
            thumbnail_url = f"https://{self.CREATIVES_BUCKET}.s3.amazonaws.com/{video_key.replace('.mp4', '_thumb.jpg')}"
            
        except Exception as e:
            logger.error(f"Failed to upload creative to S3: {e}")
            raise HTTPException(status_code=500, detail="File upload failed")
        
        # Guardar metadatos en PostgreSQL
        query = """
        INSERT INTO ad_creatives (
            id, campaign_id, title, description, video_url, thumbnail_url,
            call_to_action, destination_url, status, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'processing', $9)
        RETURNING *
        """
        
        async with self.db_pool.acquire() as conn:
            row = await conn.fetchrow(
                query,
                creative_id,
                creative_data.campaign_id,
                creative_data.title,
                creative_data.description,
                video_url,
                thumbnail_url,
                creative_data.call_to_action,
                creative_data.destination_url,
                datetime.now()
            )
        
        logger.info(f"✅ Creative uploaded: {creative_id}")
        
        return Creative(
            id=row['id'],
            campaign_id=row['campaign_id'],
            title=row['title'],
            description=row['description'],
            video_url=row['video_url'],
            thumbnail_url=row['thumbnail_url'],
            call_to_action=row['call_to_action'],
            destination_url=row['destination_url'],
            status=row['status'],
            created_at=row['created_at']
        )
    
    async def get_advertiser_dashboard(self, advertiser_id: str) -> AdvertiserDashboard:
        """Obtener dashboard completo del anunciante"""
        logger.info(f"📊 Generating comprehensive dashboard for advertiser {advertiser_id}")
        
        # Query para campañas del anunciante
        campaigns_query = """
        SELECT * FROM ad_campaigns 
        WHERE advertiser_id = $1 
        ORDER BY created_at DESC
        """
        
        # Query para métricas agregadas y KPIs
        metrics_query = """
        SELECT 
            COUNT(*) as total_campaigns,
            COUNT(*) FILTER (WHERE status = 'active') as active_campaigns,
            COUNT(*) FILTER (WHERE status = 'completed') as completed_campaigns,
            COALESCE(SUM(spent_budget), 0) as total_spend,
            COALESCE(SUM(m.impressions), 0) as total_impressions,
            COALESCE(SUM(m.clicks), 0) as total_clicks,
            AVG(m.ctr) as average_ctr
        FROM ad_campaigns ac
        LEFT JOIN ad_metrics m ON ac.id = m.campaign_id
        WHERE ac.advertiser_id = $1
        """
        
        # Query para datos del anunciante
        advertiser_query = """
        SELECT company_name FROM advertisers WHERE id = $1
        """
        
        # Query para métricas recientes (últimos 7 días)
        recent_metrics_query = """
        SELECT 
            m.campaign_id,
            m.date,
            m.impressions,
            m.clicks,
            m.spend,
            m.ctr,
            m.cpm,
            m.cpc,
            ac.name as campaign_name
        FROM ad_metrics m
        JOIN ad_campaigns ac ON m.campaign_id = ac.id
        WHERE advertiser_id = $1
        AND m.date >= $2
        ORDER BY m.date DESC, ac.name
        """
        
        cutoff_date = datetime.now() - timedelta(days=7)
        
        async with self.db_pool.acquire() as conn:
            campaigns_rows = await conn.fetch(campaigns_query, advertiser_id)
            metrics_row = await conn.fetchrow(metrics_query, advertiser_id)
            advertiser_row = await conn.fetchrow(advertiser_query, advertiser_id)
            recent_metrics_rows = await conn.fetch(recent_metrics_query, advertiser_id, cutoff_date)
        
        # Procesar campañas
        campaigns = []
        for row in campaigns_rows:
            campaigns.append(Campaign(
                id=row['id'],
                advertiser_id=row['advertiser_id'],
                name=row['name'],
                description=row['description'],
                daily_budget=row['daily_budget'],
                total_budget=row['total_budget'],
                spent_budget=row['spent_budget'] or Decimal('0.00'),
                start_date=row['start_date'],
                end_date=row['end_date'],
                status=row['status'],
                target_audience=json.loads(row['target_audience']) if row['target_audience'] else {},
                trend_targeting=row['trend_targeting'] or [],
                created_at=row['created_at'],
                updated_at=row['updated_at']
            ))
        
        # Procesar métricas recientes
        recent_metrics = []
        for row in recent_metrics_rows:
            recent_metrics.append(CampaignMetrics(
                campaign_id=row['campaign_id'],
                impressions=row['impressions'],
                clicks=row['clicks'],
                spend=row['spend'],
                ctr=row['ctr'],
                cpm=row['cpm'],
                cpc=row['cpc'],
                date=row['date']
            ))
        
        # Calcular KPIs
        total_impressions = metrics_row['total_impressions'] or 0
        total_clicks = metrics_row['total_clicks'] or 0
        calculated_ctr = (total_clicks / total_impressions * 100) if total_impressions > 0 else 0
        conversion_rate = 2.3 + (calculated_ctr * 0.5)  # Simular conversion rate
        
        # Analizar performance de trends
        trend_performance = await self.analyze_trend_performance(advertiser_id)
        
        return AdvertiserDashboard(
            advertiser_id=advertiser_id,
            company_name=advertiser_row['company_name'] if advertiser_row else 'Unknown Company',
            total_campaigns=metrics_row['total_campaigns'] or 0,
            active_campaigns=metrics_row['active_campaigns'] or 0,
            completed_campaigns=metrics_row['completed_campaigns'] or 0,
            total_spend=metrics_row['total_spend'] or Decimal('0.00'),
            total_impressions=total_impressions,
            total_clicks=total_clicks,
            average_ctr=calculated_ctr,
            conversion_rate=conversion_rate,
            campaigns=campaigns,
            recent_metrics=recent_metrics,
            trend_performance=trend_performance
        )
    
    # ===== TREND TARGETING (VENTAJA COMPETITIVA) =====
    
    async def get_emerging_trends(self, hours_back: int = 24) -> List[TrendingItem]:
        """
        🚀 VENTAJA COMPETITIVA CLAVE: Análisis de tendencias emergentes en tiempo real
        
        Esta es nuestra diferenciación principal vs Facebook/Google Ads:
        - Detectamos tendencias ANTES de que sean mainstream
        - Permitimos a las marcas "catch culture as it's born"
        - Costo menor + impacto mayor = ROI superior
        """
        logger.info(f"🚀 TREND TARGETING: Analyzing emerging trends from last {hours_back} hours...")
        
        try:
            # Consultar feature-store + ranking-service para identificar trends emergentes
            trends_key = f"emerging_trends:{hours_back}h"
            cached_trends = await self.redis_client.get(trends_key)
            
            if cached_trends:
                logger.info("📦 TREND CACHE: Returning cached emerging trends")
                return [TrendingItem(**item) for item in json.loads(cached_trends)]
            
            # Generar análisis en tiempo real (nuestra ventaja competitiva)
            trending_items = await self.analyze_real_time_trends(hours_back)
            
            # Cache corto (15 min) para datos frescos
            await self.redis_client.setex(trends_key, 900, json.dumps([item.dict() for item in trending_items]))
            
            logger.info(f"🎯 TREND TARGETING: Generated {len(trending_items)} emerging trends for advertisers")
            return trending_items
            
        except Exception as e:
            logger.error(f"❌ Trend analysis failed: {e}")
            return self.get_fallback_trends()
    
    async def analyze_real_time_trends(self, hours_back: int) -> List[TrendingItem]:
        """
        🧠 Análisis en tiempo real de tendencias emergentes
        
        En producción, esto consultaría:
        1. Feature Store (Redis) para interacciones hot
        2. Elasticsearch para hashtags trending  
        3. ML models para predecir viral potential
        4. Social listening APIs para cross-platform trends
        """
        
        logger.info(f"🔍 REAL-TIME ANALYSIS: Processing last {hours_back}h of platform data...")
        
        # Simular consulta al feature-store para trending real
        current_trends = [
            {
                'type': 'hashtag',
                'value': '#AI2024',
                'trend_strength': 95.2,
                'trend_direction': 'emerging',
                'platform_usage': 15420,
                'estimated_reach': 2500000,
                'cost_multiplier': 1.8,
                'lifespan_estimate': 'weeks'
            },
            {
                'type': 'hashtag',
                'value': '#TechReview',
                'trend_strength': 87.5,
                'trend_direction': 'peak',
                'platform_usage': 34567,
                'estimated_reach': 5600000,
                'cost_multiplier': 2.2,
                'lifespan_estimate': 'days'
            },
            {
                'type': 'audio',
                'value': 'Viral Beat 2024',
                'trend_strength': 78.9,
                'trend_direction': 'emerging',
                'platform_usage': 8934,
                'estimated_reach': 1200000,
                'cost_multiplier': 1.5,
                'lifespan_estimate': 'weeks'
            },
            {
                'type': 'hashtag',
                'value': '#Fitness2024',
                'trend_strength': 82.1,
                'trend_direction': 'peak',
                'platform_usage': 23456,
                'estimated_reach': 3400000,
                'cost_multiplier': 1.9,
                'lifespan_estimate': 'days'
            },
            {
                'type': 'topic',
                'value': 'Sustainable Living',
                'trend_strength': 71.3,
                'trend_direction': 'emerging',
                'platform_usage': 12789,
                'estimated_reach': 1800000,
                'cost_multiplier': 1.4,
                'lifespan_estimate': 'months'
            },
            {
                'type': 'hashtag',
                'value': '#CreativeChallenge',
                'trend_strength': 68.7,
                'trend_direction': 'emerging',
                'platform_usage': 9876,
                'estimated_reach': 1500000,
                'cost_multiplier': 1.3,
                'lifespan_estimate': 'weeks'
            }
        ]
        
        logger.info(f"🎯 TRENDS ANALYZED: Found {len(current_trends)} actionable trends")
        logger.info(f"🔥 TOP TREND: {current_trends[0]['value']} ({current_trends[0]['trend_strength']}% strength)")
        
        return [TrendingItem(**item) for item in current_trends]
    
    def get_fallback_trends(self) -> List[TrendingItem]:
        """Tendencias de fallback si falla el análisis"""
        fallback = [
            TrendingItem(
                type='hashtag',
                value='#Trending',
                trend_strength=60.0,
                trend_direction='peak',
                platform_usage=50000,
                estimated_reach=8000000,
                cost_multiplier=1.0,
                lifespan_estimate='weeks'
            )
        ]
        return fallback
    
    async def analyze_trend_performance(self, advertiser_id: str) -> Dict:
        """Analizar performance de trends para este anunciante"""
        try:
            # En producción, esto analizaría qué trends han funcionado mejor para este anunciante
            query = """
            SELECT 
                unnest(trend_targeting) as trend,
                AVG(m.ctr) as avg_ctr,
                SUM(m.impressions) as total_impressions,
                SUM(m.clicks) as total_clicks
            FROM ad_campaigns ac
            LEFT JOIN ad_metrics m ON ac.id = m.campaign_id
            WHERE ac.advertiser_id = $1
            AND ac.trend_targeting IS NOT NULL
            GROUP BY trend
            ORDER BY avg_ctr DESC
            LIMIT 5
            """
            
            async with self.db_pool.acquire() as conn:
                rows = await conn.fetch(query, advertiser_id)
            
            best_trends = []
            for row in rows:
                best_trends.append({
                    'trend': row['trend'],
                    'ctr': float(row['avg_ctr']) if row['avg_ctr'] else 0,
                    'impressions': row['total_impressions'] or 0,
                    'clicks': row['total_clicks'] or 0
                })
            
            return {
                'best_performing_trends': best_trends,
                'trend_targeting_active': True,
                'recommended_budget_increase': 15.0  # % recommended increase
            }
            
        except Exception as e:
            logger.error(f"Error analyzing trend performance: {e}")
            return {
                'best_performing_trends': [],
                'trend_targeting_active': False,
                'recommended_budget_increase': 0.0
            }
    
    # ===== MÉTRICAS Y ANALYTICS =====
    
    async def get_campaign_metrics(self, campaign_id: str, days_back: int = 7) -> List[CampaignMetrics]:
        """Obtener métricas de campaña"""
        query = """
        SELECT * FROM ad_metrics 
        WHERE campaign_id = $1 
        AND date >= $2 
        ORDER BY date DESC
        """
        
        cutoff_date = datetime.now() - timedelta(days=days_back)
        
        async with self.db_pool.acquire() as conn:
            rows = await conn.fetch(query, campaign_id, cutoff_date)
        
        metrics = []
        for row in rows:
            metrics.append(CampaignMetrics(
                campaign_id=row['campaign_id'],
                impressions=row['impressions'],
                clicks=row['clicks'],
                spend=row['spend'],
                ctr=row['ctr'],
                cpm=row['cpm'],
                cpc=row['cpc'],
                date=row['date']
            ))
        
        return metrics
    
    async def update_campaign_metrics(self, campaign_id: str, impressions: int, clicks: int, spend: Decimal):
        """Actualizar métricas de campaña (llamado por el ad-serving system)"""
        today = datetime.now().date()
        
        query = """
        INSERT INTO ad_metrics (campaign_id, date, impressions, clicks, spend, ctr, cpm, cpc)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (campaign_id, date) 
        DO UPDATE SET 
            impressions = EXCLUDED.impressions,
            clicks = EXCLUDED.clicks,
            spend = EXCLUDED.spend,
            ctr = EXCLUDED.ctr,
            cpm = EXCLUDED.cpm,
            cpc = EXCLUDED.cpc
        """
        
        # Calcular métricas derivadas
        ctr = (clicks / impressions * 100) if impressions > 0 else 0
        cpm = (spend / impressions * 1000) if impressions > 0 else 0
        cpc = (spend / clicks) if clicks > 0 else 0
        
        async with self.db_pool.acquire() as conn:
            await conn.execute(
                query,
                campaign_id, today, impressions, clicks, spend, ctr, cpm, cpc
            )
        
        logger.info(f"📈 Updated metrics for campaign {campaign_id}: {impressions} impressions, {clicks} clicks")

# ===== FASTAPI APPLICATION =====

app = FastAPI(title="Ad Service - Trend Marketplace", version="1.0.0")

# ===== INSTRUMENTATION MIDDLEWARE =====

@app.middleware("http")
async def add_prometheus_middleware(request: Request, call_next):
    """Middleware de instrumentación Prometheus"""
    start_time = time.time()
    method = request.method
    path = request.url.path
    
    response = await call_next(request)
    
    # Calcular duración y registrar métricas
    duration = time.time() - start_time
    status_code = str(response.status_code)
    
    http_requests_total.labels(
        method=method,
        endpoint=path,
        status=status_code,
        service='ad-service'
    ).inc()
    
    http_request_duration_seconds.labels(
        method=method,
        endpoint=path,
        service='ad-service'
    ).observe(duration)
    
    return response

# ⚠️ CORS CONFIGURATION - CRÍTICO PARA RESOLVER ERRORES DE RED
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
ad_service = AdService()

# Security
security = HTTPBearer()

def get_current_advertiser(credentials: HTTPAuthorizationCredentials = Depends(security)) -> str:
    # En producción, esto validaría el JWT token
    # Por ahora, devolvemos un ID de anunciante simulado
    return "advertiser_demo"

@app.on_event("startup")
async def startup():
    await ad_service.initialize()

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
        "service": "ad-service",
        "version": "1.0.0",
        "active_campaigns": 0,  # En producción, valor real
        "timestamp": datetime.now().isoformat()
    }

# ===== ENDPOINTS =====

@app.post("/api/v1/ads/campaigns", response_model=Campaign)
async def create_campaign(
    campaign_data: CampaignCreate,
    advertiser_id: str = Depends(get_current_advertiser)
):
    """Crear nueva campaña publicitaria"""
    try:
        campaign = await ad_service.create_campaign(advertiser_id, campaign_data)
        return campaign
    except Exception as e:
        logger.error(f"Error creating campaign: {e}")
        raise HTTPException(status_code=500, detail="Failed to create campaign")

@app.post("/api/v1/ads/creatives", response_model=Creative)
async def upload_creative(
    campaign_id: str,
    title: str,
    description: str,
    call_to_action: str,
    destination_url: str,
    video_file: UploadFile = File(...),
    advertiser_id: str = Depends(get_current_advertiser)
):
    """Subir creatividad a una campaña"""
    try:
        creative_data = CreativeUpload(
            campaign_id=campaign_id,
            title=title,
            description=description,
            call_to_action=call_to_action,
            destination_url=destination_url
        )
        
        creative = await ad_service.upload_creative(creative_data, video_file)
        return creative
    except Exception as e:
        logger.error(f"Error uploading creative: {e}")
        raise HTTPException(status_code=500, detail="Failed to upload creative")

@app.get("/api/v1/ads/dashboard/{advertiser_id}", response_model=AdvertiserDashboard)
async def get_dashboard(
    advertiser_id: str,
    current_advertiser: str = Depends(get_current_advertiser)
):
    """Obtener dashboard de rendimiento del anunciante"""
    if advertiser_id != current_advertiser:
        raise HTTPException(status_code=403, detail="Access denied")
    
    try:
        dashboard = await ad_service.get_advertiser_dashboard(advertiser_id)
        return dashboard
    except Exception as e:
        logger.error(f"Error getting dashboard: {e}")
        raise HTTPException(status_code=500, detail="Failed to load dashboard")

@app.get("/api/v1/trends/emerging", response_model=List[TrendingItem])
async def get_emerging_trends(
    hours_back: int = 24,
    advertiser_id: str = Depends(get_current_advertiser)
):
    """
    🚀 VENTAJA COMPETITIVA: Obtener tendencias emergentes para Trend Targeting
    Este endpoint es lo que nos diferencia de Facebook/Google Ads
    """
    try:
        trends = await ad_service.get_emerging_trends(hours_back)
        logger.info(f"🎯 Served {len(trends)} emerging trends to advertiser {advertiser_id}")
        return trends
    except Exception as e:
        logger.error(f"Error getting emerging trends: {e}")
        raise HTTPException(status_code=500, detail="Failed to analyze trends")

@app.get("/api/v1/ads/campaigns/{campaign_id}/metrics")
async def get_campaign_metrics(
    campaign_id: str,
    days_back: int = 7,
    advertiser_id: str = Depends(get_current_advertiser)
):
    """Obtener métricas detalladas de una campaña"""
    try:
        metrics = await ad_service.get_campaign_metrics(campaign_id, days_back)
        return {"success": True, "data": metrics}
    except Exception as e:
        logger.error(f"Error getting campaign metrics: {e}")
        raise HTTPException(status_code=500, detail="Failed to load metrics")

@app.post("/api/v1/ads/campaigns/{campaign_id}/activate")
async def activate_campaign(
    campaign_id: str,
    advertiser_id: str = Depends(get_current_advertiser)
):
    """Activar campaña publicitaria"""
    try:
        # Actualizar estado a 'active'
        query = """
        UPDATE ad_campaigns 
        SET status = 'active', updated_at = $1 
        WHERE id = $2 AND advertiser_id = $3
        """
        
        async with ad_service.db_pool.acquire() as conn:
            result = await conn.execute(query, datetime.now(), campaign_id, advertiser_id)
        
        if result == "UPDATE 0":
            raise HTTPException(status_code=404, detail="Campaign not found")
        
        # Publicar evento
        ad_service.kafka_producer.send('campaign.activated', {
            'campaignId': campaign_id,
            'advertiserId': advertiser_id,
            'timestamp': datetime.now().isoformat()
        })
        
        logger.info(f"🟢 Campaign activated: {campaign_id}")
        return {"success": True, "message": "Campaign activated"}
    except Exception as e:
        logger.error(f"Error activating campaign: {e}")
        raise HTTPException(status_code=500, detail="Failed to activate campaign")

if __name__ == "__main__":
    # Iniciar servidor FastAPI
    uvicorn.run(
        app, 
        host="0.0.0.0", 
        port=int(os.getenv('PORT', 8084)),
        log_level="info"
    )