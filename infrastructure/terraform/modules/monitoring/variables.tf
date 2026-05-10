# Monitoring Module Variables
# Requirements: 53.4, 53.6

variable "environment" {
  description = "Environment name (staging, production)"
  type        = string
}

variable "project_name" {
  description = "Project name for resource naming"
  type        = string
  default     = "zeny"
}

variable "aws_region" {
  description = "AWS region"
  type        = string
  default     = "eu-west-1"
}

variable "eks_cluster_name" {
  description = "EKS cluster name for CloudWatch integration"
  type        = string
}

variable "vpc_id" {
  description = "VPC ID for security group rules"
  type        = string
}

variable "log_retention_days" {
  description = "CloudWatch log retention in days (Requirement 53.7: 90 days minimum)"
  type        = number
  default     = 90
}

variable "alarm_sns_topic_arn" {
  description = "SNS topic ARN for alarm notifications (optional, created if empty)"
  type        = string
  default     = ""
}

variable "alarm_email_endpoints" {
  description = "Email addresses to receive alarm notifications"
  type        = list(string)
  default     = []
}

variable "enable_enhanced_monitoring" {
  description = "Enable enhanced CloudWatch monitoring for RDS and EKS"
  type        = bool
  default     = true
}

variable "tags" {
  description = "Additional tags for resources"
  type        = map(string)
  default     = {}
}
