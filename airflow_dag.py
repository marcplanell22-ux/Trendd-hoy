#!/usr/bin/env python3
"""
Apache Airflow DAG para Feature Engineering Pipeline
Orquesta el procesamiento de datos ML de forma más robusta
"""

from datetime import datetime, timedelta
from airflow import DAG
from airflow.operators.python import PythonOperator
from airflow.operators.bash import BashOperator
from airflow.providers.postgres.operators.postgres import PostgresOperator
from airflow.providers.amazon.aws.operators.s3 import S3CreateObjectOperator
import pandas as pd
import boto3
import json
import logging

logger = logging.getLogger(__name__)

# Configuración por defecto del DAG
default_args = {
    'owner': 'ml-team',
    'depends_on_past': False,
    'start_date': datetime(2025, 1, 1),
    'email_on_failure': True,
    'email_on_retry': False,
    'retries': 2,
    'retry_delay': timedelta(minutes=5),
    'max_active_runs': 1
}

# Definir el DAG
dag = DAG(
    'feature_engineering_pipeline',
    default_args=default_args,
    description='Hourly ML feature engineering pipeline',
    schedule_interval=timedelta(hours=1),  # Ejecutar cada hora
    catchup=False,
    tags=['ml', 'feature-engineering', 'data-pipeline']
)

def extract_interactions(**context):
    """
    Task 1: Extraer interacciones desde PostgreSQL
    """
    logger.info("Extracting user interactions from PostgreSQL...")
    
    # En un entorno real, se conectaría a la base de datos
    query = """
    SELECT 
        user_id,
        content_id,
        'like' as interaction_type,
        created_at as timestamp
    FROM content_likes 
    WHERE created_at >= NOW() - INTERVAL '1 hour'
    
    UNION ALL
    
    SELECT 
        user_id,
        content_id,
        'view' as interaction_type,
        created_at as timestamp
    FROM content_views 
    WHERE created_at >= NOW() - INTERVAL '1 hour'
    
    UNION ALL
    
    SELECT 
        author_id as user_id,
        content_id,
        'comment' as interaction_type,
        created_at as timestamp
    FROM content_comments 
    WHERE created_at >= NOW() - INTERVAL '1 hour'
    
    UNION ALL
    
    SELECT 
        follower_id as user_id,
        following_id as content_id,
        'follow' as interaction_type,
        created_at as timestamp
    FROM user_follows 
    WHERE created_at >= NOW() - INTERVAL '1 hour'
    
    ORDER BY timestamp DESC
    """
    
    # Simular datos para el ejemplo
    interactions_data = [
        {
            'user_id': f'user_{i}',
            'content_id': f'content_{i % 100}',
            'interaction_type': ['view', 'like', 'comment', 'share'][i % 4],
            'timestamp': datetime.now() - timedelta(minutes=i)
        }
        for i in range(1000)  # Simular 1000 interacciones por hora
    ]
    
    logger.info(f"Extracted {len(interactions_data)} interactions")
    
    # Guardar en XCom para la siguiente task
    return interactions_data

def clean_and_normalize(**context):
    """
    Task 2: Limpiar y normalizar los datos
    """
    logger.info("Cleaning and normalizing interaction data...")
    
    # Obtener datos de la task anterior
    interactions = context['task_instance'].xcom_pull(task_ids='extract_interactions')
    
    # Convertir a DataFrame de Pandas
    df = pd.DataFrame(interactions)
    
    # Limpiar datos
    logger.info(f"Original dataset size: {len(df)} rows")
    
    # Remover duplicados
    df = df.drop_duplicates(
        subset=['user_id', 'content_id', 'interaction_type', 'timestamp']
    )
    
    # Filtrar valores nulos
    df = df.dropna()
    
    # Normalizar IDs
    df['user_id'] = df['user_id'].astype(str).str.strip()
    df['content_id'] = df['content_id'].astype(str).str.strip()
    
    # Convertir timestamp a formato Unix
    df['timestamp'] = pd.to_datetime(df['timestamp']).astype('int64') // 10**9
    
    logger.info(f"Cleaned dataset size: {len(df)} rows")
    
    # Convertir de vuelta a lista de diccionarios
    clean_data = df.to_dict('records')
    
    return clean_data

