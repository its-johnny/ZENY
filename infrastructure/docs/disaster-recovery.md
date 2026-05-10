# Disaster Recovery Plan

> Requirements: 73.1–73.7 — Disaster recovery procedures, RTO/RPO, IaC, quarterly testing, runbooks, on-call

## Recovery Objectives

| Metric | Target | Justification |
|--------|--------|---------------|
| **RTO** (Recovery Time Objective) | **4 hours** | Maximum acceptable downtime before full service restoration |
| **RPO** (Recovery Point Objective) | **1 hour** | Maximum acceptable data loss window |

These targets are achievable through:
- RDS continuous WAL archiving (RPO ~5 minutes for PITR)
- AWS Backup daily snapshots replicated to DR region
- Infrastructure-as-code enabling full environment recreation in <2 hours
- Pre-configured DR region networking and backup vaults

---

## Architecture Overview

```text
Primary Region: eu-west-1 (Ireland)
DR Region:      eu-central-1 (Frankfurt)

┌─────────────────────────────────────────────────────────────┐
│ eu-west-1 (Primary)                                         │
│                                                             │
│  EKS Cluster ──► RDS Primary (Multi-AZ) ──► Read Replicas  │
│       │                    │                                │
│       ▼                    ▼                                │
│  ElastiCache        AWS Backup Vault                        │
│  (Redis)            S3 Backup Bucket                        │
│                           │                                 │
└───────────────────────────┼─────────────────────────────────┘
                            │ Cross-Region Replication
                            ▼
┌─────────────────────────────────────────────────────────────┐
│ eu-central-1 (DR)                                           │
│                                                             │
│  AWS Backup Vault (DR)                                      │
│  S3 Backup Bucket (DR)                                      │
│  KMS Key (DR)                                               │
│                                                             │
│  [On-demand: EKS, RDS, Redis via Terraform]                 │
└─────────────────────────────────────────────────────────────┘
```

---

## Disaster Scenarios and Runbooks

### Scenario 1: Single Service Failure (API Pod Crash)

**Severity**: Low | **Expected RTO**: <5 minutes | **Automated**: Yes

Kubernetes handles this automatically via:
- Pod restart policies
- Horizontal Pod Autoscaler maintaining minimum replicas
- Health check probes triggering replacement

**Manual intervention only if**: All pods in CrashLoopBackOff for >5 minutes.

```bash
# Check pod status
kubectl -n zeny get pods -l app=api

# Force rolling restart
kubectl -n zeny rollout restart deployment/api

# Check events for root cause
kubectl -n zeny describe pod <pod-name>
kubectl -n zeny logs <pod-name> --previous
```

---

### Scenario 2: Database Failure (RDS Primary Down)

**Severity**: Medium | **Expected RTO**: <15 minutes | **Automated**: Partial

RDS Multi-AZ provides automatic failover to standby (~2 minutes). If automatic failover fails:

```bash
# 1. Check RDS status
aws rds describe-db-instances \
  --db-instance-identifier zeny-production-primary \
  --query 'DBInstances[0].{Status:DBInstanceStatus,AZ:AvailabilityZone,MultiAZ:MultiAZ}'

# 2. If stuck, manually trigger failover
aws rds reboot-db-instance \
  --db-instance-identifier zeny-production-primary \
  --force-failover

# 3. If primary is unrecoverable, promote a read replica
aws rds promote-read-replica \
  --db-instance-identifier zeny-production-replica-1

# 4. Update application endpoint
kubectl -n zeny set env deployment/api \
  DATABASE_URL="ecto://user:pass@zeny-production-replica-1.xxxxx.eu-west-1.rds.amazonaws.com:5432/zeny_production"

# 5. Verify application health
curl -s https://api.zeny.es/health | jq .
```

---

### Scenario 3: Redis Cluster Failure

**Severity**: Medium | **Expected RTO**: <10 minutes | **Automated**: Yes

ElastiCache with automatic failover handles replica promotion. If cluster is unresponsive:

```bash
# 1. Check cluster status
aws elasticache describe-replication-groups \
  --replication-group-id zeny-production \
  --query 'ReplicationGroups[0].{Status:Status,Nodes:NodeGroups[0].NodeGroupMembers}'

# 2. If needed, create a new cluster from backup
aws elasticache create-replication-group \
  --replication-group-id zeny-production-new \
  --replication-group-description "ZENY Redis (recovered)" \
  --snapshot-name <latest-snapshot> \
  --cache-node-type cache.r6g.large \
  --num-cache-clusters 3

# 3. Application gracefully degrades without Redis:
#    - Sessions require re-authentication
#    - Rate limiting falls back to local (less accurate)
#    - Cache misses hit database directly
```

---

### Scenario 4: Full Region Outage

**Severity**: Critical | **Expected RTO**: <4 hours | **RPO**: <1 hour

This is the worst-case scenario requiring full DR region activation.

#### Step 1: Confirm Region Outage (0–15 min)

