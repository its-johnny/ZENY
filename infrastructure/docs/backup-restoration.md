# Backup Restoration Runbook

> Requirements: 54.6, 54.7 — Monthly backup restoration testing and documented recovery procedures

## Overview

ZENY uses a multi-layer backup strategy for the PostgreSQL database:

| Layer | Method | Frequency | Retention | Location |
|-------|--------|-----------|-----------|----------|
| RDS Automated | Continuous (WAL) | Continuous | 30 days | Primary region (eu-west-1) |
| AWS Backup Daily | Snapshot | Daily 02:00 UTC | 30 days | Primary + DR region |
| AWS Backup Weekly | Snapshot | Sunday 01:00 UTC | 90 days | Primary + DR region (cold after 30d) |
| S3 Logical Dumps | pg_dump | Daily 03:30 UTC | 30 days daily / 90 days weekly | Primary + DR (cross-region replication) |

All backups are encrypted at rest with KMS (key: `alias/zeny-production-backup`).

---

## Restoration Procedures

### Procedure 1: Point-in-Time Recovery (PITR)

Use when: data corruption, accidental deletion, or need to recover to a specific moment.

**RPO**: Up to 5 minutes (RDS continuous WAL archiving)
**RTO**: 15–45 minutes depending on database size

```bash
# 1. Identify the target restore time (UTC)
RESTORE_TIME="2024-03-15T14:30:00Z"

# 2. Restore to a new instance
aws rds restore-db-instance-to-point-in-time \
  --source-db-instance-identifier zeny-production-primary \
  --target-db-instance-identifier zeny-production-restored \
  --restore-time "$RESTORE_TIME" \
  --db-instance-class db.r6g.large \
  --db-subnet-group-name zeny-production-subnet-group \
  --vpc-security-group-ids sg-XXXXXXXX \
  --multi-az \
  --region eu-west-1

# 3. Wait for instance to become available
aws rds wait db-instance-available \
  --db-instance-identifier zeny-production-restored \
  --region eu-west-1

# 4. Verify data integrity (see Verification section below)

# 5. Update application to point to restored instance
# Option A: Rename instances (causes brief downtime)
aws rds modify-db-instance \
  --db-instance-identifier zeny-production-primary \
  --new-db-instance-identifier zeny-production-old \
  --apply-immediately

aws rds modify-db-instance \
  --db-instance-identifier zeny-production-restored \
  --new-db-instance-identifier zeny-production-primary \
  --apply-immediately

# Option B: Update Kubernetes secret with new endpoint
kubectl -n zeny set env deployment/api DATABASE_URL="ecto://..."
```

### Procedure 2: Restore from AWS Backup Snapshot

Use when: PITR window has passed or need to restore from a specific daily/weekly backup.

**RPO**: Up to 24 hours (daily) or 7 days (weekly)
**RTO**: 30–60 minutes

```bash
# 1. List available recovery points
aws backup list-recovery-points-by-backup-vault \
  --backup-vault-name zeny-production-vault \
  --region eu-west-1 \
  --query 'RecoveryPoints[?ResourceType==`RDS`].{Time:CreationDate,ARN:RecoveryPointArn,Status:Status}' \
  --output table

# 2. Start restore job
aws backup start-restore-job \
  --recovery-point-arn "arn:aws:backup:eu-west-1:ACCOUNT:recovery-point:XXXXX" \
  --iam-role-arn "arn:aws:iam::ACCOUNT:role/zeny-production-aws-backup" \
  --metadata '{
    "DBInstanceIdentifier": "zeny-production-restored",
    "DBInstanceClass": "db.r6g.large",
    "DBSubnetGroupName": "zeny-production-subnet-group",
    "VpcSecurityGroupIds": "sg-XXXXXXXX",
    "MultiAZ": "true"
  }' \
  --region eu-west-1

# 3. Monitor restore job
aws backup describe-restore-job \
  --restore-job-id "RESTORE_JOB_ID" \
  --region eu-west-1
```

### Procedure 3: Restore from DR Region

Use when: primary region (eu-west-1) is unavailable.

```bash
# 1. List recovery points in DR vault
aws backup list-recovery-points-by-backup-vault \
  --backup-vault-name zeny-production-vault-dr \
  --region eu-central-1 \
  --query 'RecoveryPoints[?ResourceType==`RDS`]' \
  --output table

# 2. Restore in DR region
aws backup start-restore-job \
  --recovery-point-arn "arn:aws:backup:eu-central-1:ACCOUNT:recovery-point:XXXXX" \
  --iam-role-arn "arn:aws:iam::ACCOUNT:role/zeny-production-aws-backup" \
  --metadata '{
    "DBInstanceIdentifier": "zeny-dr-primary",
    "DBInstanceClass": "db.r6g.large",
    "DBSubnetGroupName": "zeny-dr-subnet-group",
    "VpcSecurityGroupIds": "sg-YYYYYYYY"
  }' \
  --region eu-central-1

# 3. Deploy application stack in DR region (see disaster-recovery.md)
```

