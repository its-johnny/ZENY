# ZENY Staging Environment Configuration
# Requirements: 52.3 — Staging mirrors production configuration (at smaller scale)

environment  = "staging"
project_name = "zeny"
aws_region   = "eu-west-1"

# VPC
vpc_cidr           = "10.1.0.0/16"
availability_zones = ["eu-west-1a", "eu-west-1b"]
private_subnets    = ["10.1.1.0/24", "10.1.2.0/24"]
public_subnets     = ["10.1.101.0/24", "10.1.102.0/24"]

# EKS — smaller cluster for staging
eks_cluster_version     = "1.29"
eks_node_instance_types = ["t3.large"]
eks_node_min_size       = 2
eks_node_max_size       = 5
eks_node_desired_size   = 2

# RDS PostgreSQL — single AZ, 1 replica
rds_engine_version        = "16.2"
rds_instance_class        = "db.r6g.large"
rds_allocated_storage     = 50
rds_max_allocated_storage = 200
rds_database_name         = "zeny_staging"
rds_read_replica_count    = 1
rds_backup_retention_days = 7
rds_multi_az              = false

# Credentials injected via environment or secrets manager:
# rds_master_username = (set via TF_VAR_rds_master_username)
# rds_master_password = (set via TF_VAR_rds_master_password)

# ElastiCache Redis — 2-node for staging
redis_node_type          = "cache.t3.medium"
redis_num_nodes          = 2
redis_engine_version     = "7.1"
redis_automatic_failover = true

# S3 + CDN
cdn_aliases          = ["cdn-staging.zeny.es"]
cdn_certificate_arn  = "" # Set after ACM certificate is created
cors_allowed_origins = [
  "https://staging.zeny.es",
  "https://backoffice-staging.zeny.es"
]
