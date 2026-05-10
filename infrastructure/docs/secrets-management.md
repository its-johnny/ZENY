# Secrets Management

Requirements: 72.2, 72.3, 72.4, 72.5, 72.6

## Overview

ZENY uses AWS Secrets Manager as the production secrets store, integrated with Kubernetes via the ExternalSecrets Operator. All secrets are encrypted at rest with a dedicated KMS CMK and access is audited through CloudTrail.

## Architecture

```
┌─────────────────────┐     ┌──────────────────────────┐
│  AWS Secrets Manager │◄────│  Rotation Lambda (DB)    │
│  (encrypted w/ KMS)  │     └──────────────────────────┘
└──────────┬──────────┘
           │ GetSecretValue (IRSA)
           ▼
┌──────────────────────┐     ┌──────────────────────────┐
│  ExternalSecrets     │────►│  K8s Secret:             │
│  Operator            │     │  zeny-api-secrets        │
└──────────────────────┘     └──────────┬───────────────┘
                                        │ envFrom
                                        ▼
                             ┌──────────────────────────┐
                             │  zeny-api pods           │
                             └──────────────────────────┘
```

## Secrets Inventory

| Secret Name | Path in Secrets Manager | Rotation | Components |
|---|---|---|---|
| Database credentials | `zeny/production/db-credentials` | Automatic (30 days) | API, Oban workers |
| Redis AUTH token | `zeny/production/redis-auth` | Manual (90 days) | API, Oban workers |
| JWT RS256 keys | `zeny/production/jwt-keys` | Manual (yearly) | API |
| Phoenix secret key base | `zeny/production/secret-key-base` | Manual (yearly) | API |
| Stripe API keys | `zeny/production/stripe` | Manual (on compromise) | API |
| Twilio credentials | `zeny/production/twilio` | Manual (on compromise) | API |
| Sentry DSN | `zeny/production/sentry` | Manual (on compromise) | API |
| Meilisearch master key | `zeny/production/meilisearch` | Manual (90 days) | API, Meilisearch |
| OAuth provider secrets | `zeny/production/oauth` | Manual (yearly) | API |
| Encryption key (2FA/scanner) | `zeny/production/encryption-key` | Manual (yearly) | API |

## Initial Secret Population

After Terraform creates the secret placeholders, populate them with real values using the AWS CLI. Never commit actual secret values to the repository.

```bash
# Database credentials (use the RDS master password set during provisioning)
aws secretsmanager put-secret-value \
  --secret-id zeny/production/db-credentials \
  --secret-string '{"username":"zeny_admin","password":"<GENERATED>","host":"<RDS_ENDPOINT>","port":5432,"dbname":"zeny_production","engine":"postgres"}'

# Redis AUTH token
aws secretsmanager put-secret-value \
  --secret-id zeny/production/redis-auth \
  --secret-string '{"auth_token":"<GENERATED_64_CHAR_TOKEN>"}'

# JWT keys (generate RSA 4096-bit key pair)
# openssl genrsa -out jwt_private.pem 4096
# openssl rsa -in jwt_private.pem -pubout -out jwt_public.pem
aws secretsmanager put-secret-value \
  --secret-id zeny/production/jwt-keys \
  --secret-string '{"private_key":"<PEM_CONTENT>","public_key":"<PEM_CONTENT>"}'

# Phoenix secret key base (generate with: mix phx.gen.secret)
aws secretsmanager put-secret-value \
  --secret-id zeny/production/secret-key-base \
  --secret-string '{"secret_key_base":"<64_BYTE_HEX>"}'

# Encryption key for 2FA/scanner (generate with: openssl rand -base64 32)
aws secretsmanager put-secret-value \
  --secret-id zeny/production/encryption-key \
  --secret-string '{"key":"<BASE64_32_BYTES>"}'
```

## Rotation Procedures

### Automatic Rotation: Database Credentials

Database credentials rotate automatically every 30 days via a Lambda function. The rotation uses the "alternating users" strategy:

1. Lambda creates a new password for the current user
2. Lambda updates the RDS instance password
3. Lambda updates the secret in Secrets Manager
4. ExternalSecrets picks up the new value within 5 minutes
5. Pods restart with the new credentials (rolling update)

**Monitoring**: CloudWatch alarm triggers if rotation fails. Check Lambda logs:
```bash
aws logs tail /aws/lambda/zeny-production-db-secret-rotation --follow
```

### Manual Rotation: Redis AUTH Token

Frequency: Every 90 days or on suspected compromise.

