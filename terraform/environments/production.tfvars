# Production Environment Configuration
environment = "production"
aws_region  = "us-west-2"

# EKS Cluster Configuration
cluster_name = "trend-platform"

# RDS Configuration
db_instance_class = "db.r6g.xlarge"
db_allocated_storage = 500
db_max_allocated_storage = 2000
db_backup_retention_period = 30
db_multi_az = true

# ElastiCache Configuration  
redis_node_type = "cache.r6g.large"
redis_num_cache_clusters = 3
redis_automatic_failover_enabled = true

# Application Configuration
app_replicas = {
  user_service        = 3
  content_service     = 5
  ranking_service     = 8
  moderation_service  = 3
  ad_service         = 2
  search_service     = 3
  notification_service = 2
  ml_training_service = 1
}

# Resource Limits
resource_limits = {
  user_service = {
    cpu    = "500m"
    memory = "1Gi"
  }
  content_service = {
    cpu    = "1000m"
    memory = "2Gi"
  }
  ranking_service = {
    cpu    = "2000m"
    memory = "4Gi"
  }
  moderation_service = {
    cpu    = "1000m" 
    memory = "2Gi"
  }
  ad_service = {
    cpu    = "500m"
    memory = "1Gi"
  }
  ml_training_service = {
    cpu    = "4000m"
    memory = "8Gi"
  }
}

# Security Configuration
enable_network_policies = true
enable_pod_security_policies = true
enable_rbac = true

# Monitoring Configuration  
enable_monitoring = true
enable_logging = true
enable_tracing = true
log_retention_days = 90

# Auto-scaling Configuration
enable_cluster_autoscaler = true
enable_horizontal_pod_autoscaler = true

# Tags
common_tags = {
  Project     = "trend-platform"
  Environment = "production"
  ManagedBy   = "terraform"
  Team        = "platform-engineering"
  CostCenter  = "engineering"
}