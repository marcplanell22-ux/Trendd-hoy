terraform {
  required_version = ">= 1.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = "~> 2.20"
    }
  }
  
  backend "s3" {
    bucket = "trend-terraform-state"
    key    = "trend-platform/terraform.tfstate"
    region = "us-west-2"
  }
}

provider "aws" {
  region = var.aws_region
}

# Variables de configuración
variable "aws_region" {
  description = "AWS region for all resources"
  type        = string
  default     = "us-west-2"
}

variable "environment" {
  description = "Environment name (development, staging, production)"
  type        = string
}

variable "cluster_name" {
  description = "EKS cluster name"
  type        = string
  default     = "trend-platform"
}

# Configuración de la VPC
module "vpc" {
  source = "terraform-aws-modules/vpc/aws"
  
  name = "${var.cluster_name}-${var.environment}"
  cidr = var.environment == "production" ? "10.0.0.0/16" : 
         var.environment == "staging" ? "10.1.0.0/16" : "10.2.0.0/16"
  
  azs             = ["${var.aws_region}a", "${var.aws_region}b", "${var.aws_region}c"]
  private_subnets = var.environment == "production" ? 
                   ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"] :
                   var.environment == "staging" ?
                   ["10.1.1.0/24", "10.1.2.0/24", "10.1.3.0/24"] :
                   ["10.2.1.0/24", "10.2.2.0/24", "10.2.3.0/24"]
  public_subnets  = var.environment == "production" ? 
                   ["10.0.101.0/24", "10.0.102.0/24", "10.0.103.0/24"] :
                   var.environment == "staging" ?
                   ["10.1.101.0/24", "10.1.102.0/24", "10.1.103.0/24"] :
                   ["10.2.101.0/24", "10.2.102.0/24", "10.2.103.0/24"]

  enable_nat_gateway = true
  enable_vpn_gateway = false
  enable_dns_hostnames = true
  enable_dns_support = true

  tags = {
    Environment = var.environment
    Project     = "trend-platform"
    Terraform   = "true"
  }
}

# EKS Cluster
module "eks" {
  source = "terraform-aws-modules/eks/aws"
  
  cluster_name    = "${var.cluster_name}-${var.environment}"
  cluster_version = "1.28"
  
  vpc_id                          = module.vpc.vpc_id
  subnet_ids                      = module.vpc.private_subnets
  cluster_endpoint_public_access  = true
  cluster_endpoint_private_access = true
  
  # Node Groups
  eks_managed_node_groups = {
    main = {
      name = "main-${var.environment}"
      
      instance_types = var.environment == "production" ? ["m5.xlarge"] : 
                      var.environment == "staging" ? ["m5.large"] : ["t3.medium"]
      
      min_size     = var.environment == "production" ? 3 : 1
      max_size     = var.environment == "production" ? 10 : 5
      desired_size = var.environment == "production" ? 5 : 2
      
      # Para ML workloads
      labels = {
        Environment = var.environment
        NodeType    = "general"
      }
      
      taints = []
    }
    
    # Nodes especializados para ML (solo en production)
    ml_nodes = var.environment == "production" ? {
      name = "ml-${var.environment}"
      
      instance_types = ["p3.2xlarge"]  # GPU instances para ML training
      
      min_size     = 0
      max_size     = 3
      desired_size = 1
      
      labels = {
        Environment = var.environment
        NodeType    = "ml-training"
      }
      
      taints = [
        {
          key    = "ml-training"
          value  = "true"
          effect = "NO_SCHEDULE"
        }
      ]
    } : {}
  }
  
  tags = {
    Environment = var.environment
    Project     = "trend-platform"
  }
}

# RDS PostgreSQL para datos principales
resource "aws_db_instance" "main_db" {
  identifier = "trend-main-${var.environment}"
  
  engine         = "postgres"
  engine_version = "15.4"
  instance_class = var.environment == "production" ? "db.t3.large" : "db.t3.micro"
  
  allocated_storage     = var.environment == "production" ? 100 : 20
  max_allocated_storage = var.environment == "production" ? 1000 : 100
  
  db_name  = "trend_db"
  username = "trend_user"
  password = random_password.db_password.result
  
  vpc_security_group_ids = [aws_security_group.rds.id]
  db_subnet_group_name   = aws_db_subnet_group.main.name
  
  backup_retention_period = var.environment == "production" ? 30 : 7
  backup_window          = "03:00-04:00"
  maintenance_window     = "sun:04:00-sun:05:00"
  
  skip_final_snapshot = var.environment != "production"
  deletion_protection = var.environment == "production"
  
  # Performance Insights para monitoring
  performance_insights_enabled = var.environment == "production"
  
  tags = {
    Environment = var.environment
    Project     = "trend-platform"
  }
}

# ElastiCache Redis para feature store y cache
resource "aws_elasticache_subnet_group" "main" {
  name       = "trend-cache-${var.environment}"
  subnet_ids = module.vpc.private_subnets
}

