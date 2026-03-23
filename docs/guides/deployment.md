# Deployment Guide

> **Status**: stub — to be written during Phase 7 (Infrastructure & performance).

## Planned content

- Environment configuration (staging vs production)
- Docker image build and push
- Kubernetes deployment (reference manifests in `infrastructure/k8s/`)
- Database migrations in production (`mix ecto.migrate`)
- EAS Build for mobile apps (Expo)
- GitHub Actions CI/CD pipeline overview
- Rollback procedure
- Environment variables and secrets management

## Current reference

CI/CD pipeline: `.github/workflows/`
Kubernetes manifests: `infrastructure/k8s/`
Docker Compose (local): `infrastructure/docker/`
