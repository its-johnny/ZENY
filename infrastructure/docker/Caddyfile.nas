# =============================================================================
# ZENY — Caddy Reverse Proxy Configuration for NAS Deployment
# Automatic HTTPS via Let's Encrypt with zero configuration
#
# Domains are injected via environment variables:
#   ZENY_DOMAIN  — public web app (default: zeny.example.com)
#   ADMIN_DOMAIN — optional admin alias served by the unified web app
#   API_DOMAIN   — backend API (default: api.zeny.example.com)
#   ACME_EMAIL   — email for Let's Encrypt registration
# =============================================================================

{
	# Global options
	email {$ACME_EMAIL}

	# Enable admin API for health checks (localhost only)
	admin :2019

	# Reduce log verbosity for NAS
	log {
		level WARN
	}
}

# ---------------------------------------------------------------------------
# Web Application — Public site and dashboard
# ---------------------------------------------------------------------------
{$ZENY_DOMAIN} {
	reverse_proxy web:3000

	# Security headers
	header {
		X-Content-Type-Options "nosniff"
		X-Frame-Options "DENY"
		Referrer-Policy "strict-origin-when-cross-origin"
		Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
		-Server
	}

	# Gzip compression
	encode gzip zstd

	log {
		output file /data/logs/web.log {
			roll_size 10mb
			roll_keep 3
		}
	}
}

# ---------------------------------------------------------------------------
# Admin alias — unified web app /backoffice namespace
# ---------------------------------------------------------------------------
{$ADMIN_DOMAIN} {
	reverse_proxy web:3000

	# Security headers
	header {
		X-Content-Type-Options "nosniff"
		X-Frame-Options "SAMEORIGIN"
		Referrer-Policy "strict-origin-when-cross-origin"
		Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
		-Server
	}

	encode gzip zstd

	log {
		output file /data/logs/admin.log {
			roll_size 10mb
			roll_keep 3
		}
	}
}

# ---------------------------------------------------------------------------
# API — Backend GraphQL and REST endpoints
# ---------------------------------------------------------------------------
{$API_DOMAIN} {
	reverse_proxy api:4000

	# Security headers
	header {
		X-Content-Type-Options "nosniff"
		X-Frame-Options "DENY"
		Referrer-Policy "strict-origin-when-cross-origin"
		Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
		-Server
	}

	# CORS headers for API
	@cors_preflight method OPTIONS
	handle @cors_preflight {
		header Access-Control-Allow-Origin "{$ZENY_DOMAIN}"
		header Access-Control-Allow-Methods "GET, POST, PUT, DELETE, OPTIONS"
		header Access-Control-Allow-Headers "Authorization, Content-Type, X-Requested-With"
		header Access-Control-Max-Age "86400"
		respond "" 204
	}

	encode gzip zstd

	log {
		output file /data/logs/api.log {
			roll_size 10mb
			roll_keep 3
		}
	}
}
