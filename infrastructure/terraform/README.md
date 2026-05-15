# ZENY Production Infrastructure (Terraform)

Infrastructure-as-code for the ZENY production environment on AWS.

## Architecture

- **Compute**: EKS (Kubernetes) with auto-scaling node groups
- **Database**: RDS PostgreSQL 16 with Multi-AZ and read replicas
- **Cache**: ElastiCache Redis 7 cluster mode
- **Storage**: S3 + CloudFront CDN for uploads and static assets
- **Search**: Meilisearch on dedicated K8s pods (or AWS OpenSearch alternative)
- **Secrets**: AWS Secrets Manager with KMS encryption and automatic rotation

## Prerequisites

- Terraform >= 1.6
- AWS CLI configured with appropriate credentials
- kubectl configured for the target cluster

## Usage

```bash
# Initialize Terraform
cd infrastructure/terraform
terraform init

# Plan changes (review before applying)
terraform plan -var-file=environments/production.tfvars

# Apply infrastructure
terraform apply -var-file=environments/production.tfvars

# Destroy (use with extreme caution)
terraform destroy -var-file=environments/production.tfvars
```

## Environments

- `environments/production.tfvars` — production values
- `environments/staging.tfvars` — staging values (mirrors production at smaller scale)

## Modules

| Module | Description |
|--------|-------------|
| `modules/vpc` | VPC, subnets, NAT gateways |
| `modules/eks` | EKS cluster, node groups, OIDC provider for IRSA |
| `modules/rds` | PostgreSQL primary + read replicas |
| `modules/elasticache` | Redis cluster |
| `modules/s3-cdn` | S3 bucket + CloudFront distribution |
| `modules/secrets` | AWS Secrets Manager, KMS, rotation Lambda, IRSA for ExternalSecrets |
| `modules/monitoring` | CloudWatch Logs, alarms, SNS alerts, Fluent Bit IRSA |
| `modules/backup` | AWS Backup vault, cross-region replication, S3 backup buckets |

## Outputs

After `terraform apply`, key outputs include:
- `eks_cluster_endpoint` — Kubernetes API endpoint
- `rds_primary_endpoint` — PostgreSQL writer endpoint
- `rds_reader_endpoint` — PostgreSQL reader endpoint
- `redis_primary_endpoint` — Redis primary node
- `s3_bucket_name` — Uploads bucket name
- `cloudfront_domain` — CDN domain for assets
- `secrets_kms_key_arn` — KMS key for secrets encryption
- `external_secrets_role_arn` — IAM role for K8s ExternalSecrets operator
- `secret_arns` — Map of all managed secret ARNs

## Secrets Management

See [infrastructure/docs/secrets-management.md](../docs/secrets-management.md) for:
- Full secrets inventory
- Initial population procedures
- Rotation runbooks (automatic and manual)
- Emergency compromise response
- Access control matrix

## Cost Estimates

See [COST_ESTIMATE.md](./COST_ESTIMATE.md) for estimated monthly costs by environment.
