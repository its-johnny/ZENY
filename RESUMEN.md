# Resumen Ejecutivo del Proyecto ZENY

## 1. Visión General
**ZENY** es una plataforma SaaS (Software as a Service) de ticketing de última generación, diseñada para la gestión masiva de entradas en eventos, con un enfoque en alta concurrencia, seguridad y validación en tiempo real. La arquitectura permite tanto la venta al público como la gestión interna para empresas organizadoras.

## 2. Estado Actual del Desarrollo
A día de hoy, el proyecto ha completado sus fases fundamentales de infraestructura y lógica de negocio central:

*   **Fase 1: Infraestructura Core (Completada):** Configuración del monorepo, entornos Docker, base de datos y sistemas de monitorización.
*   **Fase 2: Autenticación y Autorización (Completada):** Sistema robusto de registro, inicio de sesión seguro (JWT RS256), verificación por SMS (OTP), autenticación en dos pasos (2FA) y roles de acceso (RBAC).
*   **Fase 3: Gestión de Empresas y Usuarios (Completada):** Perfiles de usuario, creación de empresas organizadoras, gestión de equipos y logs de auditoría inmutables para seguridad.
*   **Fase 4: Gestión de Eventos y Recintos (En Progreso):** Implementada la lógica de creación de recintos (venues) y la gestión de eventos (draft/publicado). Actualmente se está trabajando en la integración con GraphQL para estas entidades.

```mermaid
gantt
    title "Progreso del Proyecto ZENY"
    dateFormat  YYYY-MM-DD
    section "Backend Core"
    "Fase 1: Infraestructura"        :done, des1, 2026-01-01, 2026-01-15
    "Fase 2: Auth & Seguridad"        :done, des2, 2026-01-16, 2026-02-15
    "Fase 3: Gestión Empresas"        :done, des3, 2026-02-16, 2026-03-10
    "Fase 4: Eventos & Venues"        :active, des4, 2026-03-11, 2026-03-30
    section "Frontend"
    "Fase 5: Web & Mobile"            :des5, 2026-04-01, 2026-05-15
    section "Go-Live"
    "Fase 6: Pagos & Hardening"       :des6, 2026-05-16, 2026-06-15
```

## 3. Stack Tecnológico
La elección tecnológica se ha realizado para garantizar escalabilidad y rendimiento:

*   **Monorepo (Nx):** Permite gestionar el backend, frontend y apps móviles en un único repositorio con dependencias compartidas.
*   **Backend (Elixir + Phoenix):** Elegido por su modelo de procesos (BEAM), ideal para manejar decenas de miles de usuarios concurrentes durante picos de venta.
*   **Base de Datos y Almacenamiento:**
    *   **PostgreSQL:** Almacenamiento relacional para datos críticos (transacciones, usuarios).
    *   **Redis:** Caché de alto rendimiento para sesiones, tokens y gestión de colas.
    *   **Meilisearch:** Motor de búsqueda ultrarrápido para encontrar eventos por título, categoría o tags.
*   **Frontend (Next.js 14):** Framework moderno para la plataforma web, optimizado para SEO y rendimiento (SSR/ISR).
*   **Mobile (Expo + React Native):** Apps nativas para usuarios (compra) y para organizadores (escáner de entradas).

```mermaid
graph TD
    subgraph "Capas del Sistema"
        API["API Backend (Elixir)"]
        Web["Plataforma Web (Next.js)"]
        Mobile["Apps Móviles (Expo)"]
    end
    API --> DB[(PostgreSQL)]
    API --> Cache[(Redis)]
    API --> Search[(Meilisearch)]
    Web --> API
    Mobile --> API
```

## 4. Desarrollo y Despliegue (WSL + Docker)
Para garantizar la consistencia entre el desarrollo local y el entorno de producción (CI/CD en GitHub Actions):
*   Se utiliza **Docker Compose** para levantar los servicios de infraestructura (PostgreSQL, Redis, Meilisearch).
*   El desarrollo del backend en Elixir se realiza sobre **WSL (Windows Subsystem for Linux)**, lo que permite utilizar herramientas nativas de Unix y asegura que el código se comporte exactamente igual que en los servidores finales.

## 5. Implementaciones Destacadas para Contar al Profesor
1.  **Seguridad Proactiva:** Implementación de logs de auditoría inmutables. Cada acción sensible (login, cambio de rol, creación de empresa) queda registrada y no puede ser borrada ni modificada.
2.  **Validación de Entradas (TOTP):** El sistema utiliza algoritmos de tiempo (como Google Authenticator) para que los códigos QR de las entradas cambien cada pocos segundos, evitando duplicados o capturas de pantalla fraudulentas.
3.  **Calidad del Código:** El proyecto cuenta con una suite de **363 tests automáticos** que verifican cada cambio en el backend, incluyendo tests de propiedades (Property-based testing) que prueban miles de combinaciones de datos aleatorios.
4.  **Arquitectura Multi-tenant:** Una misma plataforma soporta múltiples empresas independientes, cada una con su propio equipo de mánagers y recintos.

```mermaid
flowchart LR
    QR["Ticket QR"] --> Scanner["App Manager / Escáner"]
    Scanner --> Auth{"¿Online?"}
    Auth -- "Sí" --> Server["Servidor Elixir"]
    Server --> Valid["Validación Real-time"]
    Auth -- "No" --> Cache["Caché Local Segura"]
    Cache --> Offline["Validación Offline"]
    Valid --> Success["Acceso Permitido"]
    Offline --> Success
```

## 6. Próximos Pasos
*   Finalizar el esquema de GraphQL para eventos.
*   Apertura de los "frontends" (Web y Mobile).
*   Implementación de la pasarela de pagos (Stripe/PayPal/Redsys).
*   Sistema de escaneado offline para recintos con mala cobertura.
