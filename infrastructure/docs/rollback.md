# ZENY Rollback Procedures

Requirements: 51.6 — Manual approval for production deployment (includes rollback capability)

## Overview

This document defines rollback procedures for the ZENY platform. All rollbacks
must complete within **15 minutes** from decision to full traffic restoration.

## Quick Reference

| Action | Command | Time |
|--------|---------|------|
| Rollback API | `kubectl rollout undo deployment/zeny-api -n zeny` | ~2 min |
| Rollback Web | `kubectl rollout undo deployment/zeny-web -n zeny` | ~1 min |
| Rollback Backoffice | `kubectl rollout undo deployment/zeny-backoffice -n zeny` | ~1 min |
| Rollback all services | `bash infrastructure/scripts/rollback.sh --all` | ~5 min |
| Rollback DB migration | See [Database Rollback](#database-rollback) | ~10 min |

## Decision Criteria

Initiate rollback when any of the following occur:

1. Smoke tests fail after production deployment
2. Error rate exceeds 5% (monitored via CloudWatch/Prometheus)
3. P99 latency exceeds 500ms for more than 2 minutes
4. Critical functionality is broken (ticket validation, payments)
5. Security vulnerability discovered in deployed version

## Rollback Procedures

### 1. Application Rollback (Kubernetes)

Kubernetes maintains deployment history. Rolling back reverts to the previous
ReplicaSet without rebuilding images.

#### Single Service Rollback

```bash
# Check rollout history
kubectl rollout history deployment/zeny-api -n zeny

# Rollback to previous version
kubectl rollout undo deployment/zeny-api -n zeny

# Rollback to specific revision
kubectl rollout undo deployment/zeny-api -n zeny --to-revision=3

# Verify rollback completed
kubectl rollout status deployment/zeny-api -n zeny --timeout=120s

# Confirm pods are healthy
kubectl get pods -l app=zeny-api -n zeny
```

#### Full Platform Rollback

```bash
# Rollback all services simultaneously
bash infrastructure/scripts/rollback.sh --all

# Or use the script with specific services
bash infrastructure/scripts/rollback.sh --services api,web,backoffice
```

### 2. Blue-Green Rollback (Production API)

If the blue-green deployment is in progress or recently completed:

```bash
# Switch traffic back to blue (previous stable version)
kubectl patch service zeny-api -n zeny \
  -p '{"spec":{"selector":{"app":"zeny-api"}}}'

# Verify traffic is flowing to blue
kubectl get endpoints zeny-api -n zeny

# Scale down green if needed
kubectl scale deployment/zeny-api-green -n zeny --replicas=0
```

**Time estimate:** Under 30 seconds for traffic switch.

### 3. Database Rollback

Database rollbacks are more complex and depend on migration type.

#### Reversible Migrations

If the migration has a `down/0` function:

```bash
# Run rollback in a one-off pod
kubectl run migration-rollback \
  --namespace=zeny \
  --image=<ECR_REGISTRY>/zeny-api:<PREVIOUS_SHA> \
  --restart=Never \
  --env="DATABASE_URL=<DATABASE_URL>" \
  --command -- /app/bin/zeny eval "Zeny.Release.rollback(Zeny.Repo, <VERSION>)"

# Monitor the rollback
kubectl logs -f migration-rollback -n zeny

# Clean up
kubectl delete pod migration-rollback -n zeny
```

#### Irreversible Migrations

For destructive migrations (column drops, table deletes):

1. **Do NOT run `rollback`** — it may fail or cause data loss
2. Restore from the pre-deployment database snapshot
3. Point the application at the restored database
4. Verify data integrity

```bash
# List available RDS snapshots
aws rds describe-db-snapshots \
  --db-instance-identifier zeny-production \
  --query 'DBSnapshots[*].[DBSnapshotIdentifier,SnapshotCreateTime]' \
  --output table

# Restore from snapshot (creates new instance)
aws rds restore-db-instance-from-db-snapshot \
  --db-instance-identifier zeny-production-rollback \
  --db-snapshot-identifier <SNAPSHOT_ID> \
  --db-instance-class db.r6g.large

# Update application to use new endpoint
# (update secrets or configmap with new DATABASE_URL)
```

**Time estimate:** 10-15 minutes for RDS restore.

### 4. Emergency Rollback

For critical incidents requiring immediate action:

```bash
# 1. Immediately rollback all deployments
kubectl rollout undo deployment/zeny-api -n zeny &
kubectl rollout undo deployment/zeny-web -n zeny &
kubectl rollout undo deployment/zeny-backoffice -n zeny &
wait

# 2. Verify all rollbacks completed
kubectl rollout status deployment/zeny-api -n zeny --timeout=120s
kubectl rollout status deployment/zeny-web -n zeny --timeout=120s
kubectl rollout status deployment/zeny-backoffice -n zeny --timeout=120s

# 3. Check health
curl -sf https://api.zeny.io/health | jq .
```

## Staging Rollback Testing

Rollback procedures are tested in staging before each production release:

```bash
# Deploy current version to staging
# Then trigger rollback
bash infrastructure/scripts/rollback.sh \
  --environment staging \
  --verify

# The script will:
# 1. Record current deployment state
# 2. Execute rollback
# 3. Run smoke tests against rolled-back version
# 4. Report timing (must be < 15 minutes)
```

## Post-Rollback Checklist

After any rollback, complete these steps:

- [ ] Verify all services are healthy (`/health` endpoints return 200)
- [ ] Check error rates have returned to baseline
- [ ] Verify no data corruption occurred
- [ ] Notify the team in #incidents channel
- [ ] Create incident report if production was affected
- [ ] Identify root cause before re-deploying
- [ ] Update deployment notes with failure reason

## Rollback History

Track rollbacks in the deployment log:

| Date | Service | From | To | Reason | Duration |
|------|---------|------|----|--------|----------|
| — | — | — | — | — | — |

## Contacts

| Role | Contact |
|------|---------|
| On-call engineer | PagerDuty rotation |
| Platform lead | #platform-team Slack |
| Database admin | #data-team Slack |

## Related Documents

- [Disaster Recovery](./disaster-recovery.md)
- [Backup and Restoration](./backup-restoration.md)
- [Secrets Management](./secrets-management.md)
