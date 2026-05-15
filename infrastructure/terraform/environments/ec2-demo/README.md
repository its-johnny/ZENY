# ZENY — Lightweight EC2 Demo Deployment

Single EC2 instance running Docker Compose with AWS managed services (RDS, ElastiCache).
Designed for the TFG demo presentation — cheap, simple, functional.

## Architecture

```
┌─────────────────────────────────────────────────────┐
│  EC2 t3.medium (Docker Compose)                     │
│  ┌─────────┐ ┌─────┐ ┌─────┐ ┌───────────┐        │
│  │  Caddy  │ │ API │ │ Web │ │Backoffice │        │
│  │ :80/443 │ │:4000│ │:3000│ │   :3001   │        │
│  └─────────┘ └─────┘ └─────┘ └───────────┘        │
│  ┌─────────────┐                                    │
│  │ Meilisearch │                                    │
│  │    :7700    │                                    │
│  └─────────────┘                                    │
└─────────────────────────────────────────────────────┘
         │                    │
         ▼                    ▼
┌─────────────────┐  ┌────────────────┐  ┌──────────┐
│ RDS PostgreSQL  │  │ ElastiCache    │  │    S3    │
│  db.t3.micro    │  │ cache.t3.micro │  │ Uploads  │
└─────────────────┘  └────────────────┘  └──────────┘
```

## Estimated Monthly Cost

| Service            | Type           | Cost/month |
|--------------------|----------------|------------|
| EC2                | t3.medium      | ~$30       |
| RDS PostgreSQL     | db.t3.micro    | ~$15       |
| ElastiCache Redis  | cache.t3.micro | ~$12       |
| Elastic IP         | —              | ~$4        |
| S3                 | minimal usage  | ~$1        |
| **Total**          |                | **~$62**   |

## Prerequisites

1. **AWS Account** with IAM credentials configured (`aws configure`)
2. **Terraform** >= 1.6 installed
3. **SSH Key Pair** created in AWS EC2 console (eu-west-1)
4. **Domain** with DNS access (for A records)
5. **Docker images** built and pushed to a registry (ECR, Docker Hub, GHCR)

## Quick Start

### 1. Initialize Terraform

```bash
cd infrastructure/terraform/environments/ec2-demo
terraform init
```

### 2. Create terraform.tfvars

```hcl
domain           = "demo.zeny.es"
ssh_key_name     = "zeny-demo"
allowed_ssh_cidr = "YOUR_IP/32"    # Get your IP: curl ifconfig.me
db_password      = "YourSecurePassword123!"
instance_type    = "t3.medium"
```

### 3. Deploy Infrastructure

```bash
terraform plan -out=plan.tfplan
terraform apply plan.tfplan
```

### 4. Configure DNS

Point these A records to the Elastic IP from Terraform output:

- `demo.zeny.es` → EC2 IP
- `admin.demo.zeny.es` → EC2 IP
- `api.demo.zeny.es` → EC2 IP

### 5. Create .env file

```bash
cp .env.example .env
# Fill in values from terraform output:
#   DB_HOST     = terraform output -raw rds_hostname
#   REDIS_HOST  = terraform output -raw redis_endpoint
#   S3_BUCKET   = terraform output -raw s3_bucket_name
```

### 6. Create .env.deploy

```bash
cat > .env.deploy << 'EOF'
EC2_HOST=$(terraform output -raw ec2_public_ip)
SSH_KEY=~/.ssh/zeny-demo.pem
ZENY_DOMAIN=demo.zeny.es
EOF
```

### 7. Deploy Application

```bash
chmod +x deploy.sh
./deploy.sh
```

## Operations

```bash
# Restart services
./deploy.sh --restart

# Run database migrations
./deploy.sh --migrate

# View logs
./deploy.sh --logs

# SSH into instance
ssh -i ~/.ssh/zeny-demo.pem ec2-user@$(terraform output -raw ec2_public_ip)
```

## Tear Down

```bash
terraform destroy
```

This removes all AWS resources. Data in RDS and S3 will be permanently deleted
(skip_final_snapshot is enabled for demo).

## Differences from Production (EKS)

| Aspect          | EC2 Demo              | Production (EKS)         |
|-----------------|----------------------|--------------------------|
| Compute         | Single EC2           | Multi-node EKS cluster   |
| Scaling         | None (manual)        | Auto-scaling (HPA)       |
| HA              | Single-AZ            | Multi-AZ                 |
| RDS             | db.t3.micro, no HA   | db.r6g.large, Multi-AZ   |
| Redis           | Single node          | Cluster with failover    |
| SSL             | Caddy (Let's Encrypt)| ALB + ACM                |
| Cost            | ~$62/month           | ~$500+/month             |
| Use case        | Demo / TFG           | Production traffic       |
