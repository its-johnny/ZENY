# Backup Module Outputs

output "backup_bucket_name" {
  description = "Primary backup S3 bucket name"
  value       = aws_s3_bucket.backups.id
}

output "backup_bucket_arn" {
  description = "Primary backup S3 bucket ARN"
  value       = aws_s3_bucket.backups.arn
}

output "backup_dr_bucket_name" {
  description = "DR region backup S3 bucket name"
  value       = aws_s3_bucket.backups_dr.id
}

output "backup_dr_bucket_arn" {
  description = "DR region backup S3 bucket ARN"
  value       = aws_s3_bucket.backups_dr.arn
}

output "backup_vault_arn" {
  description = "AWS Backup vault ARN"
  value       = aws_backup_vault.main.arn
}

output "backup_vault_dr_arn" {
  description = "AWS Backup vault ARN (DR region)"
  value       = aws_backup_vault.dr.arn
}

output "backup_kms_key_arn" {
  description = "KMS key ARN for backup encryption"
  value       = aws_kms_key.backup.arn
}

output "backup_plan_id" {
  description = "AWS Backup plan ID"
  value       = aws_backup_plan.daily.id
}