```bash
# 1. Generate new token
NEW_TOKEN=$(openssl rand -hex 32)

# 2. Update ElastiCache (supports dual-password during transition)
aws elasticache modify-replication-group \
  --replication-group-id zeny-production \
  --auth-token "$NEW_TOKEN" \
  --auth-token-update-strategy ROTATE

# 3. Update Secrets Manager
aws secretsmanager put-secret-value \
  --secret-id zeny/production/redis-auth \
  --secret-string "{\"auth_token\":\"$NEW_TOKEN\"}"

# 4. Wait for ExternalSecrets to sync (5 min) or force refresh
kubectl annotate externalsecret zeny-api-secrets -n zeny \
  force-sync=$(date +%s) --overwrite

# 5. Rolling restart API pods to pick up new secret
kubectl rollout restart deployment/zeny-api -n zeny

# 6. After all pods are healthy, remove old token from ElastiCache
aws elasticache modify-replication-group \
  --replication-group-id zeny-production \
  --auth-token "$NEW_TOKEN" \
  --auth-token-update-strategy SET
```

### Manual Rotation: JWT Keys

Frequency: Yearly or on suspected compromise. JWT key rotation requires a grace period where both old and new keys are accepted.

```bash
# 1. Generate new RSA key pair
openssl genrsa -out jwt_private_new.pem 4096
openssl rsa -in jwt_private_new.pem -pubout -out jwt_public_new.pem

# 2. Update Secrets Manager with new keys
aws secretsmanager put-secret-value \
  --secret-id zeny/production/jwt-keys \
  --secret-string "{\"private_key\":\"$(cat jwt_private_new.pem)\",\"public_key\":\"$(cat jwt_public_new.pem)\"}"

# 3. Force ExternalSecrets sync
kubectl annotate externalsecret zeny-api-secrets -n zeny \
  force-sync=$(date +%s) --overwrite

# 4. Rolling restart (new tokens signed with new key)
kubectl rollout restart deployment/zeny-api -n zeny

# 5. Old access tokens expire within 15 minutes
# 6. Old refresh tokens expire within 7 days (users re-authenticate)

# 7. Clean up local key files
rm jwt_private_new.pem jwt_public_new.pem
```

### Manual Rotation: Phoenix Secret Key Base

Frequency: Yearly or on suspected compromise. Rotating this invalidates all existing sessions.

```bash
# 1. Generate new secret (equivalent to: mix phx.gen.secret)
NEW_SECRET=$(openssl rand -hex 64)

# 2. Update Secrets Manager
aws secretsmanager put-secret-value \
  --secret-id zeny/production/secret-key-base \
  --secret-string "{\"secret_key_base\":\"$NEW_SECRET\"}"

# 3. Force sync and restart
kubectl annotate externalsecret zeny-api-secrets -n zeny \
  force-sync=$(date +%s) --overwrite
kubectl rollout restart deployment/zeny-api -n zeny

# NOTE: All existing sessions will be invalidated. Users must re-authenticate.
```

### Emergency Rotation (Compromise Response)

If a secret is suspected compromised:

1. **Immediately rotate** the affected secret using the procedures above
2. **Force sync** ExternalSecrets: `kubectl annotate externalsecret zeny-api-secrets -n zeny force-sync=$(date +%s) --overwrite`
3. **Rolling restart** all affected deployments
4. **Audit** CloudTrail logs for unauthorized access: `aws cloudtrail lookup-events --lookup-attributes AttributeKey=ResourceName,AttributeValue=zeny/production/<secret-name>`
5. **Notify** the security team and create an incident report
6. **Review** IAM policies for over-permissive access

## Access Control

| Role | Permissions |
|---|---|
| Terraform (CI/CD) | Create/update secret metadata, set rotation config |
| ExternalSecrets SA | Read secret values (scoped to `zeny/production/*`) |
| DevOps on-call | Read/write secret values (for rotation and emergencies) |
| Developers | No direct access (use K8s secrets in pods) |
| Rotation Lambda | Read/write DB credentials secret only |

## Auditing

All secret access is logged via AWS CloudTrail. Key events to monitor:

- `GetSecretValue` — a service or user read a secret
- `PutSecretValue` — a secret was updated
- `RotateSecret` — automatic rotation triggered
- `DeleteSecret` — a secret was scheduled for deletion

CloudWatch alarm is configured for unexpected `GetSecretValue` calls outside of the ExternalSecrets operator's IAM role.

## Troubleshooting

### ExternalSecrets not syncing

```bash
# Check ExternalSecret status
kubectl get externalsecret zeny-api-secrets -n zeny -o yaml

# Check operator logs
kubectl logs -n external-secrets -l app.kubernetes.io/name=external-secrets

# Verify IAM role trust
aws sts assume-role-with-web-identity --help
```

### Pod not picking up rotated secret

```bash
# Verify K8s secret has updated value
kubectl get secret zeny-api-secrets -n zeny -o jsonpath='{.data.DATABASE_PASSWORD}' | base64 -d

# Force pod restart to pick up new env vars
kubectl rollout restart deployment/zeny-api -n zeny
```

### Rotation Lambda failing

```bash
# Check Lambda invocation errors
aws lambda get-function --function-name zeny-production-db-secret-rotation

# Check CloudWatch logs
aws logs tail /aws/lambda/zeny-production-db-secret-rotation --since 1h

# Manual rotation fallback
aws secretsmanager rotate-secret --secret-id zeny/production/db-credentials
```
