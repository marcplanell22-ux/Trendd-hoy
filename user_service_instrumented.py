#!/usr/bin/env python3
"""
User Service with Prometheus Instrumentation
Microservicio instrumentado con métricas completas de monitoreo
"""

import os
import time
import logging
from datetime import datetime
from typing import Dict, List, Optional
import asyncio
import asyncpg
import redis.asyncio as redis
from fastapi import FastAPI, HTTPException, Request, Response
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
logger = logging.getLogger('user-service')

# ===== PROMETHEUS METRICS =====

# RED Metrics (Rate, Errors, Duration)
http_requests_total = Counter(
    'http_requests_total',
    'Total HTTP requests',
    ['method', 'endpoint', 'status']
)

http_request_duration_seconds = Histogram(
    'http_request_duration_seconds',
    'HTTP request latency',
    ['method', 'endpoint']
)

http_errors_total = Counter(
    'http_errors_total',
    'Total HTTP errors',
    ['method', 'endpoint', 'error_type']
)

# Business Metrics
users_registered_total = Counter(
    'users_registered_total',
    'Total users registered'
)

user_logins_total = Counter(
    'user_logins_total',
    'Total user login attempts',
    ['status']  # 'success' or 'failed'
)

user_follows_total = Counter(
    'user_follows_total',
    'Total follow actions'
)

active_users_gauge = Gauge(
    'active_users_current',
    'Currently active users'
)

database_connections_current = Gauge(
    'database_connections_current',
    'Current database connections'
)

redis_cache_hits_total = Counter(
    'redis_cache_hits_total',
    'Total Redis cache hits'
)

redis_cache_misses_total = Counter(
    'redis_cache_misses_total',
    'Total Redis cache misses'
)

# ===== MODELS =====

