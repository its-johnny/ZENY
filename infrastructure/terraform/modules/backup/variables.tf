# Backup Module Variables

variable "project_name" {
  description = "Project name for resource naming"
  type        = string
}

variable "environment" {
  description = "Environment name (staging, production)"
  type        = string
}

variable "rds_instance_arn" {
  description = "ARN of the primary RDS instance to back up"
  type        = string
}

variable "dr_region" {
  description = "AWS region for disaster recovery (cross-region replication target)"
  type        = string
  default     = "eu-central-1"
}
