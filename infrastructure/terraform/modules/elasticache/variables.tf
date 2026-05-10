variable "environment" {
  type = string
}

variable "cluster_id" {
  type = string
}

variable "node_type" {
  type = string
}

variable "num_cache_nodes" {
  type    = number
  default = 3
}

variable "engine_version" {
  type = string
}

variable "vpc_id" {
  type = string
}

variable "subnet_ids" {
  type = list(string)
}

variable "allowed_security_groups" {
  type = list(string)
}

variable "automatic_failover" {
  type    = bool
  default = true
}

variable "auth_token" {
  description = "Redis AUTH token (password). Must be at least 16 characters."
  type        = string
  sensitive   = true
  default     = null
}
