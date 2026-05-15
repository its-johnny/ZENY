# ZENY Production Infrastructure
# Requirements: 52.4 — Production environment uses managed cloud services
#
# This root module composes all infrastructure modules for the ZENY platform.
# Apply with: terraform apply -var-file=environments/production.tfvars

terraform {
  required_version = ">= 1.6"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.40"
    }
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = "~> 2.27"
    }
    tls = {
      source  = "hashicorp/tls"
      version = "~> 4.0"
    }
  }

  # Remote state — configure for your team's backend
  backend "s3" {
    bucket         = "zeny-terraform-state"
    key            = "production/terraform.tfstate"
    region         = "eu-west-1"
    encrypt        = true
    dynamodb_table = "zeny-terraform-locks"
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "zeny"
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  }
}

# DR region provider for cross-region backup replication
provider "aws" {
  alias  = "dr_region"
  region = var.dr_region

  default_tags {
    tags = {
      Project     = "zeny"
      Environment = var.environment
      ManagedBy   = "terraform"
      Purpose     = "disaster-recovery"
    }
  }
}

# -----------------------------------------------------------------------------
# VPC
# -----------------------------------------------------------------------------
module "vpc" {
  source = "./modules/vpc"

  environment     = var.environment
  vpc_cidr        = var.vpc_cidr
  azs             = var.availability_zones
  private_subnets = var.private_subnets
  public_subnets  = var.public_subnets
}

# -----------------------------------------------------------------------------
# EKS Cluster
# -----------------------------------------------------------------------------
module "eks" {
  source = "./modules/eks"

  environment        = var.environment
  cluster_name       = "${var.project_name}-${var.environment}"
  cluster_version    = var.eks_cluster_version
  vpc_id             = module.vpc.vpc_id
  private_subnet_ids = module.vpc.private_subnet_ids
  node_instance_types = var.eks_node_instance_types
  node_min_size      = var.eks_node_min_size
  node_max_size      = var.eks_node_max_size
  node_desired_size  = var.eks_node_desired_size
}

# -----------------------------------------------------------------------------
# RDS PostgreSQL (primary + read replicas)
# -----------------------------------------------------------------------------
module "rds" {
  source = "./modules/rds"

  environment          = var.environment
  identifier           = "${var.project_name}-${var.environment}"
  engine_version       = var.rds_engine_version
  instance_class       = var.rds_instance_class
  allocated_storage    = var.rds_allocated_storage
  max_allocated_storage = var.rds_max_allocated_storage
  database_name        = var.rds_database_name
  master_username      = var.rds_master_username
  master_password      = var.rds_master_password
  vpc_id               = module.vpc.vpc_id
  subnet_ids           = module.vpc.private_subnet_ids
  allowed_security_groups = [module.eks.node_security_group_id]
  read_replica_count   = var.rds_read_replica_count
  backup_retention_period = var.rds_backup_retention_days
  multi_az             = var.rds_multi_az
}

# -----------------------------------------------------------------------------
# ElastiCache Redis
# -----------------------------------------------------------------------------
module "elasticache" {
  source = "./modules/elasticache"

  environment             = var.environment
  cluster_id              = "${var.project_name}-${var.environment}"
  node_type               = var.redis_node_type
  num_cache_nodes         = var.redis_num_nodes
  engine_version          = var.redis_engine_version
  vpc_id                  = module.vpc.vpc_id
  subnet_ids              = module.vpc.private_subnet_ids
  allowed_security_groups = [module.eks.node_security_group_id]
  automatic_failover      = var.redis_automatic_failover
}

# -----------------------------------------------------------------------------
# S3 + CloudFront CDN
# -----------------------------------------------------------------------------
module "s3_cdn" {
  source = "./modules/s3-cdn"

  environment       = var.environment
  bucket_name       = "${var.project_name}-uploads-${var.environment}"
  cdn_aliases       = var.cdn_aliases
  cdn_certificate_arn = var.cdn_certificate_arn
  cors_allowed_origins = var.cors_allowed_origins
}

# -----------------------------------------------------------------------------
# Monitoring (CloudWatch Logs, Alarms, SNS Alerts)
# Requirements: 53.4, 53.6
# -----------------------------------------------------------------------------
module "monitoring" {
  source = "./modules/monitoring"

  environment           = var.environment
  project_name          = var.project_name
  aws_region            = var.aws_region
  eks_cluster_name      = module.eks.cluster_name
  vpc_id                = module.vpc.vpc_id
  log_retention_days    = var.log_retention_days
  alarm_email_endpoints = var.alarm_email_endpoints
}

# -----------------------------------------------------------------------------
# Secrets Manager
# Requirements: 72.2, 72.3 — Secrets management with rotation
# -----------------------------------------------------------------------------
module "secrets" {
  source = "./modules/secrets"

  environment   = var.environment
  project_name  = var.project_name

  eks_oidc_provider_arn = module.eks.oidc_provider_arn
  eks_oidc_provider_url = module.eks.oidc_provider_url

  # DB rotation Lambda needs VPC access to reach RDS
  rotation_lambda_subnet_ids         = module.vpc.private_subnet_ids
  rotation_lambda_security_group_ids = [module.eks.node_security_group_id]
  rds_instance_arn                   = module.rds.primary_instance_arn

  db_rotation_days      = 30
  api_key_rotation_days = 90
}

# -----------------------------------------------------------------------------
# Backup and Disaster Recovery
# Requirements: 54.1–54.5, 73.4 — Automated backups with cross-region replication
# -----------------------------------------------------------------------------
module "backup" {
  source = "./modules/backup"

  providers = {
    aws           = aws
    aws.dr_region = aws.dr_region
  }

  project_name     = var.project_name
  environment      = var.environment
  rds_instance_arn = module.rds.primary_instance_arn
  dr_region        = var.dr_region
}
