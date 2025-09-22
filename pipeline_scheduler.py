#!/usr/bin/env python3
"""
Feature Engineering Pipeline Scheduler
Orquesta el procesamiento de datos y generación de datasets cada hora.
"""

import schedule
import time
import logging
import os
from datetime import datetime
import pandas as pd
from kafka import KafkaConsumer
import json
import boto3
from typing import List, Dict, Any

# Configurar logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger('feature-engineering-scheduler')

class FeatureEngineeringPipeline:
    def __init__(self):
        self.kafka_bootstrap_servers = os.getenv('KAFKA_BOOTSTRAP_SERVERS', 'localhost:9092')
        self.s3_bucket = os.getenv('ML_DATASETS_BUCKET', 'trend-ml-datasets')
        self.s3_client = boto3.client('s3')
        
        # Buffer para acumular eventos
        self.event_buffer: List[Dict[str, Any]] = []
        
        logger.info("Feature Engineering Pipeline initialized")
    
    def consume_kafka_events(self):
        """Consume eventos de Kafka durante una hora"""
        consumer = KafkaConsumer(
            'user.interacted',
            'user.followed', 
            'comment.posted',
            bootstrap_servers=self.kafka_bootstrap_servers,
            value_deserializer=lambda m: json.loads(m.decode('utf-8'))
        )
        
        logger.info("Started consuming Kafka events...")
        start_time = time.time()
        
        try:
            # Consumir eventos durante 1 hora (3600 segundos)
            while time.time() - start_time < 3600:
                msg_pack = consumer.poll(timeout_ms=1000)
                
                for topic_partition, messages in msg_pack.items():
                    for message in messages:
                        event = self.normalize_event(message.topic, message.value)
                        if event:
                            self.event_buffer.append(event)
                            
                logger.info(f"Buffer size: {len(self.event_buffer)} events")
                        
        except Exception as e:
            logger.error(f"Error consuming Kafka events: {e}")
        finally:
            consumer.close()
            logger.info(f"Finished consuming. Total events: {len(self.event_buffer)}")
    
    def normalize_event(self, topic: str, event: Dict[str, Any]) -> Dict[str, Any]:
        """Normaliza eventos de diferentes topics a formato estándar"""
        try:
            if topic == 'user.interacted':
                return {
                    'user_id': event['userId'],
                    'content_id': event['contentId'], 
                    'interaction_type': event['interactionType'],
                    'timestamp': pd.to_datetime(event['timestamp']).timestamp()
                }
            elif topic == 'user.followed':
                return {
                    'user_id': event['followerUserId'],
                    'content_id': f"user:{event['followingUserId']}", 
                    'interaction_type': 'follow',
                    'timestamp': pd.to_datetime(event['timestamp']).timestamp()
                }
            elif topic == 'comment.posted':
                return {
                    'user_id': event['authorUserId'],
                    'content_id': event['contentId'],
                    'interaction_type': 'comment',
                    'timestamp': pd.to_datetime(event['timestamp']).timestamp()
                }
            
        except Exception as e:
            logger.warning(f"Failed to normalize event from {topic}: {e}")
            return None
    
    def process_batch(self):
        """Procesa el lote de eventos acumulados"""
        if not self.event_buffer:
            logger.info("No events to process")
            return
            
        logger.info(f"Processing batch of {len(self.event_buffer)} events...")
        
        # Convertir a DataFrame de Pandas
        df = pd.DataFrame(self.event_buffer)
        
        # Limpiar datos
        df = self.clean_data(df)
        
        # Generar filename con timestamp
        timestamp = datetime.now()
        filename = f"datasets/training/{timestamp.strftime('%Y-%m-%d-%H')}.parquet"
        
        # Exportar a Parquet
        local_path = f"/tmp/{timestamp.strftime('%Y-%m-%d-%H')}.parquet"
        df.to_parquet(local_path, engine='pyarrow')
        
        # Subir a S3
        self.upload_to_s3(local_path, filename)
        
        # Limpiar buffer
        self.event_buffer.clear()
        
        logger.info(f"Batch processing completed. Dataset: {filename}")
    
    def clean_data(self, df: pd.DataFrame) -> pd.DataFrame:
        """Limpia y normaliza el DataFrame"""
        logger.info("Cleaning and normalizing data...")
        
        # Remover filas con valores nulos
        df = df.dropna()
        
        # Normalizar IDs
        df['user_id'] = df['user_id'].astype(str).str.strip()
        df['content_id'] = df['content_id'].astype(str).str.strip()
        
        # Filtrar interacciones muy antiguas (más de 7 días)
        seven_days_ago = (datetime.now().timestamp()) - (7 * 24 * 60 * 60)
        df = df[df['timestamp'] >= seven_days_ago]
        
        # Deduplicar
        df = df.drop_duplicates(
            subset=['user_id', 'content_id', 'interaction_type', 'timestamp']
        )
        
        logger.info(f"Cleaned dataset: {len(df)} rows")
        return df
    
    def upload_to_s3(self, local_path: str, s3_key: str):
        """Sube archivo a S3"""
        try:
            self.s3_client.upload_file(local_path, self.s3_bucket, s3_key)
            logger.info(f"Uploaded to S3: s3://{self.s3_bucket}/{s3_key}")
            
            # Limpiar archivo local
            os.remove(local_path)
            
        except Exception as e:
            logger.error(f"Failed to upload to S3: {e}")
            raise
    
    def run_hourly_job(self):
        """Ejecuta el job completo cada hora"""
        logger.info("=== STARTING HOURLY FEATURE ENGINEERING JOB ===")
        
        try:
            # Paso 1: Consumir eventos de Kafka
            self.consume_kafka_events()
            
            # Paso 2: Procesar lote y subir a S3
            self.process_batch()
            
            logger.info("=== HOURLY JOB COMPLETED SUCCESSFULLY ===")
            
        except Exception as e:
            logger.error(f"Hourly job failed: {e}")
            raise

def main():
    """Función principal del scheduler"""
    pipeline = FeatureEngineeringPipeline()
    
    # Programar ejecución cada hora
    schedule.every().hour.do(pipeline.run_hourly_job)
    
    logger.info("Feature Engineering Scheduler started. Running every hour...")
    
    # Ejecutar una vez al inicio
    pipeline.run_hourly_job()
    
    # Loop principal del scheduler
    while True:
        schedule.run_pending()
        time.sleep(60)  # Verificar cada minuto

if __name__ == "__main__":
    main()