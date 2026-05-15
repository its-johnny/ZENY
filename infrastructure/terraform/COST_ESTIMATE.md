# ZENY Infrastructure — Estimated Monthly Cost

> **Disclaimer:** These are estimates based on AWS eu-west-1 (Ireland) on-demand pricing
> as of Q1 2024. Actual costs depend on usage patterns, data transfer, reserved instance
> commitments, and savings plans. Use the [AWS Pricing Calculator](https://calculator.aws/)
> for precise quotes.

## Production Environment

| Service | Configuration | Est. Monthly Cost |
|---------|--------------|-------------------|
| **EKS Control Plane** | 1 cluster | $73 |
| **EKS Nodes (EC2)** | 3× t3.large (on-demand) | $180 |
| **RDS PostgreSQL** | 1× db.r6g.large Multi-AZ + 2 read replicas | $920 |
| **RDS Storage** | 100 GB gp3 (primary + replicas) | $70 |
| **RDS Backups** | 30-day retention, ~100 GB | $25 |
| **ElastiCache Redis** | 3× cache.r6g.large (replication group) | $540 |
| **S3** | ~50 GB uploads + requests | $5 |
| **CloudFront** | ~500 GB transfer/month | $50 |
| **Secrets Manager** | 10 secrets + 1 rotation Lambda | $15 |
| **KMS** | 3 CMKs + API calls | $10 |
| **CloudWatch Logs** | ~50 GB ingestion, 90-day retention | $75 |
| **CloudWatch Alarms** | ~15 alarms | $5 |
| **SNS** | Alert notifications | $1 |
| **AWS Backup** | Vault + cross-region replication | $30 |
| **NAT Gateway** | 3 AZs × $32 + data processing | $130 |
| **Data Transfer** | ~200 GB outbound | $18 |
| **Route 53** | Hosted zone + queries | $5 |
| | | |
| **Total (Production)** | | **~$2,152/month** |

### Notes — Production

- EKS nodes scale 2–10; estimate assumes 3 steady-state nodes.
- RDS cost dominates; consider Reserved Instances (1-year RI saves ~35%).
- NAT Gateway costs can be reduced with VPC endpoints for AWS services.
- Data transfer is highly variable during ticket drops (50k concurrent users).
- CloudFront costs scale with CDN traffic; estimate assumes moderate usage.

---

## Staging / Demo Environment

| Service | Configuration | Est. Monthly Cost |
|---------|--------------|-------------------|
| **EKS Control Plane** | 1 cluster | $73 |
| **EKS Nodes (EC2)** | 2× t3.medium (on-demand) | $60 |
| **RDS PostgreSQL** | 1× db.t4g.medium, single-AZ, no replicas | $55 |
| **RDS Storage** | 20 GB gp3 | $5 |
| **ElastiCache Redis** | 1× cache.t4g.medium (single node) | $45 |
| **S3** | ~5 GB uploads | $1 |
| **CloudFront** | ~10 GB transfer/month | $2 |
| **Secrets Manager** | 10 secrets (no rotation) | $10 |
| **KMS** | 3 CMKs | $5 |
| **CloudWatch Logs** | ~5 GB ingestion, 30-day retention | $10 |
| **NAT Gateway** | 1 AZ | $45 |
| **Data Transfer** | ~20 GB outbound | $2 |
| | | |
| **Total (Staging)** | | **~$313/month** |

### Notes — Staging

- Single-AZ RDS and single Redis node are acceptable for non-production.
- EKS control plane is the same cost regardless of environment ($73 fixed).
- Consider shutting down staging outside business hours to save ~50%.
- No cross-region backup replication in staging.

---

## Cost Optimization Opportunities

1. **Reserved Instances / Savings Plans** — 1-year RI on RDS and EC2 saves 30–40%.
2. **Spot Instances** — EKS node group can use spot for non-critical workloads.
3. **VPC Endpoints** — Reduce NAT Gateway data processing for S3, ECR, Secrets Manager.
4. **Right-sizing** — Monitor actual CPU/memory usage and downsize if over-provisioned.
5. **S3 Intelligent-Tiering** — For infrequently accessed uploads.
6. **Scheduled scaling** — Scale EKS nodes down during off-peak hours.
7. **Graviton instances** — Already using r6g/t4g (ARM); verify application compatibility.

---

*Last updated: 2024-12-19*