### Procedure 4: Restore from S3 Logical Dump

Use when: need selective table recovery or cross-version migration.

```bash
# 1. Download the backup from S3
aws s3 cp s3://zeny-backups-production/daily/2024-03-15/zeny_production.sql.gz ./

# 2. Decompress
gunzip zeny_production.sql.gz

# 3. Restore to target database
psql -h TARGET_HOST -U zeny_admin -d zeny_production < zeny_production.sql

# For selective table restore:
pg_restore -h TARGET_HOST -U zeny_admin -d zeny_production \
  --table=tickets --table=ticket_validations \
  zeny_production.dump
```

---

## Data Integrity Verification

After any restoration, run these checks:

```bash
# Run the automated verification script
./infrastructure/scripts/backup-restore-test.sh --environment production --keep-instance

# Manual checks:
psql -h RESTORED_HOST -U zeny_admin -d zeny_production <<'SQL'
  -- Row counts for critical tables
  SELECT 'users' as tbl, COUNT(*) FROM users
  UNION ALL SELECT 'companies', COUNT(*) FROM companies
  UNION ALL SELECT 'events', COUNT(*) FROM events
  UNION ALL SELECT 'tickets', COUNT(*) FROM tickets
  UNION ALL SELECT 'audit_logs', COUNT(*) FROM audit_logs;

  -- Schema migration consistency
  SELECT COUNT(*) as migrations FROM schema_migrations;

  -- Check for orphaned records
  SELECT COUNT(*) as orphaned_tickets
  FROM tickets t
  LEFT JOIN events e ON t.event_id = e.id
  WHERE e.id IS NULL;

  -- Database size
  SELECT pg_size_pretty(pg_database_size(current_database()));
SQL
```

### Verification Checklist

- [ ] Instance is accessible and accepting connections
- [ ] All expected tables exist in the public schema
- [ ] Row counts are within expected ranges (compare with monitoring dashboards)
- [ ] No orphaned foreign key references
- [ ] Schema migrations count matches production
- [ ] Application can connect and serve basic queries
- [ ] Read replicas can be created from restored instance

---

## Monthly Test Schedule

Backup restoration tests run automatically on the **first Monday of each month** via AWS Systems Manager:

```
Schedule: cron(0 6 ? * 2#1 *)  # First Monday, 06:00 UTC
```

### Test Process

1. Script restores latest backup to a temporary `db.t3.medium` instance
2. Runs integrity checks against restored data
3. Reports results to CloudWatch metric `ZENY/BackupRestore/RestoreTestResult`
4. Sends notification to on-call SNS topic
5. Deletes temporary instance

### Reviewing Test Results

```bash
# Check CloudWatch for recent test results
aws cloudwatch get-metric-statistics \
  --namespace "ZENY/BackupRestore" \
  --metric-name "RestoreTestResult" \
  --start-time "$(date -d '30 days ago' --iso-8601)" \
  --end-time "$(date --iso-8601)" \
  --period 86400 \
  --statistics Maximum \
  --dimensions Name=Environment,Value=production

# Check logs
aws logs filter-log-events \
  --log-group-name "/zeny/production/backup-restore-test" \
  --start-time "$(date -d '7 days ago' +%s)000"
```

---

## Troubleshooting

| Issue | Cause | Resolution |
|-------|-------|------------|
| Restore fails with "insufficient storage" | Target instance class too small | Use larger instance class or increase storage |
| Cannot connect to restored instance | Security group mismatch | Verify VPC security group allows inbound from test runner |
| Missing recent data | PITR window exceeded | Use AWS Backup snapshot instead |
| Schema mismatch | Backup predates migration | Run pending migrations on restored instance |
| KMS decrypt error | Key policy doesn't allow restore role | Update KMS key policy to include backup IAM role |

---

## Contacts

| Role | Contact | Escalation |
|------|---------|------------|
| Primary On-Call | DevOps team (PagerDuty) | 15 min response |
| Database Admin | DBA team | 30 min response |
| Engineering Lead | Platform team lead | 1 hour response |

---

*Last updated: Auto-generated. Review monthly after each restoration test.*