resource "aws_elasticache_replication_group" "redis" {
  replication_group_id       = "trend-redis-${var.environment}"
  description                = "Redis cluster for Trend platform"
  
  node_type                  = var.environment == "production" ? "cache.m6g.large" : "cache.t3.micro"
  port                       = 6379
  parameter_group_name       = "default.redis7"
  
  num_cache_clusters         = var.environment == "production" ? 3 : 1
  automatic_failover_enabled = var.environment == "production"
  multi_az_enabled          = var.environment == "production"
  
  subnet_group_name = aws_elasticache_subnet_group.main.name
  security_group_ids = [aws_security_group.redis.id]
  
  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  
  tags = {
    Environment = var.environment
    Project     = "trend-platform"
  }
}

# S3 Buckets para almacenamiento
resource "aws_s3_bucket" "media_storage" {
  bucket = "trend-media-${var.environment}-${random_string.bucket_suffix.result}"
  
  tags = {
    Environment = var.environment
    Project     = "trend-platform"
    Purpose     = "media-storage"
  }
}

resource "aws_s3_bucket" "ml_datasets" {
  bucket = "trend-ml-datasets-${var.environment}-${random_string.bucket_suffix.result}"
  
  tags = {
    Environment = var.environment
    Project     = "trend-platform"
    Purpose     = "ml-datasets"
  }
}

resource "aws_s3_bucket" "ad_creatives" {
  bucket = "trend-ad-creatives-${var.environment}-${random_string.bucket_suffix.result}"
  
  tags = {
    Environment = var.environment
    Project     = "trend-platform"
    Purpose     = "ad-creatives"
  }
}

# CloudFront CDN para distribución global
resource "aws_cloudfront_distribution" "media_cdn" {
  origin {
    domain_name = aws_s3_bucket.media_storage.bucket_regional_domain_name
    origin_id   = "S3-${aws_s3_bucket.media_storage.id}"
    
    s3_origin_config {
      origin_access_identity = aws_cloudfront_origin_access_identity.main.cloudfront_access_identity_path
    }
  }
  
  enabled             = true
  is_ipv6_enabled     = true
  default_root_object = "index.html"
  
  default_cache_behavior {
    allowed_methods        = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
    cached_methods         = ["GET", "HEAD"]
    target_origin_id       = "S3-${aws_s3_bucket.media_storage.id}"
    compress               = true
    viewer_protocol_policy = "redirect-to-https"
    
    forwarded_values {
      query_string = false
      cookies {
        forward = "none"
      }
    }
    
    min_ttl     = 0
    default_ttl = 86400
    max_ttl     = 31536000
  }
  
  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }
  
  viewer_certificate {
    cloudfront_default_certificate = true
  }
  
  tags = {
    Environment = var.environment
    Project     = "trend-platform"
  }
}

# Security Groups
resource "aws_security_group" "rds" {
  name_prefix = "trend-rds-${var.environment}"
  vpc_id      = module.vpc.vpc_id
  
  ingress {
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = [module.vpc.vpc_cidr_block]
  }
  
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  
  tags = {
    Environment = var.environment
    Project     = "trend-platform"
  }
}

resource "aws_security_group" "redis" {
  name_prefix = "trend-redis-${var.environment}"
  vpc_id      = module.vpc.vpc_id
  
  ingress {
    from_port   = 6379
    to_port     = 6379
    protocol    = "tcp"
    cidr_blocks = [module.vpc.vpc_cidr_block]
  }
  
  tags = {
    Environment = var.environment
    Project     = "trend-platform"
  }
}

# Random resources
resource "random_password" "db_password" {
  length = 32
  special = true
}

resource "random_string" "bucket_suffix" {
  length = 8
  special = false
  upper = false
}

resource "aws_cloudfront_origin_access_identity" "main" {
  comment = "OAI for Trend media distribution"
}

resource "aws_db_subnet_group" "main" {
  name       = "trend-db-${var.environment}"
  subnet_ids = module.vpc.private_subnets
  
  tags = {
    Environment = var.environment
    Project     = "trend-platform"
  }
}

# Outputs
output "cluster_endpoint" {
  description = "EKS cluster endpoint"
  value       = module.eks.cluster_endpoint
}

output "cluster_name" {
  description = "EKS cluster name"
  value       = module.eks.cluster_name
}

output "rds_endpoint" {
  description = "RDS instance endpoint"
  value       = aws_db_instance.main_db.endpoint
  sensitive   = true
}

output "redis_endpoint" {
  description = "Redis cluster endpoint"
  value       = aws_elasticache_replication_group.redis.configuration_endpoint
  sensitive   = true
}

output "cloudfront_domain" {
  description = "CloudFront distribution domain"
  value       = aws_cloudfront_distribution.media_cdn.domain_name
}