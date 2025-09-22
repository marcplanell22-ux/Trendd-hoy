#!/usr/bin/env python3
"""
ML Training Service - Collaborative Filtering with Matrix Factorization
Entrena modelos de filtrado colaborativo y genera embeddings de usuarios/contenido.
"""

import os
import json
import pickle
import logging
import numpy as np
import pandas as pd
import redis
import boto3
from datetime import datetime, timedelta
from sklearn.decomposition import TruncatedSVD
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import precision_score, recall_score, f1_score
from scipy.sparse import csr_matrix
import schedule
import time

# Configurar logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger('ml-training-service')

class MLTrainingService:
    def __init__(self):
        # Configuración de servicios externos
        self.s3_client = boto3.client('s3')
        self.redis_client = redis.Redis(host='localhost', port=6379, db=0)
        
        # Configuración del modelo
        self.embedding_dim = int(os.getenv('EMBEDDING_DIM', 64))
        self.min_interactions = int(os.getenv('MIN_INTERACTIONS', 5))
        
        # Buckets de almacenamiento
        self.datasets_bucket = os.getenv('DATASETS_BUCKET', 'trend-ml-datasets')
        self.models_bucket = os.getenv('MODELS_BUCKET', 'trend-ml-models')
        
        logger.info("ML Training Service initialized")
        logger.info(f"Embedding dimensions: {self.embedding_dim}")
        logger.info(f"Redis connected: {self.redis_client.ping()}")
    
    def download_latest_datasets(self, hours_back: int = 24):
        """Descarga los datasets más recientes desde S3"""
        logger.info(f"Downloading datasets from last {hours_back} hours...")
        
        # Listar archivos de datasets
        response = self.s3_client.list_objects_v2(
            Bucket=self.datasets_bucket,
            Prefix='datasets/training/'
        )
        
        if 'Contents' not in response:
            logger.warning("No datasets found in S3")
            return []
        
        # Filtrar datasets recientes
        cutoff_time = datetime.now() - timedelta(hours=hours_back)
        recent_files = [
            obj for obj in response['Contents']
            if obj['LastModified'] >= cutoff_time
        ]
        
        if not recent_files:
            logger.warning(f"No recent datasets found (last {hours_back}h)")
            return []
        
        # Descargar y combinar datasets
        all_interactions = []
        for file_obj in recent_files:
            key = file_obj['Key']
            logger.info(f"Downloading {key}...")
            
            # Descargar archivo
            local_path = f"/tmp/{os.path.basename(key)}"
            self.s3_client.download_file(self.datasets_bucket, key, local_path)
            
            # Leer datos
            if key.endswith('.parquet'):
                df = pd.read_parquet(local_path)
            else:
                df = pd.read_csv(local_path)
            
            all_interactions.append(df)
            
            # Limpiar archivo temporal
            os.remove(local_path)
        
        # Combinar todos los datasets
        combined_df = pd.concat(all_interactions, ignore_index=True)
        logger.info(f"Combined dataset: {len(combined_df)} interactions")
        
        return combined_df
    
    def prepare_interaction_matrix(self, df):
        """Prepara la matriz de interacciones sparse para Matrix Factorization"""
        logger.info("Preparing interaction matrix for training...")
        
        # Filtrar usuarios y contenido con pocas interacciones
        user_counts = df['user_id'].value_counts()
        content_counts = df['content_id'].value_counts()
        
        active_users = user_counts[user_counts >= self.min_interactions].index
        popular_content = content_counts[content_counts >= self.min_interactions].index
        
        df_filtered = df[
            (df['user_id'].isin(active_users)) & 
            (df['content_id'].isin(popular_content))
        ].copy()
        
        logger.info(f"Filtered to {len(active_users)} active users and {len(popular_content)} popular content")
        logger.info(f"Training data: {len(df_filtered)} interactions")
        
        # Codificar usuarios y contenido a indices numéricos
        user_encoder = LabelEncoder()
        content_encoder = LabelEncoder()
        
        df_filtered['user_idx'] = user_encoder.fit_transform(df_filtered['user_id'])
        df_filtered['content_idx'] = content_encoder.fit_transform(df_filtered['content_id'])
        
        # Mapear tipos de interacción a ratings
        interaction_weights = {
            'view': 1.0,
            'like': 3.0,
            'comment': 4.0,
            'share': 5.0,
            'follow': 2.0
        }
        
        df_filtered['rating'] = df_filtered['interaction_type'].map(interaction_weights).fillna(1.0)
        
        # Crear matriz sparse
        n_users = len(user_encoder.classes_)
        n_items = len(content_encoder.classes_)
        
        interaction_matrix = csr_matrix(
            (df_filtered['rating'], (df_filtered['user_idx'], df_filtered['content_idx'])),
            shape=(n_users, n_items)
        )
        
        logger.info(f"Created sparse matrix: {n_users}x{n_items} ({interaction_matrix.nnz} non-zero entries)")
        
        return interaction_matrix, user_encoder, content_encoder, df_filtered
    
    def train_collaborative_filtering_model(self, interaction_matrix):
        """Entrena el modelo de Matrix Factorization usando TruncatedSVD"""
        logger.info(f"Training Collaborative Filtering model...")
        logger.info(f"Model: TruncatedSVD with {self.embedding_dim} components")
        
        # Crear y entrenar modelo
        model = TruncatedSVD(
            n_components=self.embedding_dim,
            random_state=42,
            n_iter=100
        )
        
        # Entrenar modelo
        start_time = time.time()
        user_embeddings = model.fit_transform(interaction_matrix)
        content_embeddings = model.components_.T
        
        training_time = time.time() - start_time
        logger.info(f"Training completed in {training_time:.2f}s")
        
        # Calcular métricas de entrenamiento
        explained_variance = model.explained_variance_ratio_.sum()
        logger.info(f"Explained variance: {explained_variance:.3f}")
        
        return model, user_embeddings, content_embeddings
    
    def evaluate_model(self, model, interaction_matrix, test_size=0.2):
        """Evalúa el rendimiento del modelo"""
        logger.info("Evaluating model performance...")
        
        # Crear datos de prueba
        rows, cols = interaction_matrix.nonzero()
        ratings = interaction_matrix.data
        
        # Split train/test
        train_idx, test_idx = train_test_split(
            range(len(ratings)), 
            test_size=test_size, 
            random_state=42
        )
        
        # Matriz de entrenamiento (sin datos de test)
        train_matrix = interaction_matrix.copy()
        test_pairs = [(rows[i], cols[i]) for i in test_idx]
        test_ratings = [ratings[i] for i in test_idx]
        
        # Predecir ratings de test
        user_embeddings = model.transform(train_matrix)
        content_embeddings = model.components_.T
        
        predictions = []
        for user_idx, item_idx in test_pairs:
            predicted_rating = np.dot(user_embeddings[user_idx], content_embeddings[item_idx])
            predictions.append(predicted_rating)
        
        # Convertir a clasificación binaria (rating > umbral)
        threshold = np.mean(test_ratings)
        y_true = np.array(test_ratings) > threshold
        y_pred = np.array(predictions) > threshold
        
        # Calcular métricas
        precision = precision_score(y_true, y_pred, zero_division=0)
        recall = recall_score(y_true, y_pred, zero_division=0)
        f1 = f1_score(y_true, y_pred, zero_division=0)
        
        metrics = {
            'precision': precision,
            'recall': recall,
            'f1_score': f1,
            'explained_variance': model.explained_variance_ratio_.sum()
        }
        
        logger.info(f"Model metrics: Precision={precision:.3f}, Recall={recall:.3f}, F1={f1:.3f}")
        
        return metrics
    
    def save_embeddings_to_redis(self, user_embeddings, content_embeddings, user_encoder, content_encoder):
        """Guarda los embeddings en Redis para acceso rápido"""
        logger.info("Saving embeddings to Redis...")
        
        # Usar pipeline para operaciones en masa
        pipe = self.redis_client.pipeline()
        
        # Guardar embeddings de usuarios
        for idx, user_id in enumerate(user_encoder.classes_):
            embedding = user_embeddings[idx].astype(np.float32)
            key = f"user_embedding:{user_id}"
            pipe.set(key, embedding.tobytes())
        
        # Guardar embeddings de contenido
        for idx, content_id in enumerate(content_encoder.classes_):
            embedding = content_embeddings[idx].astype(np.float32)
            key = f"content_embedding:{content_id}"
            pipe.set(key, embedding.tobytes())
        
        # Ejecutar pipeline
        pipe.execute()
        
        logger.info(f"Saved {len(user_encoder.classes_)} user embeddings to Redis")
        logger.info(f"Saved {len(content_encoder.classes_)} content embeddings to Redis")
    
    def save_model_to_s3(self, model, metrics, user_encoder, content_encoder):
        """Guarda el modelo completo en S3 para versionado"""
        logger.info("Saving complete model to S3...")
        
        # Preparar metadatos del modelo
        model_data = {
            'model': model,
            'user_encoder': user_encoder,
            'content_encoder': content_encoder,
            'metrics': metrics,
            'hyperparameters': {
                'embedding_dim': self.embedding_dim,
                'min_interactions': self.min_interactions
            },
            'trained_at': datetime.now().isoformat(),
            'version': f"collaborative_filtering_v{int(datetime.now().timestamp())}"
        }
        
        # Serializar y guardar
        model_filename = f"models/{model_data['version']}.pkl"
        local_path = f"/tmp/{model_data['version']}.pkl"
        
        with open(local_path, 'wb') as f:
            pickle.dump(model_data, f)
        
        # Subir a S3
        self.s3_client.upload_file(local_path, self.models_bucket, model_filename)
        
        # Limpiar archivo temporal
        os.remove(local_path)
        
        logger.info(f"Model saved to s3://{self.models_bucket}/{model_filename}")
        
        return model_data['version']
    
    def full_training_pipeline(self):
        """Pipeline completo de entrenamiento"""
        logger.info("=== STARTING ML TRAINING PIPELINE ===")
        
        try:
            # Paso 1: Descargar datasets
            df = self.download_latest_datasets(hours_back=24)
            if df is None or len(df) == 0:
                logger.warning("No training data available")
                return
            
            # Paso 2: Preparar matriz de interacciones
            interaction_matrix, user_encoder, content_encoder, df_filtered = self.prepare_interaction_matrix(df)
            
            # Paso 3: Entrenar modelo
            model, user_embeddings, content_embeddings = self.train_collaborative_filtering_model(interaction_matrix)
            
            # Paso 4: Evaluar modelo
            metrics = self.evaluate_model(model, interaction_matrix)
            
            # Paso 5: Guardar embeddings en Redis
            self.save_embeddings_to_redis(user_embeddings, content_embeddings, user_encoder, content_encoder)
            
            # Paso 6: Guardar modelo completo en S3
            model_version = self.save_model_to_s3(model, metrics, user_encoder, content_encoder)
            
            logger.info("=== ML TRAINING PIPELINE COMPLETED ===")
            logger.info(f"Model version: {model_version}")
            logger.info(f"Final metrics: {metrics}")
            
        except Exception as e:
            logger.error(f"Training pipeline failed: {e}")
            raise

def main():
    """Función principal con scheduler"""
    service = MLTrainingService()
    
    # Programar entrenamiento diario a las 2:00 AM
    schedule.every().day.at("02:00").do(service.full_training_pipeline)
    
    logger.info("ML Training Service started. Daily training scheduled at 2:00 AM")
    
    # Ejecutar una vez al inicio para demo
    service.full_training_pipeline()
    
    # Loop principal del scheduler
    while True:
        schedule.run_pending()
        time.sleep(300)  # Verificar cada 5 minutos

if __name__ == "__main__":
    main()