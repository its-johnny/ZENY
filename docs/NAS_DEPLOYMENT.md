# NAS Deployment Guide

Deploy ZENY on a home NAS for development demos, TFG presentations, or small-scale production use.

---

## Quick Start (Experienced Users)

```bash
# 1. Clone and configure
# Clone the private final repository or copy the delivered project folder
# git clone <ZENY_PRIVATE_REPOSITORY_URL>
cd ZENY
cp .env.nas.example .env.nas
# Edit .env.nas — set domains, passwords, and keys

# 2. Generate secrets
openssl rand -base64 32                          # → POSTGRES_PASSWORD
openssl rand -base64 64                          # → SECRET_KEY_BASE
openssl rand -hex 16                             # → MEILISEARCH_MASTER_KEY
openssl rand -base64 32                          # → SCANNER_CACHE_MASTER_KEY
openssl rand -base64 32                          # → SCANNER_TOKEN_SALT
openssl rand -base64 32                          # → SCANNER_PEPPER
openssl genrsa -out /tmp/jwt_private.pem 2048
openssl rsa -in /tmp/jwt_private.pem -pubout -out /tmp/jwt_public.pem
awk 'BEGIN{ORS="\\n"} {print}' /tmp/jwt_private.pem  # → JWT_PRIVATE_KEY
awk 'BEGIN{ORS="\\n"} {print}' /tmp/jwt_public.pem   # → JWT_PUBLIC_KEY

# 3. Deploy
chmod +x scripts/deploy-nas.sh
./scripts/deploy-nas.sh

# 4. Verify
curl https://api.your-domain.com/health
```

---

## Table of Contents

