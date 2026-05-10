# ZENY Disaster Recovery Environment Configuration
# Requirements: 73.4 — Infrastructure-as-code for rapid environment recreation
#
# This configuration provisions a minimal DR environment in eu-central-1.
# Used during quarterly DR drills and actual region failover events.
# Scale up instance sizes if activating for production traffic.

environment  = "production"
project_name = "zeny"
aws_region   = "eu-central-1"
dr_region    = "eu-west-1" # Points back to primary for cross-reference

# VPC — separate CIDR to avoid conflicts if VPN-peered
vpc_cidr           = "10.1.0.0/16"
availability_zones = ["eu-central-1a", "eu-central-1b", "eu-central-1c"]
private_subnets    = ["10.1.1.0/24", "10.1.2.0/24", "10.1.3.0/24"]
public_subnets     = ["10.1.101.0/24", "10.1.102.0/24", "10.1.103.0/24"]

# EKS — start smaller, scale up after failover confirmed
eks_cluster_version     = "1.29"
eks_node_instance_types = ["t3.xlarge"]
eks_node_min_size       = 2
eks_node_max_size       = 15
eks_node_desired_size   = 3

# RDS PostgreSQL — restored from backup, no replicas initially
rds_engine_version        = "16.2"
rds_instance_class        = "db.r6g.large"
rds_allocated_storage     = 200
rds_max_allocated_storage = 1000
rds_database_name         = "zeny_production"
rds_read_replica_count    = 0
rds_backup_retention_days = 7
rds_multi_az              = true

# Credentials injected via environment or secrets manager:
# rds_master_username = (set via TF_VAR_rds_master_username)
# rds_master_password = (set via TF_VAR_rds_master_password)

# ElastiCache Redis — 2-node cluster for DR
redis_node_type          = "cache.r6g.large"
redis_num_nodes          = 2
redis_engine_version     = "7.1"
redis_automatic_failover = true

# S3 + CDN — DR uses separate bucket, CDN reconfigured during failover
cdn_aliases          = []
cdn_certificate_arn  = ""
cors_allowed_origins = [
  "https://zeny.es",
  "https://www.zeny.es",
  "https://backoffice.zeny.es"
]