class UserCreate(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class User(BaseModel):
    id: str
    username: str
    email: str
    verified: bool
    followers: int
    following: int
    created_at: datetime

# ===== INSTRUMENTATION MIDDLEWARE =====

def prometheus_middleware(request: Request, call_next):
    """Middleware para instrumentar requests con Prometheus"""
    start_time = time.time()
    
    async def middleware(request: Request):
        method = request.method
        path = request.url.path
        
        # Normalizar path para métricas (evitar alta cardinalidad)
        normalized_path = normalize_path(path)
        
        response = await call_next(request)
        
        # Calcular duración
        duration = time.time() - start_time
        
        # Registrar métricas
        status_code = str(response.status_code)
        
        http_requests_total.labels(
            method=method,
            endpoint=normalized_path,
            status=status_code
        ).inc()
        
        http_request_duration_seconds.labels(
            method=method,
            endpoint=normalized_path
        ).observe(duration)
        
        # Contar errores
        if response.status_code >= 400:
            error_type = 'client_error' if response.status_code < 500 else 'server_error'
            http_errors_total.labels(
                method=method,
                endpoint=normalized_path,
                error_type=error_type
            ).inc()
        
        return response
    
    return middleware(request)

def normalize_path(path: str) -> str:
    """Normalizar path para evitar alta cardinalidad en métricas"""
    # Reemplazar IDs con placeholder
    import re
    
    # UUIDs
    path = re.sub(r'/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', '/{id}', path)
    
    # Usernames
    if '/profile/' in path:
        path = re.sub(r'/profile/[^/]+', '/profile/{username}', path)
    
    return path

# ===== USER SERVICE =====

class UserService:
    def __init__(self):
        self.db_pool = None
        self.redis_client = None
        
        logger.info("User Service with Prometheus instrumentation initialized")
    
    async def initialize(self):
        """Inicializar conexiones con instrumentación"""
        logger.info("🚀 Starting instrumented User Service...")
        
        # PostgreSQL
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
            
            # Instrumentar conexiones de DB
            database_connections_current.set(10)  # En producción, obtener valor real
            
            logger.info("✅ PostgreSQL connection established and instrumented")
        except Exception as e:
            logger.error(f"❌ Failed to connect to PostgreSQL: {e}")
            raise
        
        # Redis
        try:
            self.redis_client = redis.Redis(
                host=os.getenv('REDIS_HOST', 'localhost'),
                port=int(os.getenv('REDIS_PORT', 6379)),
                db=int(os.getenv('REDIS_DB', 0)),
                encoding='utf-8',
                decode_responses=True
            )
            await self.redis_client.ping()
            logger.info("✅ Redis connection established")
        except Exception as e:
            logger.error(f"❌ Failed to connect to Redis: {e}")
            raise
        
        logger.info("🎉 Instrumented User Service ready")
    
    async def register_user(self, user_data: UserCreate) -> User:
        """Registrar usuario con instrumentación"""
        logger.info(f"🔐 Registering user: {user_data.username}")
        
        try:
            # Simular lógica de registro
            user = User(
                id=f"user_{user_data.username}",
                username=user_data.username,
                email=user_data.email,
                verified=False,
                followers=0,
                following=0,
                created_at=datetime.now()
            )
            
            # INCREMENTAR MÉTRICA DE NEGOCIO
            users_registered_total.inc()
            
            logger.info(f"✅ User registered: {user.username}")
            return user
            
        except Exception as e:
            logger.error(f"❌ Registration failed for {user_data.username}: {e}")
            raise HTTPException(status_code=500, detail="Registration failed")
    
    async def login_user(self, login_data: UserLogin) -> Dict:
        """Login usuario con instrumentación"""
        logger.info(f"🔑 Login attempt: {login_data.username}")
        
        try:
            # Simular autenticación
            if login_data.username == "demo_user" and login_data.password == "password123":
                user = User(
                    id="user_demo_user",
                    username="demo_user",
                    email="demo@trend.com",
                    verified=True,
                    followers=12543,
                    following=234,
                    created_at=datetime.now()
                )
                
                # INCREMENTAR MÉTRICA DE LOGIN EXITOSO
                user_logins_total.labels(status='success').inc()
                
                return {"user": user, "token": f"jwt_token_{int(time.time())}"}
            else:
                # INCREMENTAR MÉTRICA DE LOGIN FALLIDO
                user_logins_total.labels(status='failed').inc()
                raise HTTPException(status_code=401, detail="Invalid credentials")
                
        except HTTPException:
            raise
        except Exception as e:
            user_logins_total.labels(status='failed').inc()
            logger.error(f"❌ Login error for {login_data.username}: {e}")
            raise HTTPException(status_code=500, detail="Login failed")
    
    async def follow_user(self, follower_id: str, following_id: str):
        """Seguir usuario con instrumentación"""
        logger.info(f"👥 User {follower_id} following {following_id}")
        
        try:
            # Simular lógica de follow
            # En producción: INSERT INTO user_follows...
            
            # INCREMENTAR MÉTRICA DE FOLLOWS
            user_follows_total.inc()
            
            logger.info(f"✅ Follow relationship created")
            
        except Exception as e:
            logger.error(f"❌ Follow failed: {e}")
            raise HTTPException(status_code=500, detail="Follow failed")

# ===== FASTAPI APPLICATION =====

app = FastAPI(title="User Service - Instrumented", version="2.0.0")

# CORS Configuration
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "https://localhost:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Añadir middleware de instrumentación
@app.middleware("http")
async def add_prometheus_middleware(request: Request, call_next):
    return await prometheus_middleware(request, call_next)

user_service = UserService()

@app.on_event("startup")
async def startup():
    await user_service.initialize()

# ===== ENDPOINTS =====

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
        "service": "user-service",
        "version": "2.0.0",
        "timestamp": datetime.now().isoformat()
    }

@app.post("/api/v1/auth/register")
async def register(user_data: UserCreate):
    """Registrar nuevo usuario"""
    user = await user_service.register_user(user_data)
    return {"success": True, "data": user}

@app.post("/api/v1/auth/login")
async def login(login_data: UserLogin):
    """Autenticar usuario"""
    result = await user_service.login_user(login_data)
    return {"success": True, "data": result}

@app.post("/api/v1/users/{user_id}/follow")
async def follow_user(user_id: str, follower_id: str):
    """Seguir usuario"""
    await user_service.follow_user(follower_id, user_id)
    return {"success": True}

if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=int(os.getenv('PORT', 8081)),
        log_level="info"
    )