1. [Overview](#overview)
2. [Hardware Requirements](#hardware-requirements)
3. [Prerequisites](#prerequisites)
4. [Network Configuration](#network-configuration)
5. [Cloudflare DNS Configuration](#cloudflare-dns-configuration)
6. [Installation Steps](#installation-steps)
7. [TLS Certificate Setup](#tls-certificate-setup)
8. [Backup and Restore](#backup-and-restore)
9. [Monitoring](#monitoring)
10. [Troubleshooting](#troubleshooting)
11. [Updating](#updating)

---

## Overview

### What This Deployment Provides

A single-node Docker Compose deployment of the full ZENY platform:

- **API** — Elixir/Phoenix backend with GraphQL
- **Web** — unified Next.js public site, user dashboard, and `/backoffice/*` admin panel
- **PostgreSQL** — Primary database
- **Redis** — Caching and rate limiting
- **Meilisearch** — Full-text search engine
- **Cloudflare Tunnel** — outbound-only edge connector with no router ports opened
- **Caddy** — optional legacy reverse proxy profile for port-forward deployments

### Architecture

```text
┌─────────────────────────────────────────────────────────────┐
│                        Internet                              │
└──────────────────────────┬──────────────────────────────────┘
                           │ Outbound tunnel connection
┌──────────────────────────▼──────────────────────────────────┐
│                    Cloudflare Tunnel                         │
│       zeny.* → web:3000, api.zeny.* → api:4000              │
└──────────────────────────┬──────────────────────────────────┘
                           │ Docker network only
┌──────────────────────────▼──────────────────────────────────┐
│                         NAS                                   │
│  ┌─────────────────────────────────────────────────────┐    │
│  │               cloudflared connector                   │    │
│  │             No inbound router ports                   │    │
│  └───────┬──────────────┬──────────────┬───────────────┘    │
│          │              │              │                      │
│  ┌───────▼────────────┐  ┌──────▼──────┐                  │
│  │ Unified Web        │  │     API     │                  │
│  │ :3000 + /backoffice│  │    :4000    │                  │
│  └────────────────────┘  └──────┬──────┘                  │
│                         │                                    │
│          ┌──────────────┼──────────────┐                    │
│          │              │              │                      │
│  ┌───────▼───┐  ┌──────▼──────┐  ┌───▼──────────┐         │
│  │ PostgreSQL│  │    Redis    │  │ Meilisearch   │         │
│  │   :5432   │  │    :6379    │  │    :7700      │         │
│  └───────────┘  └─────────────┘  └──────────────┘         │
│                                                              │
│  All services on internal Docker network (zeny-nas)          │
│  No default service publishes inbound ports to the host      │
└──────────────────────────────────────────────────────────────┘
```

### When to Use NAS vs Cloud

| Scenario | Recommendation |
|----------|---------------|
| TFG demo / university presentation | **NAS** — free, full control |
| Development and testing | **NAS** — no cloud costs |
| Small team (<50 users) | **NAS** — sufficient performance |
| Production with >100 concurrent users | **Cloud** — scalability needed |
| High availability requirement | **Cloud** — redundancy needed |
| No static IP or reliable internet | **Cloud** — uptime guarantee |

---

## Hardware Requirements

### Minimum (functional, limited performance)

| Resource | Minimum |
|----------|---------|
| RAM | 4 GB |
| CPU | 2 cores (x86_64 or ARM64) |
| Storage | 20 GB free |
| Network | 10 Mbps upload |

### Recommended (smooth operation)

| Resource | Recommended |
|----------|-------------|
| RAM | 8 GB |
| CPU | 4 cores |
| Storage | 50 GB SSD/NVMe |
| Network | 50 Mbps upload |

### Supported NAS Platforms

| Platform | Version | Notes |
|----------|---------|-------|
| **Synology** | DSM 7.0+ | Install Docker via Package Center |
| **QNAP** | QTS 5.0+ | Install Container Station |
| **UGREEN** | UGOS Pro | DXP series with Docker/Compose support |
| **TrueNAS** | SCALE 22.12+ | Native Docker/Compose support |
| **Generic Linux** | Any with Docker | Ubuntu Server, Debian, etc. |
| **Raspberry Pi 5** | 8GB model | ARM64 images, slower builds |

### Resource Allocation per Service

Based on the Docker Compose resource limits:

| Service | CPU Limit | Memory Limit |
|---------|-----------|--------------|
| cloudflared | 0.25 cores | 128 MB |
| Caddy (optional profile) | 0.25 cores | 128 MB |
| PostgreSQL | 1.0 core | 1024 MB |
| Redis | 0.25 cores | 256 MB |
| Meilisearch | 0.5 cores | 512 MB |
| API | 1.0 core | 1024 MB |
| Web | 0.5 cores | 512 MB |
| **Default total** | **3.5 cores** | **3.4 GB** |

---

## Prerequisites

Before starting, ensure you have:

- [ ] **Docker Engine** 24.0+ installed on the NAS
- [ ] **Docker Compose** v2.20+ (included with Docker Engine)
- [ ] **SSH access** to the NAS (for running commands)
- [ ] **A domain managed in Cloudflare**
- [ ] **A Cloudflare Tunnel token** for this deployment
- [ ] **Git** installed on the NAS (for cloning the repository)

No inbound router port forwarding is required for the default deployment.

### Verify Docker Installation

```bash
# Check Docker version
docker --version
# Expected: Docker version 24.x or higher

# Check Docker Compose version
docker compose version
# Expected: Docker Compose version v2.20.x or higher

# Verify Docker is running
docker info
```

### UGREEN-Specific Setup

```bash
# Enable SSH in UGOS Pro, then connect to the NAS
ssh admin@your-nas-ip

# Verify Docker and Compose from the NAS shell
docker --version
docker compose version
```

On UGREEN DXP hardware, prefer building remotely on the NAS only if it has
enough RAM available. For slower or busy NAS setups, set `NAS_BUILD_MODE=local`
in `.env.nas` and transfer prebuilt images from your workstation.

### Synology-Specific Setup

```bash
# SSH into Synology (enable SSH in Control Panel → Terminal & SNMP)
ssh admin@your-nas-ip

# Docker is installed via Package Center → search "Container Manager"
# Compose is included with Container Manager on DSM 7.2+

# If compose is not available as plugin:
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" \
  -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

---

## Network Configuration

### Cloudflare Tunnel

The default NAS deployment uses `cloudflared`, so the NAS only opens outbound
connections to Cloudflare. Do **not** forward router ports 80 or 443 for this
mode.

Create one Cloudflare Tunnel in Zero Trust and configure these public hostnames:

| Public hostname | Service URL |
|-----------------|-------------|
| `zeny.yourdomain.com` | `http://web:3000` |
| `api.zeny.yourdomain.com` | `http://api:4000` |
| `admin.zeny.yourdomain.com` | `http://web:3000` |

Paste the tunnel token into root `.env.nas`:

```env
CLOUDFLARE_TUNNEL_TOKEN=eyJhIjoi...
```

Keep the NAS firewall closed to WAN traffic. The application containers stay on
the internal `zeny-nas` Docker network, and only `cloudflared` talks outbound.

### Optional Port-Forward Profile

If you later want a classic router/Nginx/Caddy setup, enable the optional
profile explicitly:

```bash
docker compose -f infrastructure/docker/docker-compose.nas.yml \
  --env-file .env.nas \
  --profile port-forward \
  up -d
```

Only in that optional mode should you forward TCP 80 and TCP/UDP 443 to the NAS.
Never expose PostgreSQL, Redis, Meilisearch, API, or web container ports
directly to the internet.

---

## Cloudflare DNS Configuration

Cloudflare Tunnel creates proxied DNS routes for the public hostnames. If you
configure them manually, use proxied `CNAME` records pointing at the tunnel
target that Cloudflare provides.

### Hostnames

| Type | Name | Value | TTL |
|------|------|-------|-----|
| CNAME | `zeny` | `<tunnel-id>.cfargotunnel.com` | Auto |
| CNAME | `api.zeny` | `<tunnel-id>.cfargotunnel.com` | Auto |
| CNAME | `admin.zeny` | `<tunnel-id>.cfargotunnel.com` | Auto |

### Verify DNS Propagation

After configuring public hostnames, verify they resolve through Cloudflare:

```bash
dig zeny.yourdomain.com
dig api.zeny.yourdomain.com
dig admin.zeny.yourdomain.com
```

DNS propagation can take 5–30 minutes (up to 48 hours in rare cases).

---

## Installation Steps

### Step 1: Clone the Repository

```bash
ssh your-nas-user@your-nas-ip

# Choose a location with enough storage
cd /volume1/docker  # Synology
# or
cd /opt             # Generic Linux

# Clone the private final repository or copy the delivered project folder
# git clone <ZENY_PRIVATE_REPOSITORY_URL>
cd ZENY
```

### Step 2: Configure Environment Variables

```bash
cp .env.nas.example .env.nas
```

Edit `.env.nas` with your values:

```bash
nano .env.nas   # or vim, or any editor
```

### Step 3: Set Domain Configuration

In `.env.nas`, update the domain section:

```env
ZENY_DOMAIN=zeny.yourdomain.com
ADMIN_DOMAIN=admin.zeny.yourdomain.com
API_DOMAIN=api.zeny.yourdomain.com
NEXT_PUBLIC_SITE_URL=https://zeny.yourdomain.com
NEXT_PUBLIC_API_URL=https://api.zeny.yourdomain.com
NEXT_PUBLIC_GRAPHQL_URL=https://api.zeny.yourdomain.com/graphql
CLOUDFLARE_TUNNEL_TOKEN=your-cloudflare-tunnel-token
ACME_EMAIL=your-email@example.com
```

### Step 4: Generate Secrets

Run these commands and paste the output into `.env.nas`:

```bash
# PostgreSQL password
echo "POSTGRES_PASSWORD=$(openssl rand -base64 32)"

# Phoenix secret key base
echo "SECRET_KEY_BASE=$(openssl rand -base64 64)"

# Meilisearch master key
echo "MEILISEARCH_MASTER_KEY=$(openssl rand -hex 16)"

# Scanner AES-256-GCM cache key
echo "SCANNER_CACHE_MASTER_KEY=$(openssl rand -base64 32)"

# Scanner token hashing secrets
echo "SCANNER_TOKEN_SALT=$(openssl rand -base64 32)"
echo "SCANNER_PEPPER=$(openssl rand -base64 32)"
```

### Step 5: Generate JWT Keys

```bash
# Generate RSA private key
openssl genrsa -out /tmp/jwt_private.pem 2048

# Extract public key
openssl rsa -in /tmp/jwt_private.pem -pubout -out /tmp/jwt_public.pem

# Convert to single-line format for .env file
echo "JWT_PRIVATE_KEY=$(awk 'BEGIN{ORS=\"\\\\n\"} {print}' /tmp/jwt_private.pem)"
echo "JWT_PUBLIC_KEY=$(awk 'BEGIN{ORS=\"\\\\n\"} {print}' /tmp/jwt_public.pem)"

# Clean up key files
rm /tmp/jwt_private.pem /tmp/jwt_public.pem
```

Paste both values into `.env.nas`.

### Step 6: Configure Email (Optional)

For sending emails (password resets, invitations):

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your-email@gmail.com
SMTP_PASSWORD=your-app-password
```

> **Gmail:** Use an [App Password](https://myaccount.google.com/apppasswords), not your regular password.

### Step 7: Configure Stripe or Demo Checkout

For TFG/demo NAS usage, keep mock mode enabled and provide non-empty test
values:

```env
STRIPE_MOCK_MODE=true
STRIPE_SECRET_KEY=sk_test_replace_me
STRIPE_WEBHOOK_SECRET=whsec_replace_me
STRIPE_PUBLISHABLE_KEY=pk_test_replace_me
```

For real Stripe test mode, replace those with keys from the Stripe dashboard and
CLI/webhook configuration.

### Step 8: Deploy

```bash
# From the repository root
chmod +x scripts/deploy-nas.sh
./scripts/deploy-nas.sh
```

Or deploy manually:

```bash
# Build and start all services
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas up -d --build

# Run database migrations
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas exec api bin/zeny eval "Zeny.Release.migrate()"

# (Optional) Seed demo data
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas exec api bin/zeny eval "Zeny.Release.seed()"
```

### Step 9: Verify Deployment

```bash
# Check all containers are running
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas ps

# Check API health
curl -s https://api.yourdomain.com/health | jq .

# Expected response:
# { "status": "ok", "services": { "database": "ok", "redis": "ok", "meilisearch": "ok" } }

# Check web app
curl -sI https://zeny.yourdomain.com
# Expected: HTTP/2 200

# Check backoffice namespace or admin alias
curl -sI https://admin.zeny.yourdomain.com
# Expected: HTTP/2 200
```

---

## TLS Certificate Setup

### How It Works

Cloudflare handles public TLS certificates **automatically** for the default
Tunnel deployment:

1. Browsers connect to Cloudflare over HTTPS.
2. Cloudflare forwards traffic through the outbound tunnel to `cloudflared`.
3. `cloudflared` reaches Docker services over the internal `zeny-nas` network.
4. No certificate files or ACME challenges are required on the NAS.

### Requirements for Automatic TLS

- Domain is managed by Cloudflare.
- Public hostnames are attached to the tunnel.
- `CLOUDFLARE_TUNNEL_TOKEN` is present in `.env.nas`.
- `cloudflared` container is running.

### Optional Caddy Certificates

If you enable the optional `port-forward` profile, Caddy handles Let's Encrypt
certificates and stores them in the `nas_caddy_data` volume:

```bash
# View certificate status
docker compose -f infrastructure/docker/docker-compose.nas.yml \
  --env-file .env.nas \
  --profile port-forward \
  exec caddy caddy list-certificates
```

### Using Custom Certificates With Caddy

If you cannot use Let's Encrypt in optional port-forward mode, provide your own
certificates by modifying the Caddyfile:

```caddyfile
zeny.yourdomain.com {
    tls /path/to/cert.pem /path/to/key.pem
    reverse_proxy web:3000
}
```

### Troubleshooting TLS

See the [Troubleshooting](#cloudflare-tunnel-not-routing) section below for
common tunnel and TLS issues.

---

## Backup and Restore

### Automatic Backups

Set up a cron job to run backups daily:

```bash
# Make the backup script executable
chmod +x scripts/backup-nas.sh

# Add to crontab (runs daily at 3:00 AM)
(crontab -l 2>/dev/null; echo "0 3 * * * /path/to/ZENY/scripts/backup-nas.sh") | crontab -
```

### What Gets Backed Up

| Component | Method | Contents |
|-----------|--------|----------|
| PostgreSQL | `pg_dump` | Full database dump (SQL) |
| Uploads | File copy | User avatars, company logos |
| Configuration | File copy | `.env.nas` file |
| Redis | RDB snapshot | Cache state (optional, regenerable) |

### Manual Backup

```bash
# Run backup manually
./scripts/backup-nas.sh

# Backups are stored in: ./backups/nas/
# Format: backup-YYYY-MM-DD-HHMMSS.tar.gz
```

### Backup Manually (Without Script)

```bash
# Create backup directory
mkdir -p backups/nas

# Dump PostgreSQL
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas \
  exec -T postgres pg_dump -U zeny -d zeny_prod --format=custom \
  > backups/nas/db-$(date +%Y%m%d-%H%M%S).dump

# Copy uploads volume
docker cp zeny-nas-api:/app/uploads backups/nas/uploads-$(date +%Y%m%d-%H%M%S)

# Copy environment config
cp .env.nas backups/nas/env-$(date +%Y%m%d-%H%M%S).bak
```

### Retention Policy

| Type | Retention | Schedule |
|------|-----------|----------|
| Daily backups | 7 days | Every day at 3 AM |
| Weekly backups | 4 weeks | Every Sunday |

Old backups are automatically pruned by the backup script.

### Restore Procedure

```bash
# Stop services (except database)
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas \
  stop cloudflared api web

# Restore database
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas \
  exec -T postgres pg_restore -U zeny -d zeny_prod --clean --if-exists \
  < backups/nas/db-YYYY-MM-DD-HHMMSS.dump

# Restore uploads
docker cp backups/nas/uploads-YYYY-MM-DD-HHMMSS/. zeny-nas-api:/app/uploads/

# Restart services
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas \
  up -d
```

Or use the restore script:

```bash
# List available backups
./scripts/restore-nas.sh --list

# Restore a specific backup
./scripts/restore-nas.sh backups/nas/backup-2024-01-15-030000.tar.gz
```

### Testing Backups

Periodically verify your backups work:

```bash
# Create a test database and restore into it
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas \
  exec postgres createdb -U zeny zeny_test_restore

docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas \
  exec -T postgres pg_restore -U zeny -d zeny_test_restore \
  < backups/nas/db-latest.dump

# Verify data
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas \
  exec postgres psql -U zeny -d zeny_test_restore -c "SELECT count(*) FROM users;"

# Clean up
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas \
  exec postgres dropdb -U zeny zeny_test_restore
```

---

## Monitoring

### Health Check

The API exposes a health endpoint that checks all dependencies:

```bash
# Quick health check
curl -s https://api.yourdomain.com/health

# Response:
# {"status":"ok","services":{"database":"ok","redis":"ok","meilisearch":"ok"}}
```

### Docker Logs

```bash
# Follow all service logs
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas logs -f

# Follow specific service
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas logs -f api
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas logs -f cloudflared

# Last 100 lines from API
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas logs --tail=100 api
```

### Resource Usage

```bash
# Real-time resource usage
docker stats --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}"

# Check disk usage of volumes
docker system df -v | rg zeny-nas
```

### Simple Uptime Monitoring

Create a basic uptime check script:

```bash
#!/bin/bash
# /opt/zeny-health-check.sh
HEALTH_URL="https://api.yourdomain.com/health"
RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" "$HEALTH_URL" --max-time 10)

if [ "$RESPONSE" != "200" ]; then
  echo "[$(date)] ZENY health check FAILED (HTTP $RESPONSE)" >> /var/log/zeny-health.log
  # Optional: send notification
fi
```

Add to cron for periodic checks:

```bash
*/5 * * * * /opt/zeny-health-check.sh
```

---

## Troubleshooting

### Cloudflare Tunnel Not Routing

**Symptoms:** The browser cannot reach the web app/API, or Cloudflare returns a
502/1033-style tunnel error.

**Causes and fixes:**

1. **Tunnel container is not connected**
   ```bash
   docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas logs --tail=100 cloudflared
   ```
   Fix: verify `CLOUDFLARE_TUNNEL_TOKEN` and restart `cloudflared`.

2. **Public hostname points to the wrong internal service**
   ```bash
   # In Cloudflare Zero Trust, verify:
   # zeny.yourdomain.com     -> http://web:3000
   # api.zeny.yourdomain.com -> http://api:4000
   ```

3. **DNS not routed through Cloudflare**
   ```bash
   dig zeny.yourdomain.com
   dig api.zeny.yourdomain.com
   ```
   Fix: attach the hostnames to the tunnel or create proxied CNAME records.

4. **API is unhealthy inside Docker**
   ```bash
   docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas exec api curl -sf http://localhost:4000/health
   ```

### Database Connection Errors

**Symptoms:** API returns 503, health check shows database "error".

```bash
# Check PostgreSQL is running
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas ps postgres

# Check PostgreSQL logs
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas logs --tail=50 postgres

# Test connection manually
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas exec postgres \
  psql -U zeny -d zeny_prod -c "SELECT 1;"

# If database is corrupted, restore from backup:
./scripts/restore-nas.sh backups/nas/backup-latest.tar.gz
```

### Out of Memory

**Symptoms:** Containers restarting, `OOMKilled` in Docker events.

```bash
# Check for OOM kills
docker events --filter event=oom --since 1h

# Check current memory usage
docker stats --no-stream

# Reduce memory if on 4GB NAS — edit docker-compose.nas.yml:
# - Reduce PostgreSQL: 1024M → 512M
# - Reduce API: 1024M → 512M
# - Reduce Meilisearch: 512M → 256M
```

For 4GB NAS systems, consider disabling Meilisearch (search will be slower but functional via PostgreSQL full-text search).

### Slow Performance on NAS Hardware

**Symptoms:** Pages load slowly, API responses >1s.

1. **Check if disk I/O is the bottleneck**
   ```bash
   # Monitor disk I/O
   iostat -x 1 5
   ```
   Fix: Use SSD/NVMe storage for Docker volumes.

2. **Check if CPU is saturated**
   ```bash
   docker stats --no-stream
   ```
   Fix: Reduce `DATABASE_POOL_SIZE` in `.env.nas` (default is 5, try 3).

3. **Check PostgreSQL slow queries**
   ```bash
   docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas exec postgres \
     psql -U zeny -d zeny_prod -c "SELECT * FROM pg_stat_activity WHERE state = 'active';"
   ```

4. **Restart services** (clears accumulated memory pressure)
   ```bash
   docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas restart
   ```

### Container Won't Start

```bash
# Check container status and exit codes
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas ps -a

# Check specific container logs
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas logs api

# Common causes:
# - Missing required env vars → check .env.nas has all REQUIRED values
# - Cloudflare token or public hostname mismatch
# - Volume permissions → ensure Docker has write access to volume paths
```

### Web Shows API or CORS Errors

If the web app can't reach the API:

```bash
# Verify API_DOMAIN matches what the web app expects
rg "^(API_DOMAIN|NEXT_PUBLIC_API_URL|NEXT_PUBLIC_GRAPHQL_URL|ALLOWED_ORIGINS)=" .env.nas

# They should be consistent:
# API_DOMAIN=api.zeny.yourdomain.com
# The web container uses: https://api.zeny.yourdomain.com
```

---

## Updating

### Standard Update

```bash
cd /path/to/ZENY

# Pull latest code
git pull origin main

# Rebuild and restart
./scripts/deploy-nas.sh
```

### Manual Update

```bash
cd /path/to/ZENY

# Pull latest code
git pull origin main

# Rebuild images
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas build

# Restart with new images
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas up -d

# Run any new migrations
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas exec api bin/zeny eval "Zeny.Release.migrate()"
```

### Rollback

If an update causes issues:

```bash
# Check git log for the previous working commit
git log --oneline -5

# Roll back to previous commit
git checkout <previous-commit-hash>

# Rebuild and restart
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas up -d --build

# If database migrations need rollback:
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file .env.nas exec api \
  bin/zeny eval "Zeny.Release.rollback(Zeny.Repo, 1)"
```

---

## File Reference

| File | Purpose |
|------|---------|
| `infrastructure/docker/docker-compose.nas.yml` | Docker Compose for NAS deployment |
| `.env.nas.example` | Canonical root environment variable template |
| `.env.nas` | Your local configuration (git-ignored) |
| `infrastructure/docker/Caddyfile.nas` | Optional Caddy profile reverse proxy configuration |
| `infrastructure/docker/.env.nas.example` | Pointer to the canonical root template |
| `scripts/deploy-nas.sh` | Automated deployment script |
| `scripts/backup-nas.sh` | Automated backup script |
| `scripts/restore-nas.sh` | Restore from backup script |
