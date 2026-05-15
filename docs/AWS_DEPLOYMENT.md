# AWS Deployment Guide

ZENY offers two AWS deployment options depending on your needs: a lightweight single-EC2 setup for demos and a full EKS cluster for production workloads.

**Recommendation for TFG demo:** Use the Single EC2 option. It provides the full platform at a fraction of the cost and complexity.

---

## Overview

| | Single EC2 (Demo) | Full EKS (Production) |
|---|---|---|
| **Use case** | TFG demos, presentations, development | Production with >100 users |
| **Monthly cost** | ~$66 | ~$680 |
| **Setup time** | ~30 minutes | ~2 hours |
| **Complexity** | Low–Medium | High |
| **Infrastructure code** | `infrastructure/terraform/environments/ec2-demo/` | `infrastructure/terraform/` |

---

## Option 1: Single EC2 (Demo / TFG)

### Architecture

```text
┌─────────────────────────────────────────────────────────┐
│                      Internet                            │
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────┐
│              Elastic IP + Security Group                  │
│                   (ports 80, 443)                         │
└────────────────────────┬────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────┐
│                  EC2 t3.medium                            │
│  ┌───────────────────────────────────────────────────┐  │
│  │              Caddy (reverse proxy)                  │  │
│  │         Automatic HTTPS via Let's Encrypt          │  │
│  └──────┬──────────────┬──────────────┬──────────────┘  │
│         │              │              │                   │
│  ┌──────▼───┐  ┌──────▼──────┐  ┌───▼──────────┐      │
│  │   Web    │  │     API     │  │  Backoffice   │      │
│  │  :3000   │  │    :4000    │  │    :3001      │      │
│  └──────────┘  └─────────────┘  └──────────────┘      │
│                                                          │
│  Docker Compose (same as NAS deployment)                 │
└──────────────────────────┬──────────────────────────────┘
                           │ Private subnet
         ┌─────────────────┼─────────────────┐
         │                 │                 │
┌────────▼─────┐  ┌───────▼──────┐  ┌──────▼──────┐
│ RDS Postgres │  │ ElastiCache  │  │     S3      │
│ db.t3.micro  │  │cache.t3.micro│  │  (uploads)  │
│  Single-AZ   │  │  Single node │  │             │
└──────────────┘  └──────────────┘  └─────────────┘
```

### When to Use

- TFG presentations and university demos
- Development and staging environments
- Small teams (<50 concurrent users)
- Budget-constrained deployments
- Quick proof-of-concept

### Estimated Cost (eu-west-1 / Ireland)

| Component | Service | Monthly Cost |
|-----------|---------|--------------|
| Compute | EC2 t3.medium (2 vCPU, 4 GB) | ~$30 |
| Database | RDS db.t3.micro (2 vCPU, 1 GB) | ~$15 |
| Cache | ElastiCache cache.t3.micro | ~$12 |
| Storage | S3 (5 GB uploads) | ~$5 |
| Network | Elastic IP | ~$4 |
| Monitoring | Basic CloudWatch | ~$0 |
| **Total** | | **~$66/month** |

> Costs are approximate and based on eu-west-1 on-demand pricing as of 2024. Actual costs may vary with usage.

### Pros

- Simple to deploy and manage (single instance + Docker Compose)
- Affordable (~$66/month)
- Same Docker Compose setup as NAS deployment — easy to test locally first
- Managed database (RDS) with automated backups
- Managed cache (ElastiCache) — no Redis maintenance
- Automatic HTTPS via Caddy + Let's Encrypt
- Easy teardown — destroy everything with one command

### Cons

- No high availability — single point of failure
- No auto-scaling — fixed capacity
- Limited to ~50 concurrent users comfortably
- No CDN — assets served directly from EC2
- No WAF — basic security only
- Single-AZ — outage if the AZ goes down

### Quick Setup

Refer to `infrastructure/terraform/environments/ec2-demo/README.md` for detailed instructions.

```bash
# 1. Configure AWS credentials
aws configure --profile zeny-demo

# 2. Initialize Terraform
cd infrastructure/terraform/environments/ec2-demo
terraform init

# 3. Create a terraform.tfvars with your values
cat > terraform.tfvars <<EOF
domain        = "demo.zeny.es"
ssh_key_name  = "your-key-pair"
acme_email    = "your-email@example.com"
EOF

# 4. Deploy
terraform plan
terraform apply

# 5. SSH into the instance and run deploy script
ssh -i your-key.pem ec2-user@<elastic-ip>
cd /opt/zeny && ./scripts/deploy-nas.sh

# 6. Verify
curl https://api.demo.zeny.es/health
```

---

## Option 2: Full EKS (Production)

### Architecture

