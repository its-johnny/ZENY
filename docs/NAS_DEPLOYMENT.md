# NAS Deployment Guide

Deploy ZENY on a home NAS for development demos, TFG presentations, or small-scale production use.

---

## Quick Start (Experienced Users)

```bash
# 1. Clone and configure
# Clone the private final repository or copy the delivered project folder
# git clone <ZENY_PRIVATE_REPOSITORY_URL>
cd ZENY/infrastructure/docker
cp .env.nas.example .env.nas
# Edit .env.nas — set domains, passwords, and keys

# 2. Generate secrets
openssl rand -base64 32                          # → POSTGRES_PASSWORD
openssl rand -base64 64                          # → SECRET_KEY_BASE
openssl rand -hex 16                             # → MEILISEARCH_MASTER_KEY
openssl genrsa 2048 | tr '\n' '\\n'             # → JWT_PRIVATE_KEY (escaped)
openssl rsa -in /dev/stdin -pubout | tr '\n' '\\n'  # → JWT_PUBLIC_KEY (escaped)

# 3. Deploy
chmod +x ../../scripts/deploy-nas.sh
../../scripts/deploy-nas.sh

# 4. Verify
curl https://api.your-domain.com/health
```

---

## Table of Contents

1. [Overview](#overview)
2. [Hardware Requirements](#hardware-requirements)
3. [Prerequisites](#prerequisites)
4. [Network Configuration](#network-configuration)
5. [DNS Configuration](#dns-configuration)
6. [Installation Steps](#installation-steps)
7. [SSL Certificate Setup](#ssl-certificate-setup)
8. [Backup and Restore](#backup-and-restore)
9. [Monitoring](#monitoring)
10. [Troubleshooting](#troubleshooting)
11. [Updating](#updating)

---

## Overview

### What This Deployment Provides

A single-node Docker Compose deployment of the full ZENY platform:

- **API** — Elixir/Phoenix backend with GraphQL
- **Web** — Next.js public site and user dashboard
- **Backoffice** — Next.js admin panel
- **PostgreSQL** — Primary database
- **Redis** — Caching and rate limiting
- **Meilisearch** — Full-text search engine
- **Caddy** — Reverse proxy with automatic HTTPS (Let's Encrypt)

### Architecture

```text
┌─────────────────────────────────────────────────────────────┐
│                        Internet                              │
└──────────────────────────┬──────────────────────────────────┘
                           │ Ports 80, 443
┌──────────────────────────▼──────────────────────────────────┐
│                     Router / Firewall                         │
│              Port forwarding → NAS internal IP                │
└──────────────────────────┬──────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────┐
│                         NAS                                   │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Caddy (reverse proxy)                    │    │
│  │         Automatic HTTPS + HTTP/3 support             │    │
│  └───────┬──────────────┬──────────────┬───────────────┘    │
│          │              │              │                      │
│  ┌───────▼───┐  ┌──────▼──────┐  ┌───▼──────────┐         │
│  │    Web    │  │     API     │  │  Backoffice   │         │
│  │  :3000   │  │    :4000    │  │    :3001      │         │
│  └───────────┘  └──────┬──────┘  └──────────────┘         │
│                         │                                    │
│          ┌──────────────┼──────────────┐                    │
│          │              │              │                      │
│  ┌───────▼───┐  ┌──────▼──────┐  ┌───▼──────────┐         │
│  │ PostgreSQL│  │    Redis    │  │ Meilisearch   │         │
│  │   :5432   │  │    :6379    │  │    :7700      │         │
│  └───────────┘  └─────────────┘  └──────────────┘         │
│                                                              │
│  All services on internal Docker network (zeny-nas)          │
│  Only Caddy exposes ports 80/443 to the host                 │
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
| **TrueNAS** | SCALE 22.12+ | Native Docker/Compose support |
| **Generic Linux** | Any with Docker | Ubuntu Server, Debian, etc. |
| **Raspberry Pi 5** | 8GB model | ARM64 images, slower builds |

### Resource Allocation per Service

Based on the Docker Compose resource limits:

| Service | CPU Limit | Memory Limit |
|---------|-----------|--------------|
| Caddy | 0.25 cores | 128 MB |
| PostgreSQL | 1.0 core | 1024 MB |
| Redis | 0.25 cores | 256 MB |
| Meilisearch | 0.5 cores | 512 MB |
| API | 1.0 core | 1024 MB |
| Web | 0.5 cores | 512 MB |
| Backoffice | 0.5 cores | 512 MB |
| **Total** | **4.0 cores** | **3.9 GB** |

---

## Prerequisites

Before starting, ensure you have:

- [ ] **Docker Engine** 24.0+ installed on the NAS
- [ ] **Docker Compose** v2.20+ (included with Docker Engine)
- [ ] **SSH access** to the NAS (for running commands)
- [ ] **A domain name** pointing to your NAS public IP (or dynamic DNS configured)
- [ ] **Ports 80 and 443** forwarded from your router to the NAS
- [ ] **Git** installed on the NAS (for cloning the repository)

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

### Router Port Forwarding

Forward these ports from your router to the NAS internal IP address:

| External Port | Internal Port | Protocol | Destination |
|---------------|---------------|----------|-------------|
| 80 | 80 | TCP | NAS IP (e.g., 192.168.1.100) |
| 443 | 443 | TCP + UDP | NAS IP (e.g., 192.168.1.100) |

> **UDP on port 443** enables HTTP/3 (QUIC) support. It's optional but recommended.

#### How to Configure (Generic Router)

1. Log into your router admin panel (usually `192.168.1.1`)
2. Find "Port Forwarding", "NAT", or "Virtual Server" settings
3. Create two rules as shown in the table above
4. Save and apply

#### Assign a Static IP to the NAS

To prevent the NAS IP from changing:

1. In your router's DHCP settings, create a **DHCP reservation** for the NAS MAC address
2. Or configure a static IP directly on the NAS network interface

### Dynamic DNS (for Home Connections)

If your ISP assigns a dynamic public IP, set up Dynamic DNS (DDNS):

| Provider | Free Tier | Setup Difficulty |
|----------|-----------|-----------------|
| [DuckDNS](https://www.duckdns.org) | Yes (5 subdomains) | Easy |
| [Cloudflare](https://www.cloudflare.com) | Yes (with own domain) | Medium |
| [No-IP](https://www.noip.com) | Yes (3 hostnames, confirm monthly) | Easy |

#### DuckDNS Example

```bash
# Create account at duckdns.org and get your token
# Add a cron job to update your IP every 5 minutes:
echo "*/5 * * * * curl -s 'https://www.duckdns.org/update?domains=YOUR_SUBDOMAIN&token=YOUR_TOKEN&ip=' > /dev/null" \
  | crontab -
```

#### Cloudflare DDNS (Recommended with Own Domain)

```bash
# Install cloudflare-ddns or use a simple script:
# Create /opt/ddns-update.sh
#!/bin/bash
ZONE_ID="your-zone-id"
RECORD_ID="your-record-id"
API_TOKEN="your-api-token"
DOMAIN="zeny.yourdomain.com"

IP=$(curl -s https://api.ipify.org)
curl -s -X PUT "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/dns_records/$RECORD_ID" \
  -H "Authorization: Bearer $API_TOKEN" \
  -H "Content-Type: application/json" \
  --data "{\"type\":\"A\",\"name\":\"$DOMAIN\",\"content\":\"$IP\",\"ttl\":300}"
```

### Firewall Rules

If your NAS has a built-in firewall (Synology, QNAP), allow inbound traffic:

```text
Allow TCP 80   from any → NAS (HTTP, for ACME challenge)
Allow TCP 443  from any → NAS (HTTPS)
Allow UDP 443  from any → NAS (HTTP/3, optional)
Deny  all other inbound from WAN
```

> **Important:** Do NOT expose PostgreSQL (5432), Redis (6379), or Meilisearch (7700) to the internet. Only Caddy (80/443) should be accessible externally.

---

## DNS Configuration

Point your domain(s) to your NAS public IP. You need either individual A records or a wildcard.

### Option A: Individual Records (Recommended)

| Type | Name | Value | TTL |
|------|------|-------|-----|
| A | `zeny.yourdomain.com` | Your public IP | 300 |
| A | `api.zeny.yourdomain.com` | Your public IP | 300 |
| A | `admin.zeny.yourdomain.com` | Your public IP | 300 |

### Option B: Wildcard Record

| Type | Name | Value | TTL |
|------|------|-------|-----|
| A | `*.zeny.yourdomain.com` | Your public IP | 300 |
| A | `zeny.yourdomain.com` | Your public IP | 300 |

> **Note:** Wildcard records don't cover the apex domain itself, so you still need the base `zeny.yourdomain.com` record.

### Find Your Public IP

```bash
curl -s https://api.ipify.org
# or
curl -s https://ifconfig.me
```

### Verify DNS Propagation

After creating records, verify they resolve correctly:

```bash
# Check each domain
dig +short zeny.yourdomain.com
dig +short api.zeny.yourdomain.com
dig +short admin.zeny.yourdomain.com

# All should return your public IP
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
cd infrastructure/docker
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
```

### Step 5: Generate JWT Keys

```bash
# Generate RSA private key
openssl genrsa -out /tmp/jwt_private.pem 2048

# Extract public key
openssl rsa -in /tmp/jwt_private.pem -pubout -out /tmp/jwt_public.pem

# Convert to single-line format for .env file
echo "JWT_PRIVATE_KEY=$(cat /tmp/jwt_private.pem | sed ':a;N;$!ba;s/\n/\\n/g')"
echo "JWT_PUBLIC_KEY=$(cat /tmp/jwt_public.pem | sed ':a;N;$!ba;s/\n/\\n/g')"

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

### Step 7: Deploy

```bash
# From the repository root
chmod +x scripts/deploy-nas.sh
./scripts/deploy-nas.sh
```

Or deploy manually:

```bash
cd infrastructure/docker

# Build and start all services
docker compose -f docker-compose.nas.yml --env-file .env.nas up -d --build

# Run database migrations
docker compose -f docker-compose.nas.yml --env-file .env.nas exec api bin/zeny eval "Zeny.Release.migrate()"

# (Optional) Seed demo data
docker compose -f docker-compose.nas.yml --env-file .env.nas exec api bin/zeny eval "Zeny.Release.seed()"
```

### Step 8: Verify Deployment

```bash
# Check all containers are running
docker compose -f docker-compose.nas.yml --env-file .env.nas ps

# Check API health
curl -s https://api.yourdomain.com/health | jq .

# Expected response:
# { "status": "ok", "services": { "database": "ok", "redis": "ok", "meilisearch": "ok" } }

# Check web app
curl -sI https://zeny.yourdomain.com | head -5
# Expected: HTTP/2 200

# Check backoffice
curl -sI https://admin.zeny.yourdomain.com | head -5
# Expected: HTTP/2 200
```

---

## SSL Certificate Setup

### How It Works

Caddy handles SSL certificates **automatically**:

1. When Caddy starts, it requests certificates from Let's Encrypt for all configured domains
2. The ACME HTTP-01 challenge is used (requires port 80 accessible from the internet)
3. Certificates are stored in the `nas_caddy_data` Docker volume
4. Renewal happens automatically ~30 days before expiration
5. No manual intervention required

### Requirements for Automatic SSL

- ✅ Ports 80 and 443 forwarded to the NAS
- ✅ DNS records pointing to your public IP
- ✅ Valid email in `ACME_EMAIL` (for expiration notices)
- ✅ Domains are publicly resolvable

### Certificate Storage

Certificates are persisted in the `nas_caddy_data` volume. They survive container restarts and updates.

```bash
# View certificate status
docker compose -f docker-compose.nas.yml --env-file .env.nas exec caddy caddy list-certificates
```

### Using Custom Certificates (Alternative)

If you can't use Let's Encrypt (e.g., internal network only), you can provide your own certificates by modifying the Caddyfile:

```caddyfile
zeny.yourdomain.com {
    tls /path/to/cert.pem /path/to/key.pem
    reverse_proxy web:3000
}
```

### Troubleshooting SSL

See the [Troubleshooting](#ssl-certificate-not-issuing) section below for common SSL issues.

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
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file infrastructure/docker/.env.nas \
  exec -T postgres pg_dump -U zeny -d zeny_prod --format=custom \
  > backups/nas/db-$(date +%Y%m%d-%H%M%S).dump

# Copy uploads volume
docker cp zeny-nas-api:/app/uploads backups/nas/uploads-$(date +%Y%m%d-%H%M%S)

# Copy environment config
cp infrastructure/docker/.env.nas backups/nas/env-$(date +%Y%m%d-%H%M%S).bak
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
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file infrastructure/docker/.env.nas \
  stop api web backoffice

# Restore database
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file infrastructure/docker/.env.nas \
  exec -T postgres pg_restore -U zeny -d zeny_prod --clean --if-exists \
  < backups/nas/db-YYYY-MM-DD-HHMMSS.dump

# Restore uploads
docker cp backups/nas/uploads-YYYY-MM-DD-HHMMSS/. zeny-nas-api:/app/uploads/

# Restart services
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file infrastructure/docker/.env.nas \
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
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file infrastructure/docker/.env.nas \
  exec postgres createdb -U zeny zeny_test_restore

docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file infrastructure/docker/.env.nas \
  exec -T postgres pg_restore -U zeny -d zeny_test_restore \
  < backups/nas/db-latest.dump

# Verify data
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file infrastructure/docker/.env.nas \
  exec postgres psql -U zeny -d zeny_test_restore -c "SELECT count(*) FROM users;"

# Clean up
docker compose -f infrastructure/docker/docker-compose.nas.yml --env-file infrastructure/docker/.env.nas \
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
cd infrastructure/docker

# Follow all service logs
docker compose -f docker-compose.nas.yml --env-file .env.nas logs -f

# Follow specific service
docker compose -f docker-compose.nas.yml --env-file .env.nas logs -f api
docker compose -f docker-compose.nas.yml --env-file .env.nas logs -f caddy

# Last 100 lines from API
docker compose -f docker-compose.nas.yml --env-file .env.nas logs --tail=100 api
```

### Resource Usage

```bash
# Real-time resource usage
docker stats --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}"

# Check disk usage of volumes
docker system df -v | grep zeny-nas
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

### SSL Certificate Not Issuing

**Symptoms:** Browser shows "connection not secure" or certificate errors.

**Causes and fixes:**

1. **Port 80 not accessible from internet**
   ```bash
   # Test from outside your network (use a phone on mobile data):
   curl -v http://zeny.yourdomain.com
   # Or use an online port checker: https://www.yougetsignal.com/tools/open-ports/
   ```
   Fix: Verify router port forwarding rules.

2. **DNS not propagated**
   ```bash
   dig +short zeny.yourdomain.com
   # Should return your public IP
   ```
   Fix: Wait for propagation (up to 48h) or reduce TTL.

3. **Rate limited by Let's Encrypt**
   - Let's Encrypt allows 5 failed validations per hour per domain.
   - Fix: Wait 1 hour, then fix the underlying issue before retrying.

4. **Check Caddy logs for details**
   ```bash
   docker compose -f docker-compose.nas.yml --env-file .env.nas logs caddy | grep -i "error\|tls\|acme"
   ```

### Database Connection Errors

**Symptoms:** API returns 503, health check shows database "error".

```bash
# Check PostgreSQL is running
docker compose -f docker-compose.nas.yml --env-file .env.nas ps postgres

# Check PostgreSQL logs
docker compose -f docker-compose.nas.yml --env-file .env.nas logs --tail=50 postgres

# Test connection manually
docker compose -f docker-compose.nas.yml --env-file .env.nas exec postgres \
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
   docker compose -f docker-compose.nas.yml --env-file .env.nas exec postgres \
     psql -U zeny -d zeny_prod -c "SELECT * FROM pg_stat_activity WHERE state = 'active';"
   ```

4. **Restart services** (clears accumulated memory pressure)
   ```bash
   docker compose -f docker-compose.nas.yml --env-file .env.nas restart
   ```

### Container Won't Start

```bash
# Check container status and exit codes
docker compose -f docker-compose.nas.yml --env-file .env.nas ps -a

# Check specific container logs
docker compose -f docker-compose.nas.yml --env-file .env.nas logs api

# Common causes:
# - Missing required env vars → check .env.nas has all REQUIRED values
# - Port conflict → check nothing else uses 80/443
# - Volume permissions → ensure Docker has write access to volume paths
```

### Caddy Logs Show CORS Errors

If the web app can't reach the API:

```bash
# Verify API_DOMAIN matches what the web app expects
grep API_DOMAIN .env.nas
grep NEXT_PUBLIC_API_URL .env.nas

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
cd infrastructure/docker
docker compose -f docker-compose.nas.yml --env-file .env.nas build

# Restart with new images
docker compose -f docker-compose.nas.yml --env-file .env.nas up -d

# Run any new migrations
docker compose -f docker-compose.nas.yml --env-file .env.nas exec api bin/zeny eval "Zeny.Release.migrate()"
```

### Rollback

If an update causes issues:

```bash
# Check git log for the previous working commit
git log --oneline -5

# Roll back to previous commit
git checkout <previous-commit-hash>

# Rebuild and restart
cd infrastructure/docker
docker compose -f docker-compose.nas.yml --env-file .env.nas up -d --build

# If database migrations need rollback:
docker compose -f docker-compose.nas.yml --env-file .env.nas exec api \
  bin/zeny eval "Zeny.Release.rollback(Zeny.Repo, 1)"
```

---

## File Reference

| File | Purpose |
|------|---------|
| `infrastructure/docker/docker-compose.nas.yml` | Docker Compose for NAS deployment |
| `infrastructure/docker/Caddyfile.nas` | Caddy reverse proxy configuration |
| `infrastructure/docker/.env.nas.example` | Environment variable template |
| `infrastructure/docker/.env.nas` | Your local configuration (git-ignored) |
| `scripts/deploy-nas.sh` | Automated deployment script |
| `scripts/backup-nas.sh` | Automated backup script |
| `scripts/restore-nas.sh` | Restore from backup script |