```bash
# Check AWS Health Dashboard
aws health describe-events --region eu-west-1

# Verify from DR region
aws rds describe-db-instances \
  --db-instance-identifier zeny-production-primary \
  --region eu-west-1 2>&1 || echo "PRIMARY REGION UNREACHABLE"

# Check status page: https://health.aws.amazon.com/
```

#### Step 2: Activate DR Infrastructure (15–120 min)

```bash
# 1. Switch to DR Terraform workspace
cd infrastructure/terraform
terraform workspace select dr 2>/dev/null || terraform workspace new dr

# 2. Apply DR infrastructure
terraform apply \
  -var-file=environments/dr.tfvars \
  -var="aws_region=eu-central-1" \
  -var="dr_region=eu-west-1" \
  -auto-approve

# 3. Restore database from DR backup vault
aws backup start-restore-job \
  --recovery-point-arn "$(aws backup list-recovery-points-by-backup-vault \
    --backup-vault-name zeny-production-vault-dr \
    --region eu-central-1 \
    --query 'RecoveryPoints[?ResourceType==`RDS`] | sort_by(@, &CreationDate) | [-1].RecoveryPointArn' \
    --output text)" \
  --iam-role-arn "arn:aws:iam::ACCOUNT:role/zeny-production-aws-backup" \
  --metadata '{
    "DBInstanceIdentifier": "zeny-dr-primary",
    "DBInstanceClass": "db.r6g.large",
    "DBSubnetGroupName": "zeny-dr-subnet-group",
    "VpcSecurityGroupIds": "sg-DR-SECURITY-GROUP",
    "MultiAZ": "true"
  }' \
  --region eu-central-1
```

#### Step 3: Deploy Application (120–180 min)

```bash
# 1. Configure kubectl for DR EKS cluster
aws eks update-kubeconfig \
  --name zeny-dr \
  --region eu-central-1

# 2. Deploy application manifests
kubectl apply -f infrastructure/k8s/

# 3. Update secrets for DR endpoints
kubectl -n zeny create secret generic api-env \
  --from-literal=DATABASE_URL="ecto://..." \
  --from-literal=REDIS_URL="redis://..." \
  --dry-run=client -o yaml | kubectl apply -f -

# 4. Verify deployment
kubectl -n zeny get pods
kubectl -n zeny rollout status deployment/api
```

#### Step 4: DNS Failover (180–210 min)

```bash
# Update Route 53 to point to DR region
aws route53 change-resource-record-sets \
  --hosted-zone-id ZONE_ID \
  --change-batch '{
    "Changes": [{
      "Action": "UPSERT",
      "ResourceRecordSet": {
        "Name": "api.zeny.es",
        "Type": "A",
        "AliasTarget": {
          "HostedZoneId": "DR_ALB_ZONE_ID",
          "DNSName": "DR_ALB_DNS_NAME",
          "EvaluateTargetHealth": true
        }
      }
    }]
  }'
```

#### Step 5: Verify and Monitor (210–240 min)

```bash
# Health checks
curl -s https://api.zeny.es/health | jq .

# Run smoke tests
./infrastructure/scripts/smoke-test.sh --environment dr

# Monitor error rates
# Check Grafana/CloudWatch dashboards
```

---

### Scenario 5: Data Corruption / Accidental Deletion

**Severity**: High | **Expected RTO**: <1 hour | **RPO**: ~5 minutes

```bash
# 1. Identify the time of corruption
# Check audit logs, application logs, or user reports

# 2. Perform point-in-time recovery
# See backup-restoration.md, Procedure 1

# 3. If only specific tables affected, use selective restore:
#    - Restore full backup to temporary instance
#    - Export affected tables
#    - Import into production

# Example: Recover tickets table
pg_dump -h RESTORED_HOST -U zeny_admin -d zeny_production \
  --table=tickets --data-only > tickets_recovery.sql

psql -h PRODUCTION_HOST -U zeny_admin -d zeny_production \
  -c "BEGIN; DELETE FROM tickets WHERE created_at > 'CORRUPTION_TIME'; COMMIT;"

psql -h PRODUCTION_HOST -U zeny_admin -d zeny_production < tickets_recovery.sql
```

---

### Scenario 6: Security Breach / Compromised Credentials

**Severity**: Critical | **Expected RTO**: <2 hours

```bash
# 1. Rotate all secrets immediately
aws secretsmanager rotate-secret \
  --secret-id zeny/production/database \
  --region eu-west-1

aws secretsmanager rotate-secret \
  --secret-id zeny/production/api-keys \
  --region eu-west-1

# 2. Invalidate all active sessions
kubectl -n zeny exec deployment/api -- \
  bin/api rpc "Zeny.Auth.SessionManager.invalidate_all()"

# 3. Rotate JWT signing keys
# Update RSA key pair in Secrets Manager, restart API pods

# 4. Review audit logs for unauthorized access
psql -h PRODUCTION_HOST -U zeny_admin -d zeny_production \
  -c "SELECT * FROM audit_logs WHERE created_at > 'BREACH_TIME' ORDER BY created_at DESC LIMIT 100;"

# 5. If data exfiltration suspected, engage incident response team
```

---

## Infrastructure-as-Code

