# Development Environment Configuration
environment = "development"
aws_region  = "us-west-2"

# EKS Cluster Configuration
cluster_name = "trend-platform"

# RDS Configuration
db_instance_class = "db.t3.micro"
db_allocated_storage = 20
db_max_allocated_storage = 100
db_backup_retention_period = 1
db_multi_az = false

# ElastiCache Configuration  
redis_node_type = "cache.t3.micro"
redis_num_cache_clusters = 1
redis_automatic_failover_enabled = false

# Application Configuration
app_replicas = {
  user_service        = 1
  content_service     = 1
  ranking_service     = 1
  moderation_service  = 1
  ad_service         = 1
  search_service     = 1
  notification_service = 1
  ml_training_service = 1
}

# Resource Limits
resource_limits = {
  user_service = {
    cpu    = "100m"
    memory = "256Mi"
  }
  content_service = {
    cpu    = "200m"
    memory = "512Mi"
  }
  ranking_service = {
    cpu    = "500m"
    memory = "1Gi"
  }
  moderation_service = {
    cpu    = "200m"
    memory = "512Mi"
  }
  ad_service = {
    cpu    = "100m"
    memory = "256Mi"
  }
  ml_training_service = {
    cpu    = "1000m"
    memory = "2Gi"
  }
}

# Security Configuration
enable_network_policies = false
enable_pod_security_policies = false
enable_rbac = false

# Monitoring Configuration  
enable_monitoring = true
enable_logging = false
enable_tracing = false
log_retention_days = 7

# Auto-scaling Configuration
enable_cluster_autoscaler = false
enable_horizontal_pod_autoscaler = false

# Tags
common_tags = {
  Project     = "trend-platform"
  Environment = "development"
  ManagedBy   = "terraform"
  Team        = "platform-engineering"
}