```text
┌──────────────────────────────────────────────────────────────────┐
│                           Internet                                │
└───────────────────────────┬──────────────────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────────────────┐
│                    CloudFront CDN                                  │
│              (static assets, uploads)                              │
└───────────────────────────┬──────────────────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────────────────┐
│                  WAF + ALB (Application Load Balancer)             │
│              ACM certificate (managed SSL)                         │
└───────────────────────────┬──────────────────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────────────────┐
│                      EKS Cluster (K8s 1.29)                       │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  Node Group: 3–15 × t3.xlarge (auto-scaling)                │ │
│  │                                                              │ │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────────┐  │ │
│  │  │ API pods │  │ Web pods │  │Backoffice│  │Oban workers│  │ │
│  │  │ (2–10)   │  │ (2–5)    │  │ (2–3)    │  │  (2–4)    │  │ │
│  │  └──────────┘  └──────────┘  └──────────┘  └───────────┘  │ │
│  └─────────────────────────────────────────────────────────────┘ │
└───────────────────────────┬──────────────────────────────────────┘
                            │ Private subnets (3 AZs)
         ┌──────────────────┼──────────────────┐
         │                  │                  │
┌────────▼───────┐  ┌──────▼───────┐  ┌──────▼──────────┐
│ RDS PostgreSQL │  │ ElastiCache  │  │       S3        │
│ db.r6g.xlarge  │  │cache.r6g.large│  │   (uploads)    │
│  Multi-AZ      │  │  3-node      │  │ + CloudFront   │
│ + 2 read       │  │  cluster     │  │                 │
│   replicas     │  │  failover    │  │                 │
└────────────────┘  └──────────────┘  └─────────────────┘
```

### When to Use

- Production with >100 concurrent users
- High availability requirements (99.9%+ uptime)
- Auto-scaling needed for traffic spikes (ticket drops)
- Compliance requirements (audit, encryption, backups)
- Multi-region disaster recovery needed
- Team of >3 engineers managing infrastructure

### Estimated Cost (eu-west-1 / Ireland)

| Component | Service | Monthly Cost |
|-----------|---------|--------------|
| Compute | EKS control plane + 3–5 t3.xlarge nodes | ~$200 |
| Database | RDS db.r6g.xlarge Multi-AZ + 2 replicas | ~$200 |
| Cache | ElastiCache cache.r6g.large × 3 nodes | ~$150 |
| Storage | S3 + CloudFront (50 GB, 1M requests) | ~$30 |
| Network | ALB + NAT Gateways (3 AZs) | ~$50 |
| Monitoring | CloudWatch + alarms + log retention | ~$50 |
| **Total** | | **~$680/month** |

> Production costs scale with traffic. During ticket drops (50K concurrent users), auto-scaling may temporarily increase compute costs.

### Pros

- Auto-scaling (3–15 nodes based on CPU/memory)
- High availability across 3 Availability Zones
- Managed services (RDS, ElastiCache, S3) with automated backups
- CDN for global asset delivery
- WAF for DDoS and bot protection
- Full observability (CloudWatch, Prometheus, Jaeger)
- Cross-region disaster recovery
- Secrets rotation via AWS Secrets Manager
- Zero-downtime deployments with rolling updates

### Cons

- Expensive (~$680/month minimum)
- Complex to set up and maintain
- Requires Kubernetes expertise
- Overkill for demos or small teams
- Longer feedback loop for infrastructure changes

### Setup

Refer to `infrastructure/terraform/README.md` for full instructions.

```bash
# 1. Configure AWS credentials
aws configure --profile zeny-production

# 2. Initialize Terraform
cd infrastructure/terraform
terraform init

# 3. Plan with production values
terraform plan -var-file=environments/production.tfvars

# 4. Apply infrastructure (~15 minutes)
terraform apply -var-file=environments/production.tfvars

# 5. Configure kubectl
aws eks update-kubeconfig --name zeny-production --region eu-west-1

# 6. Deploy application via K8s manifests
kubectl apply -f infrastructure/k8s/

# 7. Run migrations
kubectl exec -it deployment/zeny-api -- bin/zeny eval "Zeny.Release.migrate()"

# 8. Verify
curl https://api.zeny.es/health
```

---

## Cost Comparison Table

| Component | EC2 Demo | EKS Production |
|-----------|----------|----------------|
| Compute | t3.medium (~$30) | EKS + 3–5 t3.xlarge nodes (~$200) |
| Database | db.t3.micro Single-AZ (~$15) | db.r6g.xlarge Multi-AZ + replicas (~$200) |
| Cache | cache.t3.micro single node (~$12) | cache.r6g.large 3-node cluster (~$150) |
| Storage | S3 only (~$5) | S3 + CloudFront CDN (~$30) |
| Network | Elastic IP (~$4) | ALB + NAT Gateways (~$50) |
| Monitoring | Basic CloudWatch (~$0) | Full stack + alarms (~$50) |
| **Total** | **~$66/month** | **~$680/month** |

---

## Deployment Comparison with NAS