All ZENY infrastructure is defined in Terraform, enabling rapid recreation:

```text
infrastructure/terraform/
├── main.tf              # Root module composing all services
├── variables.tf         # Configurable parameters
├── outputs.tf           # Exported values
├── environments/
│   ├── production.tfvars
│   ├── staging.tfvars
│   └── dr.tfvars        # DR region overrides
└── modules/
    ├── vpc/             # Networking
    ├── eks/             # Kubernetes cluster
    ├── rds/             # PostgreSQL (Multi-AZ + replicas)
    ├── elasticache/     # Redis cluster
    ├── s3-cdn/          # File storage + CDN
    ├── monitoring/      # CloudWatch, alarms, SNS
    ├── secrets/         # Secrets Manager + rotation
    └── backup/          # Backup vaults, S3 replication, plans
```

### Full Environment Recreation

```bash
# From scratch (new region or account):
cd infrastructure/terraform
terraform init
terraform apply -var-file=environments/production.tfvars

# Estimated time: 20–40 minutes for infrastructure
# Additional 15–30 minutes for database restore
# Additional 10–15 minutes for application deployment
```

---

## Quarterly DR Testing

### Schedule

DR tests run quarterly on the **second Wednesday of January, April, July, October**.

### Test Procedure

1. **Announce**: Notify team 1 week before scheduled test
2. **Prepare**: Verify DR region backup vault has recent recovery points
3. **Execute**: Run full Scenario 4 (region failover) against staging environment
4. **Validate**: Confirm application serves traffic from DR region
5. **Document**: Record findings, timing, and issues in DR test report
6. **Cleanup**: Tear down DR staging resources
7. **Improve**: Update runbooks based on findings

### Test Checklist

- [ ] DR backup vault contains recovery points <1 hour old
- [ ] Terraform apply succeeds in DR region
- [ ] Database restores within 45 minutes
- [ ] Application deploys and passes health checks
- [ ] DNS failover completes within 5 minutes
- [ ] End-to-end smoke tests pass
- [ ] Total time is within 4-hour RTO
- [ ] Findings documented and runbooks updated

### Quarterly Test Script

```bash
# Run the quarterly DR drill (staging only)
./infrastructure/scripts/dr-drill.sh --environment staging --region eu-central-1
```

---

## On-Call Personnel

### Rotation Schedule

| Role | Primary | Secondary | Escalation Time |
|------|---------|-----------|-----------------|
| **Incident Commander** | Engineering Lead (rotating weekly) | CTO | Immediate |
| **Platform On-Call** | DevOps Engineer (rotating weekly) | Platform Team | 15 minutes |
| **Database On-Call** | DBA (rotating weekly) | Senior Backend Engineer | 30 minutes |
| **Application On-Call** | Backend Engineer (rotating weekly) | Frontend Lead | 30 minutes |

### Escalation Path

```text
Alert fires (PagerDuty/CloudWatch)
    │
    ▼ (0 min)
Platform On-Call acknowledges
    │
    ▼ (15 min - no ack)
Secondary Platform On-Call paged
    │
    ▼ (30 min - unresolved)
Incident Commander engaged
    │
    ▼ (60 min - critical/unresolved)
CTO + full engineering team
```

### Contact Methods

- **PagerDuty**: Primary alerting (integrates with CloudWatch, Grafana)
- **Slack**: #incident-response channel for coordination
- **Phone tree**: For region-wide outages affecting cloud communication

---

## Communication Plan

### Internal Communication

| Severity | Channel | Frequency |
|----------|---------|-----------|
| Low (single pod) | Slack #ops | Once when resolved |
| Medium (service degraded) | Slack #incident-response | Every 30 min |
| High (partial outage) | Slack + PagerDuty | Every 15 min |
| Critical (full outage) | All channels + phone | Every 10 min |

### External Communication

- **Status page**: Update within 15 minutes of confirmed incident
- **Customer notification**: Email for incidents >30 minutes
- **Post-mortem**: Published within 48 hours of resolution

---

## Recovery Validation

After any disaster recovery action, validate:

1. **Health endpoints**: `GET /health` returns 200 on all services
2. **Authentication**: Users can log in and obtain tokens
3. **Core flows**: Event listing, ticket purchase, ticket validation
4. **Data consistency**: Row counts match pre-incident baselines
5. **Performance**: Response times within SLA (<300ms p99)
6. **Monitoring**: Alerts and dashboards operational

```bash
# Automated smoke test
./infrastructure/scripts/smoke-test.sh --environment production

# Manual verification checklist
curl -s https://api.zeny.es/health | jq .status
curl -s https://api.zeny.es/graphql -X POST \
  -H "Content-Type: application/json" \
  -d '{"query":"{ __typename }"}' | jq .
```

---

## Document Maintenance

- **Review frequency**: Monthly (with backup restoration test)
- **Update triggers**: Infrastructure changes, new services, personnel changes
- **Owner**: Platform/DevOps team
- **Approval**: Engineering Lead

*Last updated: Auto-generated with infrastructure. Review after each quarterly DR test.*
