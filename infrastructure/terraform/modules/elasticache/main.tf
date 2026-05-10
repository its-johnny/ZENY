# ElastiCache Redis Module — Managed Redis cluster for ZENY
# Requirements: 52.4 — Production uses managed cloud services
#
# Used for:
# - Session storage and rate limiting (Hammer)
# - Caching (event data, user sessions)
# - Distributed locks (Oban, ticket purchase)
# - PubSub (Phoenix Channels adapter)

resource "aws_elasticache_subnet_group" "main" {
  name       = "${var.cluster_id}-subnet-group"
  subnet_ids = var.subnet_ids
}

resource "aws_security_group" "redis" {
  name_prefix = "${var.cluster_id}-redis-"
  vpc_id      = var.vpc_id
  description = "ElastiCache Redis security group"

  ingress {
    from_port       = 6379
    to_port         = 6379
    protocol        = "tcp"
    security_groups = var.allowed_security_groups
    description     = "Redis from EKS nodes"
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
    description = "Allow all outbound"
  }

  tags = {
    Name = "${var.cluster_id}-redis-sg"
  }
}

resource "aws_elasticache_parameter_group" "main" {
  name   = "${var.cluster_id}-redis7"
  family = "redis7"

  # Optimized for ZENY workload
  parameter {
    name  = "maxmemory-policy"
    value = "allkeys-lru"
  }

  parameter {
    name  = "notify-keyspace-events"
    value = "Ex" # Expired events for session cleanup
  }

  parameter {
    name  = "timeout"
    value = "300" # Close idle connections after 5 min
  }
}

resource "aws_elasticache_replication_group" "main" {
  replication_group_id = var.cluster_id
  description          = "ZENY Redis cluster - ${var.environment}"

  engine               = "redis"
  engine_version       = var.engine_version
  node_type            = var.node_type
  num_cache_clusters   = var.num_cache_nodes
  port                 = 6379
  parameter_group_name = aws_elasticache_parameter_group.main.name

  subnet_group_name  = aws_elasticache_subnet_group.main.name
  security_group_ids = [aws_security_group.redis.id]

  # High availability
  automatic_failover_enabled = var.automatic_failover
  multi_az_enabled           = var.automatic_failover

  # Encryption
  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  auth_token                 = var.auth_token

  # Maintenance
  maintenance_window       = "sun:05:00-sun:06:00"
  snapshot_retention_limit = 7
  snapshot_window          = "03:00-04:00"

  # Upgrades
  auto_minor_version_upgrade = true
  apply_immediately          = false

  tags = {
    Name = "${var.cluster_id}-redis"
  }
}
