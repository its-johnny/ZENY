# ZENY Terraform Outputs
# These values are used by K8s manifests and application configuration.

output "eks_cluster_endpoint" {
  description = "EKS cluster API endpoint"
  value       = module.eks.cluster_endpoint
}

output "eks_cluster_name" {
  description = "EKS cluster name"
  value       = module.eks.cluster_name
}

output "rds_primary_endpoint" {
  description = "RDS primary (writer) endpoint"
  value       = module.rds.primary_endpoint
}

output "rds_reader_endpoint" {
  description = "RDS reader endpoint (load-balanced across replicas)"
  value       = module.rds.reader_endpoint
}

output "rds_port" {
  description = "RDS port"
  value       = module.rds.port
}

output "redis_primary_endpoint" {
  description = "Redis primary endpoint"
  value       = module.elasticache.primary_endpoint
}

output "redis_reader_endpoint" {
  description = "Redis reader endpoint"
  value       = module.elasticache.reader_endpoint
}

output "redis_port" {
  description = "Redis port"
  value       = module.elasticache.port
}

output "s3_bucket_name" {
  description = "S3 bucket name for uploads"
  value       = module.s3_cdn.bucket_name
}

output "s3_bucket_arn" {
  description = "S3 bucket ARN"
  value       = module.s3_cdn.bucket_arn
}

output "cloudfront_domain" {
  description = "CloudFront distribution domain name"
  value       = module.s3_cdn.cloudfront_domain
}

output "cloudfront_distribution_id" {
  description = "CloudFront distribution ID"
  value       = module.s3_cdn.distribution_id
}

output "vpc_id" {
  description = "VPC ID"
  value       = module.vpc.vpc_id
}

# Secrets Manager
output "secrets_kms_key_arn" {
  description = "KMS key ARN used for secrets encryption"
  value       = module.secrets.kms_key_arn
}

output "external_secrets_role_arn" {
  description = "IAM role ARN for ExternalSecrets K8s operator"
  value       = module.secrets.external_secrets_role_arn
}

output "secret_arns" {
  description = "Map of secret logical names to their ARNs"
  value       = module.secrets.secret_arns
}

# Monitoring
output "monitoring_sns_topic_arn" {
  description = "SNS topic ARN for monitoring alerts"
  value       = module.monitoring.sns_topic_arn
}

output "fluent_bit_role_arn" {
  description = "IAM role ARN for Fluent Bit log shipping"
  value       = module.monitoring.fluent_bit_role_arn
}

output "log_group_api" {
  description = "CloudWatch Log Group for API logs"
  value       = module.monitoring.log_group_api_name
}

# Backup and Disaster Recovery
output "backup_bucket_name" {
  description = "Primary backup S3 bucket name"
  value       = module.backup.backup_bucket_name
}

output "backup_bucket_arn" {
  description = "Primary backup S3 bucket ARN"
  value       = module.backup.backup_bucket_arn
}

output "backup_dr_bucket_name" {
  description = "DR region backup S3 bucket name"
  value       = module.backup.backup_dr_bucket_name
}

output "backup_vault_arn" {
  description = "AWS Backup vault ARN"
  value       = module.backup.backup_vault_arn
}

output "backup_kms_key_arn" {
  description = "KMS key ARN for backup encryption"
  value       = module.backup.backup_kms_key_arn
}
