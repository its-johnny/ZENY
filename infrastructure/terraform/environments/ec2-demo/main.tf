# =============================================================================
# ZENY — Lightweight EC2 Demo Deployment
# Requirement: 52.4 — Production environment uses managed cloud services
#
# Single EC2 instance running Docker Compose with AWS managed services.
# Designed for TFG demo — cheap, simple, functional.
#
# Estimated cost: ~$50-80/month
#   - EC2 t3.medium:     ~$30/month
#   - RDS db.t3.micro:   ~$15/month
#   - ElastiCache micro: ~$12/month
#   - S3 + EIP:          ~$5/month
#
# Usage:
#   cd infrastructure/terraform/environments/ec2-demo
#   terraform init
#   terraform plan -out=plan.tfplan
#   terraform apply plan.tfplan
# =============================================================================

terraform {
  required_version = ">= 1.6"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.40"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "zeny"
      Environment = "demo"
      ManagedBy   = "terraform"
      Purpose     = "tfg-demo"
    }
  }
}

# -----------------------------------------------------------------------------
# Data Sources
# -----------------------------------------------------------------------------

data "aws_ami" "amazon_linux_2023" {
  most_recent = true
  owners      = ["amazon"]

  filter {
    name   = "name"
    values = ["al2023-ami-2023.*-x86_64"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

data "aws_availability_zones" "available" {
  state = "available"
}

# -----------------------------------------------------------------------------
# VPC (default VPC for simplicity)
# -----------------------------------------------------------------------------

resource "aws_default_vpc" "default" {
  tags = {
    Name = "zeny-demo-default-vpc"
  }
}

resource "aws_default_subnet" "default_az1" {
  availability_zone = data.aws_availability_zones.available.names[0]
}

resource "aws_default_subnet" "default_az2" {
  availability_zone = data.aws_availability_zones.available.names[1]
}

# -----------------------------------------------------------------------------
# Security Groups
# -----------------------------------------------------------------------------

resource "aws_security_group" "ec2" {
  name        = "zeny-demo-ec2"
  description = "Security group for ZENY demo EC2 instance"
  vpc_id      = aws_default_vpc.default.id

  # HTTP
  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
    description = "HTTP for Caddy redirect"
  }

  # HTTPS
  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
    description = "HTTPS for Caddy"
  }

  # SSH (restricted)
  ingress {
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.allowed_ssh_cidr]
    description = "SSH from allowed IP only"
  }

  # All outbound
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
    description = "All outbound traffic"
  }

  tags = {
    Name = "zeny-demo-ec2-sg"
  }
}

resource "aws_security_group" "rds" {
  name        = "zeny-demo-rds"
  description = "Security group for ZENY demo RDS"
  vpc_id      = aws_default_vpc.default.id

  ingress {
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.ec2.id]
    description     = "PostgreSQL from EC2 only"
  }

  tags = {
    Name = "zeny-demo-rds-sg"
  }
}

resource "aws_security_group" "redis" {
  name        = "zeny-demo-redis"
  description = "Security group for ZENY demo ElastiCache"
  vpc_id      = aws_default_vpc.default.id

  ingress {
    from_port       = 6379
    to_port         = 6379
    protocol        = "tcp"
    security_groups = [aws_security_group.ec2.id]
    description     = "Redis from EC2 only"
  }

  tags = {
    Name = "zeny-demo-redis-sg"
  }
}

# -----------------------------------------------------------------------------
# EC2 Instance
# -----------------------------------------------------------------------------

resource "aws_instance" "demo" {
  ami                    = data.aws_ami.amazon_linux_2023.id
  instance_type          = var.instance_type
  key_name               = var.ssh_key_name
  vpc_security_group_ids = [aws_security_group.ec2.id]
  subnet_id              = aws_default_subnet.default_az1.id

  root_block_device {
    volume_size = 30
    volume_type = "gp3"
    encrypted   = true
  }

  user_data = <<-EOF
    #!/bin/bash
    set -e

    # Update system
    dnf update -y

    # Install Docker
    dnf install -y docker
    systemctl enable docker
    systemctl start docker

    # Install Docker Compose v2
    mkdir -p /usr/local/lib/docker/cli-plugins
    curl -SL "https://github.com/docker/compose/releases/latest/download/docker-compose-linux-x86_64" \
      -o /usr/local/lib/docker/cli-plugins/docker-compose
    chmod +x /usr/local/lib/docker/cli-plugins/docker-compose

    # Install git for deployments
    dnf install -y git

    # Add ec2-user to docker group
    usermod -aG docker ec2-user

    # Create app directory
    mkdir -p /opt/zeny
    chown ec2-user:ec2-user /opt/zeny

    echo "ZENY demo instance ready" > /opt/zeny/.setup-complete
  EOF

  tags = {
    Name = "zeny-demo"
  }
}

# Elastic IP for stable public address
resource "aws_eip" "demo" {
  instance = aws_instance.demo.id
  domain   = "vpc"

  tags = {
    Name = "zeny-demo-eip"
  }
}

# -----------------------------------------------------------------------------
# RDS PostgreSQL (single-AZ, minimal)
# -----------------------------------------------------------------------------

resource "aws_db_subnet_group" "demo" {
  name = "zeny-demo"
  subnet_ids = [
    aws_default_subnet.default_az1.id,
    aws_default_subnet.default_az2.id,
  ]

  tags = {
    Name = "zeny-demo-db-subnet"
  }
}

resource "aws_db_instance" "demo" {
  identifier     = "zeny-demo"
  engine         = "postgres"
  engine_version = "16.4"
  instance_class = "db.t3.micro"

  allocated_storage     = 20
  max_allocated_storage = 50
  storage_type          = "gp3"
  storage_encrypted     = true

  db_name  = "zeny_demo"
  username = "zeny"
  password = var.db_password

  vpc_security_group_ids = [aws_security_group.rds.id]
  db_subnet_group_name   = aws_db_subnet_group.demo.name

  # Demo settings — no HA needed
  multi_az               = false
  publicly_accessible    = false
  skip_final_snapshot    = true
  deletion_protection    = false
  backup_retention_period = 1

  tags = {
    Name = "zeny-demo-postgres"
  }
}

# -----------------------------------------------------------------------------
# ElastiCache Redis (single node, minimal)
# -----------------------------------------------------------------------------

resource "aws_elasticache_subnet_group" "demo" {
  name = "zeny-demo"
  subnet_ids = [
    aws_default_subnet.default_az1.id,
    aws_default_subnet.default_az2.id,
  ]
}

resource "aws_elasticache_cluster" "demo" {
  cluster_id           = "zeny-demo"
  engine               = "redis"
  engine_version       = "7.1"
  node_type            = "cache.t3.micro"
  num_cache_nodes      = 1
  parameter_group_name = "default.redis7"
  port                 = 6379

  security_group_ids = [aws_security_group.redis.id]
  subnet_group_name  = aws_elasticache_subnet_group.demo.name

  tags = {
    Name = "zeny-demo-redis"
  }
}

# -----------------------------------------------------------------------------
# S3 Bucket for uploads
# -----------------------------------------------------------------------------

resource "aws_s3_bucket" "uploads" {
  bucket = "zeny-demo-uploads-${random_id.bucket_suffix.hex}"

  tags = {
    Name = "zeny-demo-uploads"
  }
}

resource "random_id" "bucket_suffix" {
  byte_length = 4
}

resource "aws_s3_bucket_versioning" "uploads" {
  bucket = aws_s3_bucket.uploads.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "uploads" {
  bucket = aws_s3_bucket.uploads.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "uploads" {
  bucket = aws_s3_bucket.uploads.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
