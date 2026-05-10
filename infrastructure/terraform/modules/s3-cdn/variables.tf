variable "environment" {
  type = string
}

variable "bucket_name" {
  type = string
}

variable "cdn_aliases" {
  description = "Custom domain aliases for CloudFront (e.g., cdn.zeny.es)"
  type        = list(string)
  default     = []
}

variable "cdn_certificate_arn" {
  description = "ACM certificate ARN for custom domains (must be in us-east-1)"
  type        = string
  default     = ""
}

variable "cors_allowed_origins" {
  description = "Origins allowed to access the S3 bucket via CORS"
  type        = list(string)
  default     = ["https://zeny.es"]
}
