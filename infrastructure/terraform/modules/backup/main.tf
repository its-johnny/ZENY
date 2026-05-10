# Backup Module — Automated database and application backups
# Requirements: 54.1, 54.2, 54.3, 54.4, 54.5
#
# Architecture:
# - RDS automated backups with 30-day retention (handled by RDS module)
# - S3 backup bucket for logical dumps and application data
# - Cross-region replication to geographically separate location
# - KMS encryption at rest for all backup data
# - Lifecycle policies for weekly backup retention (90 days)
# - AWS Backup vault for centralized backup management

# -----------------------------------------------------------------------------
# KMS Key for backup encryption (primary region)
# -----------------------------------------------------------------------------
resource "aws_kms_key" "backup" {
  description             = "Backup encryption key for ${var.project_name}-${var.environment}"
  deletion_window_in_days = 30
  enable_key_rotation     = true

  tags = {
    Name = "${var.project_name}-${var.environment}-backup-key"
  }
}

resource "aws_kms_alias" "backup" {
  name          = "alias/${var.project_name}-${var.environment}-backup"
  target_key_id = aws_kms_key.backup.key_id
}

# KMS Key in DR region for cross-region replication
resource "aws_kms_key" "backup_dr" {
  provider = aws.dr_region

  description             = "Backup encryption key (DR) for ${var.project_name}-${var.environment}"
  deletion_window_in_days = 30
  enable_key_rotation     = true

  tags = {
    Name = "${var.project_name}-${var.environment}-backup-key-dr"
  }
}

resource "aws_kms_alias" "backup_dr" {
  provider = aws.dr_region

  name          = "alias/${var.project_name}-${var.environment}-backup-dr"
  target_key_id = aws_kms_key.backup_dr.key_id
}

# -----------------------------------------------------------------------------
# Primary Backup S3 Bucket
# -----------------------------------------------------------------------------
resource "aws_s3_bucket" "backups" {
  bucket = "${var.project_name}-backups-${var.environment}"

  tags = {
    Name    = "${var.project_name}-backups-${var.environment}"
    Purpose = "database-backups"
  }
}

resource "aws_s3_bucket_versioning" "backups" {
  bucket = aws_s3_bucket.backups.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "backups" {
  bucket = aws_s3_bucket.backups.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"
      kms_master_key_id = aws_kms_key.backup.arn
    }
    bucket_key_enabled = true
  }
}

resource "aws_s3_bucket_public_access_block" "backups" {
  bucket = aws_s3_bucket.backups.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_lifecycle_configuration" "backups" {
  bucket = aws_s3_bucket.backups.id

  # Daily backups: retain for 30 days
  rule {
    id     = "daily-backup-retention"
    status = "Enabled"

    filter {
      prefix = "daily/"
    }

    expiration {
      days = 30
    }

    noncurrent_version_expiration {
      noncurrent_days = 7
    }
  }

  # Weekly backups: retain for 90 days
  rule {
    id     = "weekly-backup-retention"
    status = "Enabled"

    filter {
      prefix = "weekly/"
    }

    expiration {
      days = 90
    }

    # Move to cheaper storage after 30 days
    transition {
      days          = 30
      storage_class = "STANDARD_IA"
    }

    noncurrent_version_expiration {
      noncurrent_days = 14
    }
  }

  # Abort incomplete multipart uploads
  rule {
    id     = "abort-incomplete-multipart"
    status = "Enabled"

    abort_incomplete_multipart_upload {
      days_after_initiation = 3
    }
  }
}

# -----------------------------------------------------------------------------
# DR Region Backup Bucket (Cross-Region Replication Target)
# Requirement 54.4: Store backups in geographically separate location
# -----------------------------------------------------------------------------
resource "aws_s3_bucket" "backups_dr" {
  provider = aws.dr_region

  bucket = "${var.project_name}-backups-${var.environment}-dr"

  tags = {
    Name    = "${var.project_name}-backups-${var.environment}-dr"
    Purpose = "database-backups-dr"
  }
}

resource "aws_s3_bucket_versioning" "backups_dr" {
  provider = aws.dr_region

  bucket = aws_s3_bucket.backups_dr.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "backups_dr" {
  provider = aws.dr_region

  bucket = aws_s3_bucket.backups_dr.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"
      kms_master_key_id = aws_kms_key.backup_dr.arn
    }
    bucket_key_enabled = true
  }
}

resource "aws_s3_bucket_public_access_block" "backups_dr" {
  provider = aws.dr_region

  bucket = aws_s3_bucket.backups_dr.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_lifecycle_configuration" "backups_dr" {
  provider = aws.dr_region

  bucket = aws_s3_bucket.backups_dr.id

  # Mirror primary retention policies
  rule {
    id     = "daily-backup-retention"
    status = "Enabled"

    filter {
      prefix = "daily/"
    }

    expiration {
      days = 30
    }
  }

  rule {
    id     = "weekly-backup-retention"
    status = "Enabled"

    filter {
      prefix = "weekly/"
    }

    expiration {
      days = 90
    }

    transition {
      days          = 30
      storage_class = "STANDARD_IA"
    }
  }
}

