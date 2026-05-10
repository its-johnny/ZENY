# ZENY Production Environment Configuration
# Requirements: 52.4 — Production environment uses managed cloud services

environment  = "production"
project_name = "zeny"
aws_region   = "eu-west-1"

# VPC
vpc_cidr           = "10.0.0.0/16"
availability_zones = ["eu-west-1a", "eu-west-1b", "eu-west-1c"]
private_subnets    = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]
public_subnets     = ["10.0.101.0/24", "10.0.102.0/24", "10.0.103.0/24"]

# EKS — sized for 50,000 concurrent users target
eks_cluster_version     = "1.29"
eks_node_instance_types = ["t3.xlarge"]
eks_node_min_size       = 3
eks_node_max_size       = 15
eks_node_desired_size   = 5

# RDS PostgreSQL — Multi-AZ with read replicas
rds_engine_version        = "16.2"
rds_instance_class        = "db.r6g.xlarge"
rds_allocated_storage     = 200
rds_max_allocated_storage = 1000
rds_database_name         = "zeny_production"
rds_read_replica_count    = 2
rds_backup_retention_days = 30
rds_multi_az              = true

# Credentials injected via environment or secrets manager:
# rds_master_username = (set via TF_VAR_rds_master_username)
# rds_master_password = (set via TF_VAR_rds_master_password)

# ElastiCache Redis — 3-node cluster with failover
redis_node_type          = "cache.r6g.large"
redis_num_nodes          = 3
redis_engine_version     = "7.1"
redis_automatic_failover = true

# S3 + CDN
cdn_aliases          = ["cdn.zeny.es"]
cdn_certificate_arn  = "" # Set after ACM certificate is created in us-east-1
cors_allowed_origins = [
  "https://zeny.es",
  "https://www.zeny.es",
  "https://backoffice.zeny.es"
]
