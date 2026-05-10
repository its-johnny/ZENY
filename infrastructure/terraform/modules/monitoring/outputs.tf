# Monitoring Module Outputs

output "sns_topic_arn" {
  description = "ARN of the SNS topic for alert notifications"
  value       = aws_sns_topic.alerts.arn
}

output "fluent_bit_role_arn" {
  description = "IAM role ARN for Fluent Bit service account"
  value       = aws_iam_role.fluent_bit.arn
}

output "log_group_api_name" {
  description = "CloudWatch Log Group name for API logs"
  value       = aws_cloudwatch_log_group.api.name
}

output "log_group_api_arn" {
  description = "CloudWatch Log Group ARN for API logs"
  value       = aws_cloudwatch_log_group.api.arn
}

output "log_group_oban_name" {
  description = "CloudWatch Log Group name for Oban worker logs"
  value       = aws_cloudwatch_log_group.oban_worker.name
}

output "log_group_web_name" {
  description = "CloudWatch Log Group name for web app logs"
  value       = aws_cloudwatch_log_group.web.name
}

output "log_group_backoffice_name" {
  description = "CloudWatch Log Group name for backoffice logs"
  value       = aws_cloudwatch_log_group.backoffice.name
}