# -----------------------------------------------------------------------------
# S3 Cross-Region Replication
# Requirement 54.4: Geographic separation
# -----------------------------------------------------------------------------
resource "aws_iam_role" "replication" {
  name = "${var.project_name}-${var.environment}-backup-replication"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = "sts:AssumeRole"
      Effect = "Allow"
      Principal = {
        Service = "s3.amazonaws.com"
      }
    }]
  })
}

resource "aws_iam_role_policy" "replication" {
  name = "${var.project_name}-${var.environment}-backup-replication"
  role = aws_iam_role.replication.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = [
          "s3:GetReplicationConfiguration",
          "s3:ListBucket"
        ]
        Effect   = "Allow"
        Resource = aws_s3_bucket.backups.arn
      },
      {
        Action = [
          "s3:GetObjectVersionForReplication",
          "s3:GetObjectVersionAcl",
          "s3:GetObjectVersionTagging"
        ]
        Effect   = "Allow"
        Resource = "${aws_s3_bucket.backups.arn}/*"
      },
      {
        Action = [
          "s3:ReplicateObject",
          "s3:ReplicateDelete",
          "s3:ReplicateTags"
        ]
        Effect   = "Allow"
        Resource = "${aws_s3_bucket.backups_dr.arn}/*"
      },
      {
        Action = [
          "kms:Decrypt"
        ]
        Effect   = "Allow"
        Resource = aws_kms_key.backup.arn
      },
      {
        Action = [
          "kms:Encrypt"
        ]
        Effect   = "Allow"
        Resource = aws_kms_key.backup_dr.arn
      }
    ]
  })
}

resource "aws_s3_bucket_replication_configuration" "backups" {
  depends_on = [aws_s3_bucket_versioning.backups]

  role   = aws_iam_role.replication.arn
  bucket = aws_s3_bucket.backups.id

  rule {
    id     = "replicate-all-backups"
    status = "Enabled"

    source_selection_criteria {
      sse_kms_encrypted_objects {
        status = "Enabled"
      }
    }

    destination {
      bucket        = aws_s3_bucket.backups_dr.arn
      storage_class = "STANDARD_IA"

      encryption_configuration {
        replica_kms_key_id = aws_kms_key.backup_dr.arn
      }
    }
  }
}

# -----------------------------------------------------------------------------
# AWS Backup Vault and Plan
# Centralized backup management for RDS
# Requirements: 54.1, 54.2, 54.3
# -----------------------------------------------------------------------------
resource "aws_backup_vault" "main" {
  name        = "${var.project_name}-${var.environment}-vault"
  kms_key_arn = aws_kms_key.backup.arn

  tags = {
    Name = "${var.project_name}-${var.environment}-vault"
  }
}

resource "aws_backup_vault" "dr" {
  provider = aws.dr_region

  name        = "${var.project_name}-${var.environment}-vault-dr"
  kms_key_arn = aws_kms_key.backup_dr.arn

  tags = {
    Name = "${var.project_name}-${var.environment}-vault-dr"
  }
}

resource "aws_backup_plan" "daily" {
  name = "${var.project_name}-${var.environment}-daily-backup"

  # Daily backup at 02:00 UTC
  rule {
    rule_name         = "daily-backup"
    target_vault_name = aws_backup_vault.main.name
    schedule          = "cron(0 2 * * ? *)"
    start_window      = 60  # minutes
    completion_window = 180 # minutes

    lifecycle {
      delete_after = 30 # days — Requirement 54.2
    }

    # Copy to DR region — Requirement 54.4
    copy_action {
      destination_vault_arn = aws_backup_vault.dr.arn

      lifecycle {
        delete_after = 30
      }
    }
  }

  # Weekly backup (Sundays at 01:00 UTC)
  rule {
    rule_name         = "weekly-backup"
    target_vault_name = aws_backup_vault.main.name
    schedule          = "cron(0 1 ? * 1 *)"
    start_window      = 60
    completion_window = 360

    lifecycle {
      cold_storage_after = 30 # Move to cold storage after 30 days
      delete_after       = 90 # days — Requirement 54.3
    }

    # Copy to DR region
    copy_action {
      destination_vault_arn = aws_backup_vault.dr.arn

      lifecycle {
        cold_storage_after = 30
        delete_after       = 90
      }
    }
  }

  tags = {
    Name = "${var.project_name}-${var.environment}-daily-backup"
  }
}

# IAM Role for AWS Backup
resource "aws_iam_role" "backup" {
  name = "${var.project_name}-${var.environment}-aws-backup"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = "sts:AssumeRole"
      Effect = "Allow"
      Principal = {
        Service = "backup.amazonaws.com"
      }
    }]
  })
}

resource "aws_iam_role_policy_attachment" "backup" {
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSBackupServiceRolePolicyForBackup"
  role       = aws_iam_role.backup.name
}

resource "aws_iam_role_policy_attachment" "backup_restore" {
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSBackupServiceRolePolicyForRestores"
  role       = aws_iam_role.backup.name
}

# Backup selection — target the RDS instance
resource "aws_backup_selection" "rds" {
  name         = "${var.project_name}-${var.environment}-rds-backup"
  plan_id      = aws_backup_plan.daily.id
  iam_role_arn = aws_iam_role.backup.arn

  resources = [var.rds_instance_arn]
}