| Feature | NAS | EC2 Demo | EKS Production |
|---------|-----|----------|----------------|
| Monthly cost | $0 (hardware owned) | ~$66 | ~$680 |
| Setup complexity | Low | Medium | High |
| Auto-scaling | No | No | Yes |
| High availability | No | No | Yes (3 AZs) |
| SSL | Auto (Caddy) | Auto (Caddy) | ACM + ALB |
| Backups | Manual / cron | RDS automated (7 days) | RDS + S3 cross-region (30 days) |
| CDN | No | No | CloudFront |
| WAF / DDoS protection | No | No | AWS WAF + Shield |
| Secrets management | `.env` file | `.env` file | AWS Secrets Manager |
| Disaster recovery | No | No | Cross-region replication |
| Max concurrent users | ~50 | ~50 | 50,000+ |
| Requires internet | Yes (for external access) | N/A (always online) | N/A (always online) |
| Best for | TFG demo, local dev | Cloud demo, staging | Production |

> **TFG recommendation:** Start with NAS for free local development, then deploy to EC2 Demo for the live presentation. The NAS and EC2 Demo use the same Docker Compose configuration, so migration is trivial.

---

## Teardown Instructions

### EC2 Demo — Stop Billing

```bash
cd infrastructure/terraform/environments/ec2-demo

# Destroy all resources (EC2, RDS, ElastiCache, S3, networking)
terraform destroy

# Confirm with "yes" when prompted
# All data will be permanently deleted
```

> **Warning:** This deletes the database and all uploads. Export any data you need before destroying.

### EKS Production — Stop Billing

```bash
cd infrastructure/terraform

# Step 1: Remove K8s workloads first (avoids orphaned load balancers)
kubectl delete -f infrastructure/k8s/

# Step 2: Destroy Terraform-managed infrastructure
terraform destroy -var-file=environments/production.tfvars

# Step 3: Verify no lingering resources
aws ec2 describe-instances --filters "Name=tag:Project,Values=zeny" --query "Reservations[].Instances[].InstanceId"
aws rds describe-db-instances --query "DBInstances[?DBInstanceIdentifier=='zeny-production'].DBInstanceIdentifier"
```

> **Warning:** Production teardown is irreversible. Ensure you have database backups and have migrated any critical data before proceeding.

### Partial Cost Reduction (Without Full Teardown)

If you want to keep the infrastructure but reduce costs temporarily:

```bash
# Stop the EC2 instance (keeps EBS, RDS, ElastiCache running)
aws ec2 stop-instances --instance-ids <instance-id>

# Scale EKS nodes to 0 (keeps cluster control plane, ~$73/month)
aws eks update-nodegroup-config \
  --cluster-name zeny-production \
  --nodegroup-name default \
  --scaling-config minSize=0,maxSize=0,desiredSize=0
```

---

## Security Considerations

| Aspect | EC2 Demo | EKS Production |
|--------|----------|----------------|
| Network isolation | Security group (ports 80/443 only) | VPC + private subnets + NAT |
| SSL/TLS | Caddy auto-HTTPS (Let's Encrypt) | ACM managed certificates + ALB termination |
| Secrets storage | `.env` file on instance | AWS Secrets Manager + KMS encryption |
| Secret rotation | Manual | Automatic (30-day DB, 90-day API keys) |
| Database access | Security group restricted | Private subnet + SG + IAM auth |
| WAF | None | AWS WAF with rate limiting + bot control |
| DDoS protection | None | AWS Shield Standard (free with ALB) |
| Audit trail | Application-level only | CloudTrail + application audit logs |
| Backup encryption | RDS default encryption | KMS customer-managed keys |
| Compliance | Basic | SOC 2, GDPR-ready |

### EC2 Demo Security Hardening (Recommended)

Even for demos, apply these basics:

1. Restrict SSH access to your IP only in the security group
2. Use a strong SSH key (Ed25519 recommended)
3. Keep the instance updated: `sudo yum update -y`
4. Don't expose database ports (5432, 6379) to the internet
5. Use strong passwords in `.env` (generated with `openssl rand`)

### EKS Production Security Features

The production setup includes:

- **Network policies**: Pod-to-pod communication restricted by namespace
- **IRSA**: Pods use IAM roles instead of static credentials
- **ExternalSecrets**: Kubernetes secrets synced from AWS Secrets Manager
- **Encryption at rest**: RDS, S3, EBS all encrypted with KMS
- **Encryption in transit**: TLS everywhere (ALB → pods, pods → RDS)
- **Automatic rotation**: Database credentials rotate every 30 days
- **CloudTrail**: All AWS API calls logged for audit

---

## Related Documentation

- [NAS Deployment Guide](./NAS_DEPLOYMENT.md) — Deploy on home hardware for free
- [General Deployment Docs](./DEPLOYMENT.md) — Docker builds, K8s manifests, CI/CD
- [Terraform README](../infrastructure/terraform/README.md) — Production IaC details
- [Secrets Management](../infrastructure/docs/secrets-management.md) — Rotation and access control
