# Manual Técnico — ZENY Platform

> Documento técnico dirigido a administradores de sistemas y desarrolladores responsables del despliegue, configuración y mantenimiento de la plataforma ZENY.

---

## Tabla de Contenidos

1. [Requisitos del Sistema y Prerrequisitos](#1-requisitos-del-sistema-y-prerrequisitos)
2. [Guía de Instalación](#2-guía-de-instalación)
3. [Administración del Sistema](#3-administración-del-sistema)
4. [Referencia de la API](#4-referencia-de-la-api)

---

## 1. Requisitos del Sistema y Prerrequisitos

### 1.1 Requisitos de Hardware

#### Desarrollo local

| Recurso | Mínimo | Recomendado |
|---------|--------|-------------|
| RAM | 8 GB | 16 GB |
| Disco | 20 GB libres | 50 GB SSD |
| CPU | Cualquier CPU moderno (x86_64) | 4+ núcleos |

> **Nota:** El entorno de desarrollo ejecuta Docker (PostgreSQL, Redis, Meilisearch, Mailhog), el servidor Phoenix (API), y al menos una aplicación frontend simultáneamente.

#### Despliegue en NAS

| Recurso | Mínimo | Recomendado |
|---------|--------|-------------|
| RAM | 4 GB | 8 GB |
| Disco | 20 GB libres | 50 GB SSD/NVMe |
| CPU | 2 núcleos (x86_64 o ARM64) | 4 núcleos |
| Red | 10 Mbps subida | 50 Mbps subida |

**Dispositivos compatibles:**

- Synology DS920+ (o superior con DSM 7.0+)
- QNAP TS-453D (o superior con QTS 5.0+)
- TrueNAS SCALE 22.12+
- Raspberry Pi 5 (modelo 8 GB, imágenes ARM64)
- Cualquier servidor Linux con Docker Engine

#### Despliegue en AWS

| Escenario | Instancia | Especificaciones |
|-----------|-----------|------------------|
| Instancia única (demo/staging) | t3.medium EC2 | 2 vCPU, 4 GB RAM |
| Producción (escalable) | EKS (managed node groups) | 3-20 pods, HPA, ALB |

Para producción se recomienda la arquitectura completa con EKS, RDS Multi-AZ, ElastiCache y CloudFront CDN. Consultar `docs/AWS_DEPLOYMENT.md` para detalles de costes y configuración.

---

### 1.2 Requisitos de Software

#### Herramientas base (todos los entornos)

| Herramienta | Versión | Propósito |
|-------------|---------|-----------|
| Docker Desktop | 4.x+ (Windows/macOS) | Contenedores de servicios |
| Docker Engine | 24+ (Linux/NAS) | Contenedores de servicios |
| Docker Compose | v2 | Orquestación de servicios locales |
| Node.js | 20 LTS | Runtime frontend y herramientas |
| pnpm | 9+ | Gestor de paquetes del workspace |
| Git | 2.40+ | Control de versiones |

#### Desarrollo backend (WSL2 en Windows, nativo en Linux/macOS)

| Herramienta | Versión | Propósito |
|-------------|---------|-----------|
| Erlang/OTP | 27 | Runtime del backend |
| Elixir | 1.17+ | Lenguaje del backend |
| PostgreSQL client (psql) | 16+ | Depuración y consultas directas |

> **Windows:** El backend Elixir/Phoenix se ejecuta exclusivamente dentro de WSL2 (Ubuntu 22.04+). Todos los comandos `mix` deben invocarse mediante `bash run_in_api.sh mix <comando>`. Nunca ejecutar `mix` directamente desde PowerShell.

#### Desarrollo móvil

| Herramienta | Versión | Plataforma | Propósito |
|-------------|---------|------------|-----------|
| Expo CLI | Última (`npx expo`) | Todas | Desarrollo y build de apps móviles |
| Xcode | 15+ | macOS únicamente | Compilación iOS y simulador |
| Android Studio | SDK 34+ | Todas | Compilación Android y emulador |

> **Nota:** Para desarrollo exclusivamente web/backend, las herramientas móviles no son necesarias.

---

### 1.3 Requisitos de Red

#### Desarrollo local

| Puerto | Servicio | Descripción |
|--------|----------|-------------|
| 3000 | Web (Next.js) | Plataforma pública y dashboard |
| 3001 | Backoffice (Next.js) | Panel de administración |
| 4000 | API (Phoenix) | Backend GraphQL y REST |
| 5432 | PostgreSQL | Base de datos principal |
| 6379 | Redis | Caché, rate limiting, sesiones |
| 7700 | Meilisearch | Motor de búsqueda full-text |
| 8025 | Mailhog (UI) | Testing de emails (UI web) |

Todos los puertos son locales (`localhost`). No se requiere acceso a internet para el desarrollo básico, salvo para descargar dependencias.

#### Despliegue en NAS

| Requisito | Detalle |
|-----------|---------|
| Puertos 80/443 | Redirigidos desde el router hacia la IP interna del NAS |
| DNS | Registro A apuntando a la IP pública (o DDNS configurado) |
| Protocolo | TCP para HTTP/HTTPS; UDP 443 opcional para HTTP/3 (QUIC) |

> **Seguridad:** Solo Caddy (puertos 80/443) debe estar expuesto a internet. PostgreSQL, Redis y Meilisearch permanecen en la red interna de Docker.

#### Despliegue en AWS

| Componente | Configuración |
|------------|---------------|
| VPC | Subnets públicas y privadas en 3 AZs |
| ALB (Application Load Balancer) | Terminación TLS, enrutamiento a servicios |
| Security Groups | Reglas restrictivas por servicio |
| NAT Gateway | Acceso a internet desde subnets privadas |

Consultar `infrastructure/terraform/` para la definición completa de la infraestructura de red.

---

### 1.4 Cuentas y Servicios Externos (opcionales para desarrollo)

Los siguientes servicios son **opcionales** durante el desarrollo local. ZENY proporciona alternativas locales para cada uno:

| Servicio | Uso | Alternativa local | Producción |
|----------|-----|-------------------|------------|
| **Stripe** (modo test) | Procesamiento de pagos | Fake PaymentIntent determinista | Stripe live mode |
| **Twilio** (modo test) | Envío de SMS (OTP, notificaciones) | Logs en consola | Twilio producción |
| **S3-compatible storage** | Almacenamiento de archivos (avatares, logos) | MinIO (contenedor Docker) | AWS S3 + CloudFront |
| **SMTP** | Envío de emails | Mailhog (puerto 8025) | Cualquier proveedor SMTP (SES, Gmail, etc.) |

#### Configuración de Stripe (modo test)

1. Crear cuenta en [stripe.com](https://stripe.com)
2. Obtener claves de test (`pk_test_...`, `sk_test_...`)
3. Configurar webhook endpoint con `stripe listen --forward-to http://localhost:4000/api/v1/webhooks/stripe`
4. Añadir claves a `.env`:
   ```env
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```

#### Configuración de Twilio (modo test)

1. Crear cuenta en [twilio.com](https://www.twilio.com)
2. Obtener SID, Auth Token y número de teléfono de test
3. Añadir a `.env`:
   ```env
   TWILIO_ACCOUNT_SID=AC...
   TWILIO_AUTH_TOKEN=...
   TWILIO_PHONE_NUMBER=+1...
   ```

#### Almacenamiento S3 (MinIO local)

MinIO se incluye opcionalmente en el Docker Compose de desarrollo. Para producción, configurar:
```env
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_S3_BUCKET=zeny-uploads
AWS_REGION=eu-west-1
```

#### SMTP (Mailhog local)

En desarrollo, todos los emails se capturan en Mailhog (UI en `http://localhost:8025`). Para producción:
```env
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USERNAME=...
SMTP_PASSWORD=...
```

---

## 2. Guía de Instalación

### 2.1 Desarrollo Local (paso a paso)

Instrucciones completas para levantar el entorno de desarrollo en una máquina Windows con WSL2 (o Linux/macOS nativo).

#### Paso 1: Clonar el repositorio

```bash
# Entrega local o repositorio privado final:
# git clone <URL_DEL_REPOSITORIO_PRIVADO_ZENY>
cd ZENY
```

#### Paso 2: Configurar variables de entorno

```bash
cp .env.example .env
```

Editar `.env` con los valores necesarios. Para desarrollo local, la mayoría de valores por defecto funcionan directamente. Los únicos que requieren generación manual son:

```bash
# Generar SECRET_KEY_BASE
bash run_in_api.sh mix phx.gen.secret

# Generar ENCRYPTION_KEY (32 bytes, base64)
openssl rand -base64 32
```

Pegar los valores generados en el archivo `.env`.

#### Paso 3: Iniciar servicios Docker

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

Esto levanta PostgreSQL, Redis, Meilisearch, Mailhog, Prometheus, Grafana y Jaeger. Verificar que todos los contenedores están sanos:

```bash
docker compose -f infrastructure/docker/docker-compose.yml ps
```

#### Paso 4: Instalar dependencias del frontend

```bash
pnpm install
```

#### Paso 5: Configurar la base de datos (en WSL)

```bash
bash run_in_api.sh mix ecto.setup
```

Este comando ejecuta secuencialmente:

1. `mix ecto.create` — crea la base de datos `zeny_dev`
2. `mix ecto.migrate` — aplica todas las migraciones
3. `mix run priv/repo/seeds.exs` — inserta datos de desarrollo

#### Paso 6: Iniciar la API

```bash
bash run_in_api.sh mix phx.server
```

La API estará disponible en `http://localhost:4000`.

#### Paso 7: Iniciar la aplicación web

```bash
pnpm exec nx run web:dev
```

Disponible en `http://localhost:3000`.

#### Paso 8: Iniciar el backoffice

```bash
pnpm exec nx run backoffice:dev
```

Disponible en `http://localhost:3001`.

#### Paso 9: Verificar la instalación

| Verificación | URL / Comando |
|--------------|---------------|
| Health check de la API | `curl http://localhost:4000/health` |
| GraphiQL (explorador GraphQL) | `http://localhost:4000/graphiql` |
| Web carga correctamente | `http://localhost:3000` |
| Backoffice carga correctamente | `http://localhost:3001` |
| Compilación sin warnings | `bash run_in_api.sh mix compile --warnings-as-errors` |
| Tests rápidos pasan | `bash run_in_api.sh mix test.fast` |

#### Paso 10: Cargar datos de demostración (opcional)

```bash
bash run_in_api.sh mix seed.demo
```

Esto crea un conjunto completo de datos de ejemplo: 10 usuarios, 4 empresas, 7 recintos y 19 eventos en distintos estados de visibilidad. Los datos son idempotentes y seguros para re-ejecutar.

---

### 2.2 Despliegue en NAS (paso a paso)

Instrucciones para desplegar ZENY en un NAS doméstico (Synology, QNAP, TrueNAS o cualquier Linux con Docker).

> **Referencia completa:** `docs/NAS_DEPLOYMENT.md` contiene guía extendida con troubleshooting, backups y monitorización.

#### Paso 1: Instalar Docker en el NAS

| Plataforma | Método de instalación |
|------------|----------------------|
| Synology DSM 7.0+ | Package Center → "Container Manager" |
| QNAP QTS 5.0+ | App Center → "Container Station" |
| TrueNAS SCALE | Soporte nativo de Docker/Compose |
| Linux genérico | `apt install docker.io docker-compose-plugin` |

Verificar la instalación:

```bash
docker --version          # Docker 24.0+
docker compose version    # Docker Compose v2.20+
```

#### Paso 2: Clonar el repositorio o copiar archivos de despliegue

```bash
# Opción A: Clonar repositorio completo
# git clone <URL_DEL_REPOSITORIO_PRIVADO_ZENY>
cd ZENY

# Opción B: Copiar solo los archivos necesarios
# - infrastructure/docker/docker-compose.nas.yml
# - infrastructure/docker/Caddyfile.nas
# - .env.nas.example
```

#### Paso 3: Configurar variables de entorno

```bash
cp .env.nas.example .env.nas
```

Editar `.env.nas` con los valores de producción:

```env
# Dominios (obligatorio)
ZENY_DOMAIN=zeny.tudominio.com
ADMIN_DOMAIN=admin.zeny.tudominio.com
API_DOMAIN=api.zeny.tudominio.com
ACME_EMAIL=tu-email@ejemplo.com

# Secretos (generar con los comandos indicados)
POSTGRES_PASSWORD=<openssl rand -base64 32>
SECRET_KEY_BASE=<openssl rand -base64 64>
MEILISEARCH_MASTER_KEY=<openssl rand -hex 16>
JWT_PRIVATE_KEY=<contenido de clave RSA 2048, escapado en una línea>
JWT_PUBLIC_KEY=<contenido de clave pública RSA, escapado en una línea>
```

Generar claves JWT:

```bash
openssl genrsa -out /tmp/jwt_private.pem 2048
openssl rsa -in /tmp/jwt_private.pem -pubout -out /tmp/jwt_public.pem
# Convertir a formato de una línea para .env
cat /tmp/jwt_private.pem | sed ':a;N;$!ba;s/\n/\\n/g'
cat /tmp/jwt_public.pem | sed ':a;N;$!ba;s/\n/\\n/g'
rm /tmp/jwt_private.pem /tmp/jwt_public.pem
```

#### Paso 4: Desplegar con Docker Compose

```bash
docker compose -f docker-compose.nas.yml --env-file .env.nas up -d --build
```

O utilizar el script automatizado:

```bash
chmod +x scripts/deploy-nas.sh
./scripts/deploy-nas.sh
```

#### Paso 5: Configurar redirección de puertos en el router

| Puerto externo | Puerto interno | Protocolo | Destino |
|----------------|----------------|-----------|---------|
| 80 | 80 | TCP | IP interna del NAS |
| 443 | 443 | TCP + UDP | IP interna del NAS |

> **UDP en puerto 443** habilita HTTP/3 (QUIC). Es opcional pero recomendado.

#### Paso 6: Configurar registro DNS

Crear registros A apuntando a la IP pública del NAS (o configurar DDNS):

| Tipo | Nombre | Valor |
|------|--------|-------|
| A | `zeny.tudominio.com` | IP pública |
| A | `api.zeny.tudominio.com` | IP pública |
| A | `admin.zeny.tudominio.com` | IP pública |

Verificar propagación:

```bash
dig +short zeny.tudominio.com
dig +short api.zeny.tudominio.com
```

#### Paso 7: Verificar certificado SSL

Caddy aprovisiona certificados Let's Encrypt automáticamente al arrancar. Requisitos:

- Puerto 80 accesible desde internet (challenge HTTP-01)
- DNS resolviendo correctamente a la IP pública
- Email válido en `ACME_EMAIL`

Verificar:

```bash
curl -sI https://api.tudominio.com/health | head -5
# Esperado: HTTP/2 200
```

#### Paso 8: Ejecutar migración inicial y seed

```bash
# Migraciones
docker compose -f docker-compose.nas.yml --env-file .env.nas \
  exec api bin/zeny eval "Zeny.Release.migrate()"

# Seed de producción (crea SUPERADMIN)
docker compose -f docker-compose.nas.yml --env-file .env.nas \
  exec api bin/zeny eval "Zeny.Release.seed()"

# Seed de demo (opcional, para presentaciones)
docker compose -f docker-compose.nas.yml --env-file .env.nas \
  exec api bin/zeny eval "Zeny.Release.seed_demo()"
```

---

### 2.3 Despliegue en AWS (resumen)

ZENY ofrece dos opciones de despliegue en AWS, definidas como Infrastructure as Code en `infrastructure/terraform/`.

| Opción | Coste mensual | Caso de uso | Complejidad |
|--------|---------------|-------------|-------------|
| EC2 Demo (instancia única) | ~$66/mes | Demos, TFG, staging | Baja-Media |
| EKS Producción (cluster completo) | ~$2,152/mes | Producción con >100 usuarios | Alta |

#### Flujo de despliegue con Terraform

```bash
cd infrastructure/terraform/environments/ec2-demo  # o el entorno deseado

# 1. Inicializar providers y módulos
terraform init

# 2. Revisar plan de cambios
terraform plan -var-file="terraform.tfvars"

# 3. Aplicar infraestructura
terraform apply -var-file="terraform.tfvars"
```

#### Componentes desplegados (EC2 Demo)

- EC2 t3.medium con Docker Compose + Caddy (auto-SSL)
- RDS PostgreSQL db.t3.micro (Single-AZ)
- ElastiCache Redis cache.t3.micro (nodo único)
- S3 para almacenamiento de archivos
- Elastic IP + Security Groups

#### Componentes desplegados (EKS Producción)

- EKS con managed node groups (3-20 pods, HPA)
- RDS PostgreSQL Multi-AZ + 2 read replicas
- ElastiCache Redis (3 nodos, failover automático)
- S3 + CloudFront CDN
- ALB con terminación TLS
- Secrets Manager con rotación automática
- CloudWatch + SNS para alertas

> **Documentación detallada:** Consultar `docs/AWS_DEPLOYMENT.md` para la comparativa completa de opciones, instrucciones paso a paso y estimaciones de coste desglosadas. El código Terraform completo se encuentra en `infrastructure/terraform/`.

---

### 2.4 Variables de Entorno

Referencia completa de todas las variables de entorno utilizadas por la plataforma ZENY. Consultar `.env.example` para la plantilla con valores por defecto.

#### Base de Datos

| Variable | Descripción | Requerida | Valor por defecto | Ejemplo |
|----------|-------------|-----------|-------------------|---------|
| `DATABASE_URL` | URL de conexión PostgreSQL | Sí | — | `postgresql://postgres:postgres@localhost:5432/zeny_dev` |
| `DATABASE_POOL_SIZE` | Tamaño del pool de conexiones | No | `10` | `10` |

#### Redis

| Variable | Descripción | Requerida | Valor por defecto | Ejemplo |
|----------|-------------|-----------|-------------------|---------|
| `REDIS_URL` | URL de conexión Redis | Sí | — | `redis://localhost:6379/0` |

#### Autenticación (JWT y claves)

| Variable | Descripción | Requerida | Valor por defecto | Ejemplo |
|----------|-------------|-----------|-------------------|---------|
| `SECRET_KEY_BASE` | Clave secreta de Phoenix (firma de cookies, CSRF) | Sí | — | Generar con `mix phx.gen.secret` |
| `JWT_SECRET` | Secreto para firma de tokens JWT | Sí | — | String aleatorio seguro |
| `JWT_ACCESS_TOKEN_TTL` | Tiempo de vida del access token (segundos) | No | `900` (15 min) | `900` |
| `JWT_REFRESH_TOKEN_TTL` | Tiempo de vida del refresh token (segundos) | No | `604800` (7 días) | `604800` |
| `ENCRYPTION_KEY` | Clave AES para cifrado de secretos 2FA (32 bytes, base64) | Sí | — | `openssl rand -base64 32` |

#### Servicios Externos — Stripe (Pagos)

| Variable | Descripción | Requerida | Valor por defecto | Ejemplo |
|----------|-------------|-----------|-------------------|---------|
| `STRIPE_PUBLIC_KEY` | Clave pública de Stripe | No* | — | `pk_test_...` |
| `STRIPE_SECRET_KEY` | Clave secreta de Stripe | No* | — | `sk_test_...` |
| `STRIPE_WEBHOOK_SECRET` | Secreto para verificar webhooks de Stripe | No* | — | `whsec_...` |
| `STRIPE_PUBLISHABLE_KEY` | Alias de `STRIPE_PUBLIC_KEY` (ergonomía frontend) | No | — | `pk_test_...` |
| `STRIPE_MOCK_MODE` | Forzar modo mock sin claves reales | No | `false` | `true` |

> *Sin claves de Stripe, el backend activa automáticamente el modo mock (PaymentIntents falsos exitosos).

#### Servicios Externos — Twilio (SMS)

| Variable | Descripción | Requerida | Valor por defecto | Ejemplo |
|----------|-------------|-----------|-------------------|---------|
| `TWILIO_ACCOUNT_SID` | SID de la cuenta Twilio | No | — | `AC...` |
| `TWILIO_AUTH_TOKEN` | Token de autenticación Twilio | No | — | String secreto |
| `TWILIO_PHONE_NUMBER` | Número de teléfono remitente | No | — | `+34612345678` |

#### Servicios Externos — S3 (Almacenamiento)

| Variable | Descripción | Requerida | Valor por defecto | Ejemplo |
|----------|-------------|-----------|-------------------|---------|
| `S3_BUCKET` | Nombre del bucket S3 | No | `zeny-uploads-dev` | `zeny-uploads-prod` |
| `S3_REGION` | Región AWS del bucket | No | `eu-west-1` | `eu-west-1` |
| `S3_ACCESS_KEY_ID` | Access Key de AWS/MinIO | No | — | `AKIA...` |
| `S3_SECRET_ACCESS_KEY` | Secret Key de AWS/MinIO | No | — | String secreto |
| `S3_ENDPOINT` | Endpoint S3 (para MinIO u otros compatibles) | No | `https://s3.eu-west-1.amazonaws.com` | `http://localhost:9000` |

#### Servicios Externos — SMTP (Email)

| Variable | Descripción | Requerida | Valor por defecto | Ejemplo |
|----------|-------------|-----------|-------------------|---------|
| `SMTP_HOST` | Servidor SMTP | No | `localhost` | `smtp.gmail.com` |
| `SMTP_PORT` | Puerto SMTP | No | `1025` | `587` |
| `SMTP_USERNAME` | Usuario SMTP | No | — | `noreply@zeny.es` |
| `SMTP_PASSWORD` | Contraseña SMTP | No | — | App Password de Gmail |
| `SMTP_FROM_EMAIL` | Dirección remitente | No | `noreply@zeny.es` | `noreply@zeny.es` |
| `SMTP_FROM_NAME` | Nombre remitente | No | `ZENY` | `ZENY Platform` |

#### Servicios Externos — OAuth2

| Variable | Descripción | Requerida | Valor por defecto | Ejemplo |
|----------|-------------|-----------|-------------------|---------|
| `GOOGLE_CLIENT_ID` | Client ID de Google OAuth | No | — | `123...apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | Client Secret de Google OAuth | No | — | `GOCSPX-...` |
| `GOOGLE_REDIRECT_URI` | URI de callback Google | No | `http://localhost:4000/auth/google/callback` | URL de producción |
| `APPLE_CLIENT_ID` | Client ID de Apple Sign-In | No | — | `com.zeny.auth` |
| `APPLE_TEAM_ID` | Team ID de Apple Developer | No | — | `ABC123DEF4` |
| `APPLE_KEY_ID` | Key ID del certificado Apple | No | — | `XYZ789` |
| `APPLE_PRIVATE_KEY_PATH` | Ruta al archivo .p8 de Apple | No | `priv/cert/apple_private_key.p8` | Ruta absoluta |

#### Configuración de la Aplicación

| Variable | Descripción | Requerida | Valor por defecto | Ejemplo |
|----------|-------------|-----------|-------------------|---------|
| `API_URL` | URL base de la API | No | `http://localhost:4000` | `https://api.zeny.es` |
| `API_PORT` | Puerto de escucha de la API | No | `4000` | `4000` |
| `WEB_URL` | URL de la aplicación web (para links en emails) | No | `http://localhost:3000` | `https://zeny.es` |
| `MIX_ENV` | Entorno de Elixir | No | `dev` | `prod` |
| `NODE_ENV` | Entorno de Node.js | No | `development` | `production` |
| `LOG_LEVEL` | Nivel de logging | No | `debug` | `info` |

#### Configuración del Frontend

| Variable | Descripción | Requerida | Valor por defecto | Ejemplo |
|----------|-------------|-----------|-------------------|---------|
| `NEXT_PUBLIC_API_URL` | URL base de la API (web; el cliente añade la ruta GraphQL) | Sí | `http://localhost:4000` | `https://api.zeny.es` |
| `NEXT_PUBLIC_WS_URL` | URL del WebSocket (web) | No | `ws://localhost:4000/socket` | `wss://api.zeny.es/socket` |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Clave pública Stripe (web) | No | — | `pk_test_...` |
| `EXPO_PUBLIC_API_URL` | URL base de la API (mobile; el cliente añade la ruta GraphQL) | Sí | `http://localhost:4000` | `https://api.zeny.es` |
| `EXPO_PUBLIC_WS_URL` | URL base WebSocket (mobile; scanner añade su ruta de socket) | No | `ws://localhost:4000` | `wss://api.zeny.es` |
| `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Clave pública Stripe (mobile) | No | — | `pk_test_...` |

#### Búsqueda (Meilisearch)

| Variable | Descripción | Requerida | Valor por defecto | Ejemplo |
|----------|-------------|-----------|-------------------|---------|
| `MEILISEARCH_URL` | URL del servidor Meilisearch | Sí | — | `http://localhost:7700` |
| `MEILISEARCH_API_KEY` | Master key de Meilisearch | Sí | — | `masterKey` |

#### Monitorización y Observabilidad

| Variable | Descripción | Requerida | Valor por defecto | Ejemplo |
|----------|-------------|-----------|-------------------|---------|
| `SENTRY_DSN` | DSN de Sentry para error tracking | No | — | `https://...@sentry.io/...` |
| `SENTRY_ENVIRONMENT` | Nombre del entorno en Sentry | No | `development` | `production` |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Endpoint OTLP para tracing distribuido | No | `http://localhost:4318` | URL del collector |
| `OTEL_SAMPLER` | Estrategia de muestreo de trazas | No | `always_on` | `traceidratio` |
| `LOG_BACKEND` | Backend de logs (stdout, datadog, cloudwatch) | No | `stdout` | `stdout` |

#### Seguridad y Rate Limiting

| Variable | Descripción | Requerida | Valor por defecto | Ejemplo |
|----------|-------------|-----------|-------------------|---------|
| `ALLOWED_ORIGINS` | Orígenes CORS permitidos (separados por coma) | No | `http://localhost:3000,http://localhost:19006` | `https://zeny.es,https://admin.zeny.es` |
| `CORS_ENABLED` | Habilitar CORS | No | `true` | `true` |
| `GRAPHQL_INTROSPECTION_ENABLED` | Habilitar introspección GraphQL | No | `true` | `false` (producción) |
| `GRAPHQL_MAX_QUERY_DEPTH` | Profundidad máxima de queries GraphQL | No | `10` | `10` |
| `GRAPHQL_MAX_QUERY_COMPLEXITY` | Complejidad máxima de queries GraphQL | No | `1000` | `200` |
| `RATE_LIMIT_ANONYMOUS` | Peticiones/minuto para usuarios anónimos | No | `100` | `100` |
| `RATE_LIMIT_AUTHENTICATED` | Peticiones/minuto para usuarios autenticados | No | `1000` | `1000` |
| `RATE_LIMIT_AUTH_ENDPOINTS` | Peticiones/minuto para endpoints de auth | No | `5` | `5` |

#### Scanner (Fase 16)

| Variable | Descripción | Requerida | Valor por defecto | Ejemplo |
|----------|-------------|-----------|-------------------|---------|
| `SCANNER_PEPPER` | Pepper para hash-cache del scanner | Sí (prod) | — | String aleatorio largo |
| `SCANNER_TOKEN_SALT` | Salt para hashear tokens de scanner en DB | Sí (prod) | — | String aleatorio largo |
| `SCANNER_CACHE_MASTER_KEY` | Clave maestra AES-256-GCM para caché offline (32 bytes, base64) | Sí (prod) | — | `openssl rand -base64 32` |

> **Demo:** `SCANNER_TOKEN_SALT` debe estar fijado antes de ejecutar el seed y antes de arrancar la API. Si cambia después de crear `FEST01`, el token no podrá activarse. `SCANNER_PEPPER` protege la caché offline; no debe compartirse con clientes ni capturas.

#### Feature Flags

| Variable | Descripción | Requerida | Valor por defecto | Ejemplo |
|----------|-------------|-----------|-------------------|---------|
| `ENABLE_REGISTRATION` | Habilitar registro de nuevos usuarios | No | `true` | `false` |
| `ENABLE_OAUTH` | Habilitar login con OAuth (Google/Apple) | No | `true` | `true` |
| `ENABLE_2FA` | Habilitar autenticación de dos factores | No | `true` | `true` |
| `ENABLE_PHONE_VERIFICATION` | Habilitar verificación por teléfono | No | `true` | `false` |

---

## 3. Administración del Sistema

Esta sección cubre las tareas operativas habituales para mantener la plataforma ZENY en funcionamiento: backups, monitorización, gestión de usuarios y resolución de problemas comunes.

---

### 3.1 Backup y Restauración de Base de Datos

#### Despliegue en NAS — Backup automatizado

El script `scripts/backup-nas.sh` realiza backups nocturnos cifrados de la base de datos PostgreSQL. Se recomienda configurarlo como tarea cron:

```bash
# Editar crontab del usuario que ejecuta Docker
crontab -e

# Añadir backup nocturno a las 03:00
0 3 * * * /ruta/al/proyecto/scripts/backup-nas.sh >> /var/log/zeny-backup.log 2>&1
```

**Funcionamiento del script:**

1. Ejecuta `pg_dump` dentro del contenedor PostgreSQL
2. Comprime el dump con `gzip`
3. Cifra el archivo resultante con `gpg` (clave simétrica configurada en `.env.nas`)
4. Almacena el backup en el directorio configurado (`BACKUP_DIR`)
5. Elimina backups con más de 30 días de antigüedad (retención configurable)

**Archivos generados:**

```
backups/
├── zeny_db_2025-01-15_030000.sql.gz.gpg
├── zeny_db_2025-01-14_030000.sql.gz.gpg
└── ...
```

#### Despliegue en NAS — Restauración

El script `scripts/restore-nas.sh` restaura un backup cifrado:

```bash
# Listar backups disponibles
ls backups/

# Restaurar un backup específico
./scripts/restore-nas.sh backups/zeny_db_2025-01-15_030000.sql.gz.gpg
```

**Procedimiento interno del script:**

1. Descifra el archivo con `gpg`
2. Descomprime el dump
3. Detiene el servicio API (`docker compose stop api`)
4. Elimina y recrea la base de datos
5. Restaura el dump con `pg_restore` o `psql`
6. Ejecuta migraciones pendientes (`bin/zeny eval "Zeny.Release.migrate()"`)
7. Reinicia todos los servicios (`docker compose up -d`)

#### Despliegue en AWS — AWS Backup

En el despliegue AWS, los backups se gestionan mediante AWS Backup (definido en `infrastructure/terraform/modules/backup/`):

| Política | Frecuencia | Retención | Destino |
|----------|------------|-----------|---------|
| Diaria | Cada 24h (02:00 UTC) | 30 días | Misma región |
| Semanal | Domingos 02:00 UTC | 90 días | Misma región + cross-region |

Características:

- Snapshots automáticos de RDS PostgreSQL
- Cifrado con KMS (clave gestionada por AWS)
- Replicación cross-region para disaster recovery
- Notificaciones SNS en caso de fallo
- Restauración point-in-time disponible (ventana de 5 minutos)

#### Backup manual con pg_dump

Para realizar un backup manual en cualquier entorno:

```bash
# Desarrollo local
docker compose -f infrastructure/docker/docker-compose.yml exec postgres \
  pg_dump -U postgres -d zeny_dev -Fc -f /tmp/backup.dump

# Copiar el dump al host
docker compose -f infrastructure/docker/docker-compose.yml cp postgres:/tmp/backup.dump ./backup.dump

# NAS (producción)
docker compose -f docker-compose.nas.yml --env-file .env.nas exec postgres \
  pg_dump -U postgres -d zeny_prod -Fc -f /tmp/backup.dump
```

Opciones útiles de `pg_dump`:

| Opción | Descripción |
|--------|-------------|
| `-Fc` | Formato custom (comprimido, permite restauración selectiva) |
| `-Fp` | Formato plain SQL (legible, más grande) |
| `--exclude-table=oban_jobs` | Excluir tablas temporales |
| `-j 4` | Paralelismo (4 workers) |

#### Procedimiento completo de restauración (manual)

Para restaurar manualmente en cualquier entorno, seguir este orden estricto:

```bash
# 1. Detener servicios que acceden a la base de datos
docker compose stop api oban_worker

# 2. Restaurar el backup
docker compose exec postgres pg_restore -U postgres -d zeny_prod \
  --clean --if-exists -Fc /tmp/backup.dump

# 3. Ejecutar migraciones pendientes (por si el backup es anterior a la última versión)
docker compose exec api bin/zeny eval "Zeny.Release.migrate()"

# 4. Reiniciar todos los servicios
docker compose up -d

# 5. Verificar salud del sistema
curl -s http://localhost:4000/health | jq .
```

> **Importante:** Nunca restaurar un backup sin detener primero los servicios. Las conexiones activas pueden causar conflictos de locks y corrupción de datos.

---

### 3.2 Acceso a Logs y Monitorización

#### Logs estructurados (JSON)

ZENY utiliza `Zeny.LogFormatter` para emitir logs en formato JSON estructurado. Cada entrada incluye:

```json
{
  "timestamp": "2025-01-15T10:30:45.123Z",
  "level": "info",
  "message": "Request completed",
  "request_id": "F1234abcdef",
  "trace_id": "abc123def456",
  "method": "POST",
  "path": "/graphql",
  "status": 200,
  "duration_ms": 45,
  "user_id": "uuid-del-usuario"
}
```

Campos sensibles (tokens, contraseñas, PII) se sanitizan automáticamente antes de escribir en el log.

#### Acceso a logs en Docker

```bash
# Ver logs en tiempo real de la API
docker compose logs -f api

# Ver logs de un servicio específico
docker compose logs -f postgres
docker compose logs -f redis
docker compose logs -f meilisearch

# Ver últimas 100 líneas
docker compose logs --tail=100 api

# Filtrar por nivel de error (requiere jq)
docker compose logs api | grep '"level":"error"' | jq .

# NAS: usar el archivo compose correspondiente
docker compose -f docker-compose.nas.yml --env-file .env.nas logs -f api
```

#### Prometheus — Métricas del sistema

La API expone métricas en formato Prometheus en el puerto 9568:

- **Endpoint de métricas:** `http://localhost:9568/metrics`
- **Consola Prometheus:** `http://localhost:9090`

Métricas principales disponibles:

| Métrica | Descripción |
|---------|-------------|
| `phoenix_endpoint_duration_milliseconds` | Latencia de requests HTTP (histograma) |
| `ecto_query_duration_milliseconds` | Duración de queries a PostgreSQL |
| `oban_job_duration_seconds` | Duración de jobs en background |
| `vm_memory_total_bytes` | Memoria total de la VM BEAM |
| `vm_process_count` | Número de procesos Erlang activos |
| `cache_hit_total` / `cache_miss_total` | Tasa de aciertos de caché Redis |
| `finch_request_duration_milliseconds` | Latencia de llamadas HTTP externas |

Alertas configuradas en `infrastructure/docker/prometheus/alerts.yml`:

- Memoria de la VM > 1 GB
- Run queue > 10 (saturación de schedulers)
- Respuesta lenta > 300ms (p95)
- Query lenta > 1000ms
- Tasa de errores 5xx > 1%

#### Grafana — Dashboards visuales

- **URL:** `http://localhost:3002`
- **Credenciales por defecto:** `admin` / `admin` (cambiar en primer acceso)

Dashboards pre-configurados (provisionados automáticamente):

1. **ZENY Performance** — Latencia p50/p95/p99, throughput, errores por endpoint
2. **Database** — Queries lentas, pool de conexiones, tamaño de tablas
3. **Cache** — Hit rate, memoria utilizada, keys por namespace
4. **Background Jobs** — Cola de Oban, jobs fallidos, duración por worker
5. **External Services** — Latencia de Stripe, Twilio, S3, Meilisearch

Los dashboards se definen en `infrastructure/docker/grafana/provisioning/dashboards/`.

#### Jaeger — Tracing distribuido

- **URL:** `http://localhost:16686`

Jaeger recibe trazas OpenTelemetry vía OTLP HTTP (puerto 4318). Cada request genera un trace que incluye:

- Tiempo total del request
- Spans individuales por query SQL, llamada HTTP externa, job encolado
- Propagación de `trace_id` entre servicios
- Correlación con logs (mismo `trace_id` en ambos)

Útil para diagnosticar:

- Requests lentos (identificar qué span consume más tiempo)
- Errores en cascada entre servicios
- N+1 queries (múltiples spans SQL para un solo request)

#### Sentry — Error tracking (producción)

En producción, los errores se reportan automáticamente a Sentry mediante `Zeny.ErrorTracker`:

- Captura automática de excepciones no manejadas
- Contexto enriquecido: usuario, request_id, trace_id, breadcrumbs
- Agrupación inteligente de errores similares
- Alertas configurables por frecuencia y severidad

Configuración mediante variables de entorno:

```env
SENTRY_DSN=https://...@sentry.io/...
SENTRY_ENVIRONMENT=production
```

#### LiveDashboard (solo desarrollo)

- **URL:** `http://localhost:4000/dev/dashboard`

Panel integrado de Phoenix que muestra en tiempo real:

- Procesos Erlang activos y su consumo de memoria
- Métricas de ETS (tablas en memoria)
- Información de Oban (jobs pendientes, en ejecución, fallidos)
- Métricas de caché (hit/miss counters)
- Información del sistema (uptime, schedulers, memoria)

> **Seguridad:** LiveDashboard solo está disponible en el entorno `dev`. En producción, el endpoint no existe.

---

### 3.3 Gestión de Usuarios (operaciones SUPERADMIN)

#### Crear cuenta SUPERADMIN inicial

La cuenta SUPERADMIN se crea mediante el seed de producción, configurado con variables de entorno:

```bash
# Configurar en .env o .env.nas
SUPERADMIN_EMAIL=admin@tu-dominio.com
SUPERADMIN_PASSWORD=ContraseñaSegura123!

# Ejecutar seed de producción
# Desarrollo:
bash run_in_api.sh mix run priv/repo/seeds/production.exs

# NAS:
docker compose -f docker-compose.nas.yml --env-file .env.nas \
  exec api bin/zeny eval "Zeny.Release.seed()"
```

El seed es idempotente: si el usuario ya existe, no se duplica ni se modifica su contraseña.

#### Promover usuario a SUPERADMIN

Para promover un usuario existente al rol SUPERADMIN, usar IEx (consola interactiva de Elixir):

```bash
# Desarrollo:
bash run_in_api.sh mix run -e '
  user = Zeny.Accounts.get_user_by_email("usuario@ejemplo.com")
  {:ok, _} = Zeny.Accounts.update_global_role(user, :superadmin)
  IO.puts("Usuario #{user.email} promovido a SUPERADMIN")
'

# NAS (producción):
docker compose -f docker-compose.nas.yml --env-file .env.nas \
  exec api bin/zeny eval '
    user = Zeny.Accounts.get_user_by_email("usuario@ejemplo.com")
    {:ok, _} = Zeny.Accounts.update_global_role(user, :superadmin)
  '
```

Roles globales disponibles: `:user`, `:support`, `:superadmin`.

#### Bloquear y desbloquear cuentas

```bash
# Bloquear cuenta (impide login)
docker compose exec api bin/zeny eval '
  user = Zeny.Accounts.get_user_by_email("usuario@ejemplo.com")
  {:ok, _} = Zeny.Accounts.lock_account(user, "Motivo del bloqueo")
'

# Desbloquear cuenta
docker compose exec api bin/zeny eval '
  user = Zeny.Accounts.get_user_by_email("usuario@ejemplo.com")
  {:ok, _} = Zeny.Accounts.unlock_account(user)
'
```

El bloqueo automático también se activa tras 5 intentos fallidos de login consecutivos (configurable).

#### Consultar logs de auditoría de un usuario

Desde el backoffice (`http://localhost:3001`), navegar a:

1. **Usuarios** → buscar el usuario por email
2. **Audit Logs** → filtrar por usuario

Desde la consola:

```bash
docker compose exec api bin/zeny eval '
  user = Zeny.Accounts.get_user_by_email("usuario@ejemplo.com")
  logs = Zeny.AuditLog.list_by_user(user.id, limit: 50)
  Enum.each(logs, fn log ->
    IO.puts("#{log.inserted_at} | #{log.action} | #{log.metadata}")
  end)
'
```

Los logs de auditoría son inmutables y registran todas las operaciones sensibles: login, cambio de contraseña, cambio de rol, eliminación de datos, etc.

#### Eliminar o anonimizar cuenta de usuario

ZENY implementa eliminación compatible con GDPR mediante anonimización:

```bash
docker compose exec api bin/zeny eval '
  user = Zeny.Accounts.get_user_by_email("usuario@ejemplo.com")
  {:ok, _} = Zeny.Accounts.delete_account(user)
'
```

El proceso de eliminación:

1. Anonimiza datos personales (nombre, email, teléfono → hashes irreversibles)
2. Elimina avatar y archivos asociados de S3
3. Revoca todas las sesiones activas
4. Mantiene registros de auditoría (con datos anonimizados) por requisitos legales
5. Envía email de confirmación de eliminación (si el email aún es válido)

> **Nota:** La eliminación es un job asíncrono de Oban. El usuario queda marcado como eliminado inmediatamente, pero la limpieza completa puede tardar unos minutos.

---

### 3.4 Troubleshooting de Problemas Comunes

#### bcrypt_elixir NIF compilation failure

**Síntoma:** Error de compilación al iniciar la API o ejecutar tests:

```
** (UndefinedFunctionError) function :bcrypt_nif.hashpw/2 is undefined
```

**Causa:** El módulo nativo (NIF) de bcrypt no se compiló correctamente para el entorno WSL actual.

**Solución:**

```bash
bash run_in_api.sh mix deps.compile bcrypt_elixir --force
```

Si persiste, limpiar completamente y recompilar:

```bash
bash run_in_api.sh mix deps.clean bcrypt_elixir
bash run_in_api.sh mix deps.get
bash run_in_api.sh mix deps.compile bcrypt_elixir
```

---

#### WSL2 port forwarding reset

**Síntoma:** Tras reiniciar Windows, `http://localhost:4000` deja de funcionar desde el navegador, aunque Phoenix está corriendo en WSL.

**Causa:** WSL2 usa una IP interna que cambia en cada reinicio. La regla de port forwarding se pierde.

**Solución:**

```powershell
# Obtener la IP actual de WSL
$wslIp = (wsl hostname -I).Trim().Split(" ")[0]

# Crear regla de port forwarding (ejecutar como Administrador)
netsh interface portproxy add v4tov4 listenport=4000 listenaddress=127.0.0.1 connectport=4000 connectaddress=$wslIp

# Verificar la regla
netsh interface portproxy show v4tov4
```

Para persistir entre reinicios, añadir al perfil de PowerShell (`$PROFILE`) o crear una tarea programada.

---

#### Database connection refused

**Síntoma:** La API no arranca con error:

```
** (DBConnection.ConnectionError) tcp connect (localhost:5432): connection refused
```

**Causa:** El contenedor de PostgreSQL no está corriendo o no está sano.

**Solución:**

```bash
# Verificar estado del contenedor
docker compose -f infrastructure/docker/docker-compose.yml ps postgres

# Si está detenido, reiniciar
docker compose -f infrastructure/docker/docker-compose.yml up -d postgres

# Verificar logs del contenedor
docker compose -f infrastructure/docker/docker-compose.yml logs postgres

# Verificar conectividad
docker compose -f infrastructure/docker/docker-compose.yml exec postgres pg_isready -U postgres
```

Si el contenedor está en estado `unhealthy`, puede ser un problema de espacio en disco o corrupción de datos. Verificar con `docker system df`.

---

#### Redis connection timeout

**Síntoma:** Errores intermitentes de tipo:

```
** (EXIT) :timeout - redis connection timed out
```

**Causa:** El contenedor Redis no está accesible o la URL de conexión es incorrecta.

**Solución:**

```bash
# Verificar que Redis está corriendo
docker compose -f infrastructure/docker/docker-compose.yml ps redis

# Verificar conectividad
docker compose -f infrastructure/docker/docker-compose.yml exec redis redis-cli ping
# Esperado: PONG

# Verificar la variable REDIS_URL en .env
grep REDIS_URL .env
# Debe ser: redis://localhost:6379/0

# Reiniciar Redis si es necesario
docker compose -f infrastructure/docker/docker-compose.yml restart redis
```

En producción (NAS), verificar que `REDIS_URL` apunta al nombre del servicio Docker (`redis://redis:6379/0`), no a `localhost`.

---

#### Meilisearch not indexing

**Síntoma:** Los eventos no aparecen en los resultados de búsqueda, o la búsqueda devuelve resultados vacíos.

**Causa:** El worker de indexación de Oban puede estar fallando, o Meilisearch no es accesible.

**Solución:**

```bash
# 1. Verificar que Meilisearch está corriendo
curl -s http://localhost:7700/health | jq .
# Esperado: {"status":"available"}

# 2. Verificar la variable MEILISEARCH_URL
grep MEILISEARCH_URL .env

# 3. Verificar la cola de Oban (jobs fallidos)
bash run_in_api.sh mix run -e '
  failed = Zeny.Repo.all(
    from j in Oban.Job,
    where: j.worker == "Zeny.Workers.SearchIndexWorker" and j.state == "retryable",
    order_by: [desc: j.attempted_at],
    limit: 5
  )
  Enum.each(failed, fn j -> IO.inspect(j.errors) end)
'

# 4. Forzar reindexación completa
bash run_in_api.sh mix run -e 'Zeny.Search.reindex_all()'
```

Si Meilisearch reporta errores de API key, verificar que `MEILISEARCH_API_KEY` coincide con `MEILI_MASTER_KEY` del contenedor.

---

#### SSL certificate not provisioning

**Síntoma:** Al acceder por HTTPS, el navegador muestra error de certificado inválido o Caddy reporta errores ACME.

**Causa:** Caddy no puede completar el challenge HTTP-01 de Let's Encrypt.

**Solución — verificar requisitos:**

1. **DNS resuelve correctamente:**

   ```bash
   dig +short api.tudominio.com
   # Debe devolver la IP pública del NAS
   ```

2. **Puerto 80 accesible desde internet:**

   ```bash
   # Desde una máquina externa o usando un servicio online:
   curl -sI http://api.tudominio.com/.well-known/acme-challenge/test
   # No debe dar timeout
   ```

3. **ACME_EMAIL configurado en `.env.nas`:**

   ```bash
   grep ACME_EMAIL .env.nas
   # Debe contener un email válido
   ```

4. **Verificar logs de Caddy:**

   ```bash
   docker compose -f docker-compose.nas.yml --env-file .env.nas logs caddy | grep -i "acme\|certificate\|tls"
   ```

Causas comunes de fallo:

- Router no redirige puerto 80 al NAS
- ISP bloquea puerto 80 (contactar proveedor)
- DNS aún no ha propagado (esperar hasta 48h, aunque normalmente tarda minutos)
- Rate limit de Let's Encrypt (máximo 5 certificados por dominio por semana)

---

#### Out of memory en NAS

**Síntoma:** Contenedores se reinician inesperadamente o Docker reporta OOM kills.

**Causa:** Los límites de memoria en `docker-compose.nas.yml` son insuficientes para la carga actual.

**Solución:**

```bash
# 1. Verificar qué contenedor consume más memoria
docker stats --no-stream --format "table {{.Name}}\t{{.MemUsage}}\t{{.MemPerc}}"

# 2. Verificar OOM kills recientes
dmesg | grep -i "oom\|killed" | tail -10

# 3. Ajustar límites en docker-compose.nas.yml
# Valores recomendados para NAS con 8 GB RAM:
#   api:          mem_limit: 1g
#   postgres:     mem_limit: 2g
#   redis:        mem_limit: 512m
#   meilisearch:  mem_limit: 1g
#   caddy:        mem_limit: 256m
#   web:          mem_limit: 512m
#   backoffice:   mem_limit: 512m

# 4. Aplicar cambios
docker compose -f docker-compose.nas.yml --env-file .env.nas up -d
```

Para NAS con solo 4 GB de RAM:

- Reducir `DATABASE_POOL_SIZE` a 5
- Configurar `shared_buffers = 256MB` en PostgreSQL
- Limitar workers de Oban a 2 (`OBAN_QUEUES=default,2 mailers,1`)
- Considerar desactivar Grafana y Prometheus (no esenciales para operación)

---

## 4. Referencia de la API

Esta sección documenta los contratos públicos de la API de ZENY: el schema GraphQL, los endpoints REST auxiliares, los flujos de autenticación y los límites de tasa aplicados.

---

### 4.1 Visión General del Schema GraphQL

ZENY expone un único endpoint GraphQL que concentra todas las operaciones de lectura y escritura de la plataforma.

| Aspecto | Detalle |
|---------|---------|
| **Endpoint** | `POST /graphql` |
| **Autenticación** | Header `Authorization: Bearer <access_token>` |
| **Content-Type** | `application/json` |
| **Introspección** | Deshabilitada en producción; habilitada en desarrollo |

#### Herramientas de desarrollo

| Recurso | URL | Descripción |
|---------|-----|-------------|
| GraphiQL | `http://localhost:4000/graphiql` | Explorador interactivo de queries y mutations |
| SDL exportado | `http://localhost:4000/docs/graphql.sdl` | Schema Definition Language completo |
| JSON introspection | `http://localhost:4000/docs/graphql.json` | Resultado de introspección en JSON |
| OpenAPI (REST) | `http://localhost:4000/docs/openapi.json` | Especificación OpenAPI para endpoints REST |

> **Nota:** Los endpoints `/docs/*` solo están disponibles en los entornos `dev` y `test`.

#### Tipos principales del schema

| Tipo | Descripción |
|------|-------------|
| `User` | Usuario registrado en la plataforma |
| `Company` | Organización que gestiona eventos |
| `Event` | Evento con fechas, recinto y visibilidad |
| `Venue` | Recinto físico o virtual asociado a eventos |
| `Ticket` | Entrada adquirida por un usuario para un evento |
| `TicketType` | Tipo de entrada (general, VIP, etc.) con precio y disponibilidad |
| `Order` | Orden de compra que agrupa uno o más tickets |
| `ScannerToken` | Token de activación para dispositivos de escaneo |
| `Session` | Sesión activa de un usuario (dispositivo, IP, última actividad) |
| `AuditLog` | Registro inmutable de acciones sensibles |

#### Paginación

Todas las listas utilizan **paginación basada en cursores** siguiendo la especificación Relay:

```graphql
query {
  events(first: 10, after: "cursor_opaco") {
    edges {
      cursor
      node {
        id
        title
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| `first` | `Int` | Número de elementos a devolver (máximo 100) |
| `after` | `String` | Cursor opaco del último elemento de la página anterior |
| `edges` | `[Edge]` | Lista de aristas con `cursor` y `node` |
| `pageInfo` | `PageInfo` | Metadatos de paginación (`hasNextPage`, `endCursor`) |

---

### 4.2 Flujo de Autenticación

El sistema de autenticación utiliza tokens JWT firmados con RS256. El access token tiene una vida de 15 minutos y el refresh token de 7 días.

#### Registro

```graphql
mutation {
  register(input: {
    email: "usuario@ejemplo.com"
    password: "ContraseñaSegura123!"
    username: "usuario123"
  }) {
    accessToken
    refreshToken
    user { id email username }
  }
}
```

**Tipo de retorno:** `AuthPayload` — contiene `accessToken`, `refreshToken` y `user`.

#### Login

```graphql
mutation {
  login(input: {
    email: "usuario@ejemplo.com"
    password: "ContraseñaSegura123!"
  }) {
    ... on AuthPayload {
      accessToken
      refreshToken
      user { id email }
    }
    ... on TwoFactorChallenge {
      challengeToken
      method
    }
  }
}
```

Si el usuario tiene 2FA habilitado, la respuesta es un `TwoFactorChallenge` que requiere un segundo paso con el código TOTP.

#### Refresh de token

```graphql
mutation {
  refreshToken(refreshToken: "eyJ...token_anterior") {
    accessToken
    refreshToken
    user { id email }
  }
}
```

El refresh token anterior se invalida inmediatamente tras emitir el nuevo par.

#### Logout

```graphql
mutation {
  logout
}
```

**Retorno:** `Boolean` — invalida el refresh token y la sesión asociada.

#### Restablecimiento de contraseña

```graphql
# Paso 1: Solicitar email de restablecimiento
mutation {
  requestPasswordReset(email: "usuario@ejemplo.com")
}
# Retorno: Boolean (siempre true para no revelar existencia de cuentas)

# Paso 2: Aplicar nueva contraseña con el token recibido por email
mutation {
  resetPassword(input: {
    token: "token_del_email"
    password: "NuevaContraseña456!"
  })
}
# Retorno: Boolean
```

#### OAuth (Google / Apple)

```graphql
mutation {
  loginWithOAuth(input: {
    provider: GOOGLE
    idToken: "token_de_google"
    nonce: "nonce_opcional"
  }) {
    accessToken
    refreshToken
    user { id email }
  }
}
```

**Proveedores soportados:** `GOOGLE`, `APPLE`.

---

### 4.3 Queries y Mutations Principales

#### Autenticación

| Operación | Tipo | Entrada | Retorno | Autenticación |
|-----------|------|---------|---------|---------------|
| `register` | Mutation | `RegisterInput!` | `AuthPayload` | No |
| `login` | Mutation | `LoginInput!` | `AuthPayload \| TwoFactorChallenge` | No |
| `refreshToken` | Mutation | `refreshToken: String!` | `AuthPayload` | No |
| `logout` | Mutation | — | `Boolean` | Sí |
| `requestPasswordReset` | Mutation | `email: String!` | `Boolean` | No |
| `resetPassword` | Mutation | `ResetPasswordInput!` | `Boolean` | No |
| `loginWithOAuth` | Mutation | `OAuthLoginInput!` | `AuthPayload` | No |
| `verifyTwoFactor` | Mutation | `VerifyTwoFactorInput!` | `AuthPayload` | No |

#### Usuarios

| Operación | Tipo | Entrada | Retorno | Autenticación |
|-----------|------|---------|---------|---------------|
| `currentUser` | Query | — | `User` | Sí |
| `updateProfile` | Mutation | `UpdateProfileInput!` | `User` | Sí |
| `uploadAvatar` | Mutation | `Upload!` | `User` | Sí |
| `deleteAccount` | Mutation | `password: String!` | `Boolean` | Sí |
| `requestDataExport` | Mutation | — | `Boolean` | Sí |
| `mySessions` | Query | — | `[Session]` | Sí |
| `revokeSession` | Mutation | `sessionId: ID!` | `Boolean` | Sí |

#### Empresas (Companies)

| Operación | Tipo | Entrada | Retorno | Rol requerido |
|-----------|------|---------|---------|---------------|
| `myCompany` | Query | — | `Company` | MANAGER+ |
| `company` | Query | `id: ID!` | `Company` | Público (datos básicos) |
| `createCompany` | Mutation | `CreateCompanyInput!` | `Company` | Autenticado |
| `updateCompany` | Mutation | `UpdateCompanyInput!` | `Company` | COMPANY_ADMIN |
| `uploadCompanyLogo` | Mutation | `companyId: ID!, file: Upload!` | `Company` | COMPANY_ADMIN |
| `inviteManager` | Mutation | `InviteManagerInput!` | `Boolean` | COMPANY_ADMIN |
| `removeManager` | Mutation | `companyId: ID!, userId: ID!` | `Boolean` | COMPANY_ADMIN |
| `acceptInvitation` | Mutation | `token: String!` | `Boolean` | Autenticado |

#### Eventos

| Operación | Tipo | Entrada | Retorno | Rol requerido |
|-----------|------|---------|---------|---------------|
| `events` | Query | `first, after, search, filters` | `EventConnection` | Público (solo publicados) |
| `event` | Query | `id: ID!` | `Event` | Público (si publicado) |
| `myCompanyEvents` | Query | `first, after, filter` | `EventConnection` | MANAGER+ |
| `createEvent` | Mutation | `CreateEventInput!` | `Event` | MANAGER+ |
| `updateEvent` | Mutation | `UpdateEventInput!` | `Event` | MANAGER+ |
| `publishEvent` | Mutation | `eventId: ID!` | `Event` | MANAGER+ |
| `archiveEvent` | Mutation | `eventId: ID!` | `Event` | MANAGER+ |

#### Tickets y Órdenes

| Operación | Tipo | Entrada | Retorno | Rol requerido |
|-----------|------|---------|---------|---------------|
| `ticketTypes` | Query | `eventId: ID!` | `[TicketType]` | Público |
| `purchaseTickets` | Mutation | `PurchaseTicketsInput!` | `Order` | Autenticado |
| `myTickets` | Query | `first, after` | `TicketConnection` | Autenticado |
| `ticket` | Query | `id: ID!` | `Ticket` | Propietario |
| `myOrders` | Query | `first, after` | `OrderConnection` | Autenticado |
| `cancelTicket` | Mutation | `ticketId: ID!` | `Ticket` | Propietario |

#### Administración (SUPERADMIN / SUPPORT)

| Operación | Tipo | Entrada | Retorno | Rol requerido |
|-----------|------|---------|---------|---------------|
| `users` | Query | `first, after, search, role` | `UserConnection` | SUPERADMIN / SUPPORT |
| `companies` | Query | `first, after, search` | `CompanyConnection` | SUPERADMIN / SUPPORT |
| `auditLogs` | Query | `page, perPage, userId, action` | `AuditLogPage` | SUPERADMIN |
| `lockAccount` | Mutation | `userId: ID!, reason: String!` | `Boolean` | SUPERADMIN |
| `unlockAccount` | Mutation | `userId: ID!` | `Boolean` | SUPERADMIN |
| `updateUserRole` | Mutation | `userId: ID!, role: GlobalRole!` | `User` | SUPERADMIN |

---

### 4.4 Endpoints REST (Webhooks y Scanner)

Además del endpoint GraphQL, ZENY expone endpoints REST para integraciones externas y el sistema de escaneo de entradas.

#### Webhooks de pago

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/api/v1/webhooks/stripe` | Recepción de eventos de Stripe |
| `POST` | `/api/v1/webhooks/redsys` | Recepción de eventos de Redsys |
| `POST` | `/api/v1/webhooks/paypal` | Recepción de eventos de PayPal |
| `POST` | `/api/v1/webhooks/revolut` | Recepción de eventos de Revolut |
| `POST` | `/api/v1/webhooks/google-pay` | Recepción de eventos de Google Pay |
| `POST` | `/api/v1/webhooks/apple-pay` | Recepción de eventos de Apple Pay |

**Verificación de firma:** Cada proveedor usa su propio esquema de firma. Stripe envía `Stripe-Signature` y se valida con `STRIPE_WEBHOOK_SECRET`; Redsys, PayPal, Revolut, Google Pay y Apple Pay se validan mediante su adaptador y secreto/header específico configurado para ese proveedor. Los webhooks con firma inválida reciben HTTP 401.

**Procesamiento:** Los eventos se encolan como jobs de Oban para procesamiento asíncrono con reintentos exponenciales. Eventos soportados: `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`.

#### Scanner — Activación

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/api/scanner/activate` | Activar token de scanner y obtener caché cifrada |

**Headers requeridos:**

```
Content-Type: application/json
```

**Body:**

```json
{
  "token": "FEST01",
  "deviceId": "demo-device-001"
}
```

**Respuesta exitosa (200):**

```json
{
  "encryptedCache": "<envelope_cifrado_AES-256-GCM>",
  "channelToken": "<phoenix_channel_token>",
  "eventMeta": {
    "eventId": "uuid-del-evento",
    "eventName": "Noches de Verano Festival 2025",
    "tokenLabel": "Festival - Puerta Principal",
    "entranceZone": "main"
  }
}
```

El campo `encryptedCache` contiene el hash-cache de tickets válidos cifrado con AES-256-GCM. El dispositivo lo descifra localmente para validación offline.

#### Scanner — Verificación online

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/api/scanner/verify` | Verificar un ticket en modo online |

**Headers requeridos:**

```
X-Scanner-Token: <raw_scanner_token>
Content-Type: application/json
```

**Body:**

```json
{
  "qrPayload": "{\"ticketId\":\"uuid-del-ticket\",\"eventId\":\"uuid-del-evento\",\"totp\":\"123456\"}"
}
```

El campo `totp` debe venir del QR dinámico mostrado en ese instante por la entrada. Si se omite, o si pertenece a una ventana TOTP caducada, la validación online devuelve `invalid`. La validación offline no llama a este endpoint: compara el ticket contra el hash-cache cifrado y el log local de usos.

**Respuesta exitosa (200):**

```json
{
  "result": "valid",
  "ticket": {
    "id": "uuid-del-ticket",
    "status": "used",
    "validatedAt": "2026-06-01T21:30:00Z"
  }
}
```

Respuestas alternativas: `{ "result": "already_used" }` o `{ "result": "invalid" }`.

#### Scanner — Sincronización offline

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/api/scanner/sync` | Sincronizar escaneos realizados en modo offline |

**Headers requeridos:**

```
X-Scanner-Token: <raw_scanner_token>
Content-Type: application/json
```

**Body:**

```json
{
  "scans": [
    {
      "id": "local-1",
      "ticketId": "uuid-del-ticket",
      "eventId": "uuid-del-evento",
      "deviceId": "demo-device-001",
      "scannedAt": "2026-06-01T21:31:00Z",
      "result": "valid"
    },
    {
      "id": "local-2",
      "ticketId": "uuid-del-ticket-2",
      "eventId": "uuid-del-evento",
      "deviceId": "demo-device-001",
      "scannedAt": "2026-06-01T21:31:05Z",
      "result": "already_used"
    }
  ]
}
```

**Respuesta (200):**

```json
{
  "results": [
    { "id": "local-1", "result": "valid" },
    { "id": "local-2", "result": "conflict" }
  ],
  "conflicts": [
    { "id": "local-2", "result": "conflict" }
  ]
}
```

Los conflictos se resuelven con la regla "primer timestamp gana" en el servidor.

#### Scanner — Actualización delta de caché

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/scanner/cache/refresh` | Obtener actualizaciones incrementales del caché |

**Headers requeridos:**

```
X-Scanner-Token: <raw_scanner_token>
```

**Respuesta (200):**

```json
{
  "encryptedCache": "<envelope_cifrado_AES-256-GCM>"
}
```

---

### 4.5 Rate Limits

La API aplica límites de tasa para proteger el sistema contra abuso y garantizar disponibilidad. Los límites se implementan con Redis (Hammer) y se aplican de forma distribuida.

| Endpoint / Operación | Límite | Ventana | Identificador |
|----------------------|--------|---------|---------------|
| Login (`login` mutation) | 5 intentos | 15 minutos | IP |
| Registro (`register` mutation) | 3 intentos | 1 hora | IP |
| Restablecimiento de contraseña (`requestPasswordReset`) | 3 intentos | 1 hora | Email |
| OTP telefónico (`requestPhoneOTP`) | 3 intentos | 5 minutos | Teléfono |
| GraphQL general (autenticado) | 100 requests | 1 minuto | Usuario |
| GraphQL general (anónimo) | 100 requests | 1 minuto | IP |
| Scanner verify (`/api/scanner/verify`) | 60 requests | 1 minuto | Token |

**Respuesta al exceder el límite:**

```
HTTP/1.1 429 Too Many Requests
Retry-After: 45
Content-Type: application/json

{
  "error": "rate_limit_exceeded",
  "message": "Has excedido el límite de intentos. Inténtalo de nuevo en 45 segundos.",
  "retryAfter": 45
}
```

**Notas:**

- Los usuarios con rol SUPERADMIN tienen límites más permisivos (10x el límite estándar).
- Los endpoints de scanner tienen límites ajustados para permitir escaneo rápido en eventos con alta afluencia.
- El header `Retry-After` indica los segundos restantes hasta que se restablezca la ventana.
- En caso de fallo de Redis, el sistema degrada graciosamente permitiendo las peticiones (fail-open) para no bloquear operaciones legítimas.
