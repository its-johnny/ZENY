output "primary_endpoint" {
  description = "Primary (writer) endpoint"
  value       = aws_db_instance.primary.endpoint
}

output "reader_endpoint" {
  description = "Reader endpoint (first replica, use RDS Proxy for load balancing)"
  value       = var.read_replica_count > 0 ? aws_db_instance.replica[0].endpoint : aws_db_instance.primary.endpoint
}

output "replica_endpoints" {
  description = "All replica endpoints"
  value       = aws_db_instance.replica[*].endpoint
}

output "port" {
  value = aws_db_instance.primary.port
}

output "security_group_id" {
  value = aws_security_group.rds.id
}

output "primary_instance_arn" {
  description = "ARN of the primary RDS instance"
  value       = aws_db_instance.primary.arn
}
