# Staging Environment Configuration
environment = "staging"
aws_region  = "us-west-2"

# EKS Cluster Configuration
cluster_name = "trend-platform"

# RDS Configuration
db_instance_class = "db.t3.large"
db_allocated_storage = 100
db_max_allocated_storage = 500
db_backup_retention_period = 7
db_multi_az = false

# ElastiCache Configuration  
redis_node_type = "cache.t3.medium"
redis_num_cache_clusters = 1
redis_automatic_failover_enabled = false

# Application Configuration
app_replicas = {
  user_service        = 2
  content_service     = 2
  ranking_service     = 3
  moderation_service  = 2
  ad_service         = 1
  search_service     = 2
  notification_service = 1
  ml_training_service = 1
}

# Resource Limits
resource_limits = {
  user_service = {
    cpu    = "250m"
    memory = "512Mi"
  }
  content_service = {
    cpu    = "500m"
    memory = "1Gi"
  }
  ranking_service = {
    cpu    = "1000m"
    memory = "2Gi"
  }
  moderation_service = {
    cpu    = "500m"
    memory = "1Gi"
  }
  ad_service = {
    cpu    = "250m"
    memory = "512Mi"
  }
  ml_training_service = {
    cpu    = "2000m"
    memory = "4Gi"
  }
}

# Security Configuration
enable_network_policies = true
enable_pod_security_policies = false
enable_rbac = true

# Monitoring Configuration  
enable_monitoring = true
enable_logging = true
enable_tracing = false
log_retention_days = 30

# Auto-scaling Configuration
enable_cluster_autoscaler = true
enable_horizontal_pod_autoscaler = true

# Tags
common_tags = {
  Project     = "trend-platform"
  Environment = "staging"
  ManagedBy   = "terraform"
  Team        = "platform-engineering"
}