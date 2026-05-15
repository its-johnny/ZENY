# =============================================================================
# ZENY EC2 Demo — Input Variables
# =============================================================================

variable "aws_region" {
  description = "AWS region for deployment"
  type        = string
  default     = "eu-west-1"
}

variable "domain" {
  description = "Base domain name (e.g., demo.zeny.es)"
  type        = string
}

variable "ssh_key_name" {
  description = "Name of the EC2 key pair for SSH access"
  type        = string
}

variable "allowed_ssh_cidr" {
  description = "CIDR block allowed to SSH into the instance (e.g., your IP: 1.2.3.4/32)"
  type        = string
}

variable "db_password" {
  description = "Password for the RDS PostgreSQL master user"
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.db_password) >= 12
    error_message = "Database password must be at least 12 characters."
  }
}

variable "instance_type" {
  description = "EC2 instance type"
  type        = string
  default     = "t3.medium"
}