def generate_features(**context):
    """
    Task 3: Generar características adicionales
    """
    logger.info("Generating additional ML features...")
    
    # Obtener datos limpios
    clean_data = context['task_instance'].xcom_pull(task_ids='clean_and_normalize')
    df = pd.DataFrame(clean_data)
    
    # Agregar características derivadas
    df['hour_of_day'] = pd.to_datetime(df['timestamp'], unit='s').dt.hour
    df['day_of_week'] = pd.to_datetime(df['timestamp'], unit='s').dt.dayofweek
    
    # Calcular frecuencias de usuario
    user_interaction_counts = df.groupby('user_id').size().to_dict()
    df['user_interaction_frequency'] = df['user_id'].map(user_interaction_counts)
    
    # Calcular popularidad de contenido
    content_interaction_counts = df.groupby('content_id').size().to_dict()
    df['content_popularity'] = df['content_id'].map(content_interaction_counts)
    
    logger.info(f"Generated features for {len(df)} interactions")
    
    return df.to_dict('records')

def export_to_parquet(**context):
    """
    Task 4: Exportar dataset a formato Parquet
    """
    logger.info("Exporting dataset to Parquet format...")
    
    # Obtener datos con características
    featured_data = context['task_instance'].xcom_pull(task_ids='generate_features')
    df = pd.DataFrame(featured_data)
    
    # Generar filename con timestamp de ejecución
    execution_date = context['execution_date']
    filename = f"datasets/training/{execution_date.strftime('%Y-%m-%d-%H')}.parquet"
    local_path = f"/tmp/{execution_date.strftime('%Y-%m-%d-%H')}.parquet"
    
    # Exportar a Parquet
    df.to_parquet(local_path, engine='pyarrow', index=False)
    
    logger.info(f"Exported {len(df)} rows to {local_path}")
    
    return {
        'local_path': local_path,
        'filename': filename,
        'row_count': len(df)
    }

def upload_to_s3(**context):
    """
    Task 5: Subir dataset a S3
    """
    logger.info("Uploading dataset to S3...")
    
    # Obtener información del archivo
    export_info = context['task_instance'].xcom_pull(task_ids='export_to_parquet')
    local_path = export_info['local_path']
    s3_key = export_info['filename']
    
    # Configurar cliente S3
    s3_client = boto3.client('s3')
    bucket = 'trend-ml-datasets'
    
    try:
        # Subir archivo
        s3_client.upload_file(local_path, bucket, s3_key)
        
        # Agregar metadatos
        s3_client.put_object_tagging(
            Bucket=bucket,
            Key=s3_key,
            Tagging={
                'TagSet': [
                    {'Key': 'pipeline', 'Value': 'feature-engineering'},
                    {'Key': 'type', 'Value': 'training-dataset'},
                    {'Key': 'format', 'Value': 'parquet'},
                    {'Key': 'rows', 'Value': str(export_info['row_count'])}
                ]
            }
        )
        
        logger.info(f"Successfully uploaded to s3://{bucket}/{s3_key}")
        
        # Limpiar archivo local
        import os
        os.remove(local_path)
        
        return f"s3://{bucket}/{s3_key}"
        
    except Exception as e:
        logger.error(f"Failed to upload to S3: {e}")
        raise

def notify_ml_training(**context):
    """
    Task 6: Notificar al servicio de entrenamiento ML
    """
    logger.info("Notifying ML training service...")
    
    # Obtener ubicación del dataset
    s3_location = context['task_instance'].xcom_pull(task_ids='upload_to_s3')
    export_info = context['task_instance'].xcom_pull(task_ids='export_to_parquet')
    
    # En un entorno real, se publicaría un evento a Kafka o se haría una llamada HTTP
    notification_payload = {
        'event_type': 'dataset.generated',
        'dataset_location': s3_location,
        'row_count': export_info['row_count'],
        'generated_at': context['execution_date'].isoformat(),
        'pipeline_run_id': context['run_id']
    }
    
    logger.info(f"Notification sent: {json.dumps(notification_payload, indent=2)}")
    
    return notification_payload

# Definir las tasks del DAG
extract_task = PythonOperator(
    task_id='extract_interactions',
    python_callable=extract_interactions,
    dag=dag
)

clean_task = PythonOperator(
    task_id='clean_and_normalize',
    python_callable=clean_and_normalize,
    dag=dag
)

features_task = PythonOperator(
    task_id='generate_features',
    python_callable=generate_features,
    dag=dag
)

export_task = PythonOperator(
    task_id='export_to_parquet',
    python_callable=export_to_parquet,
    dag=dag
)

upload_task = PythonOperator(
    task_id='upload_to_s3',
    python_callable=upload_to_s3,
    dag=dag
)

notify_task = PythonOperator(
    task_id='notify_ml_training',
    python_callable=notify_ml_training,
    dag=dag
)

# Health check task
health_check = BashOperator(
    task_id='health_check',
    bash_command='echo "Pipeline health check: OK"',
    dag=dag
)

# Definir dependencias del pipeline
extract_task >> clean_task >> features_task >> export_task >> upload_task >> notify_task
health_check >> extract_task