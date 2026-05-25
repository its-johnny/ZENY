---
title: "ZENY: Plataforma SaaS de Ticketing para Eventos en Vivo con Validación Resistente al Fraude"
author:
  - "Jonathan Martínez Pullana"
  - "Manuel Cerezo Galisteo"
institute: "CES Lope de Vega"
degree: "Desarrollo de Aplicaciones Multiplataforma"
tutor: "Jose Antonio Agredano Parra"
date: "Junio de 2026"
lang: "es-ES"
papersize: "a4"
fontsize: "11pt"
linestretch: 1.5
geometry:
  - top=2.5cm
  - bottom=2.5cm
  - right=2.5cm
  - left=3cm
toc: true
numbersections: false
---

# ZENY: Plataforma SaaS de Ticketing para Eventos en Vivo con Validación Resistente al Fraude

---

## Portada

| Campo | Información |
|---|---|
| **Título** | ZENY: Plataforma SaaS de Ticketing para Eventos en Vivo con Validación Resistente al Fraude |
| **Autoría** | Jonathan Martínez Pullana y Manuel Cerezo Galisteo |
| **Centro** | CES Lope de Vega |
| **Titulación** | Desarrollo de Aplicaciones Multiplataforma |
| **Tutor** | Jose Antonio Agredano Parra |
| **Curso académico** | 2025/2026 |
| **Fecha de entrega** | Mayo de 2026 |
| **Fecha de defensa** | 1 y 2 de junio de 2026 |

<div class="page-break"></div>

## Resumen

ZENY es una plataforma SaaS de ticketing para eventos en vivo diseñada para resolver tres problemas habituales del sector: fraude por duplicación de entradas, dependencia de conectividad en el acceso a recintos y herramientas de gestión poco adaptadas a organizadores pequeños y medianos. El proyecto integra una aplicación web pública, un panel de administración, una aplicación móvil para asistentes, una aplicación móvil para gestores y escáneres, y un backend central desarrollado con Elixir/Phoenix.

La principal aportación técnica es un sistema de tickets dinámicos basado en TOTP, en el que cada entrada genera un código QR que rota temporalmente y puede validarse incluso sin conexión mediante una caché cifrada con AES-256-GCM. Este diseño reduce el riesgo de reventa fraudulenta, permite operar en recintos con baja cobertura y mantiene una trazabilidad completa de cada intento de escaneo.

El desarrollo se ha organizado mediante una metodología spec-driven, con requisitos, diseño, tareas y verificación documentados antes de la implementación. La arquitectura incluye PostgreSQL, Redis, Meilisearch, Phoenix Channels, GraphQL, Next.js, Expo/React Native, Docker, Kubernetes y Terraform. La memoria recoge el análisis del mercado, los objetivos, la metodología, el diseño de datos, la seguridad, las pruebas, los resultados, las limitaciones y el cumplimiento de los criterios del Proyecto Transversal Integrador.

**Palabras clave:** ticketing, TOTP, validación offline, SaaS, ciberseguridad, Elixir, React Native, GraphQL.

## Abstract

ZENY is a SaaS ticketing platform for live events designed to address ticket duplication fraud, unreliable connectivity at venue entrances, and fragmented management tools for small and medium-sized organizers. The system includes a unified web application with public, dashboard, and backoffice routes, a mobile application for attendees, a mobile application for managers and scanners, and a central backend built with Elixir/Phoenix.

The main technical contribution is a dynamic ticket system based on TOTP, where each ticket generates a time-rotating QR code that can also be validated offline through an AES-256-GCM encrypted cache. This approach reduces fraudulent resale, supports venue access in low-connectivity environments, and preserves a complete audit trail for every scan attempt.

The project follows a spec-driven methodology in which requirements, design, implementation tasks, and verification criteria are documented before coding. The architecture uses PostgreSQL, Redis, Meilisearch, Phoenix Channels, GraphQL, Next.js, Expo/React Native, Docker, Kubernetes, and Terraform. This report presents the market analysis, objectives, methodology, data model, security strategy, testing evidence, results, limitations, sustainability considerations, employability outcomes, and cross-curricular assessment mapping.

**Keywords:** ticketing, TOTP, offline validation, SaaS, cybersecurity, Elixir, React Native, GraphQL.

## Glosario

| Término | Equivalente en inglés | Definición |
|---|---|---|
| SaaS | Software as a Service | Modelo de distribución en el que una aplicación se ofrece como servicio accesible por red. |
| TOTP | Time-based One-Time Password | Algoritmo de contraseñas de un solo uso basadas en tiempo definido en RFC 6238. |
| HOTP | HMAC-based One-Time Password | Algoritmo base de generación de códigos de un solo uso definido en RFC 4226. |
| HMAC | Hash-based Message Authentication Code | Mecanismo criptográfico que combina una clave secreta y una función hash para verificar autenticidad. |
| AES-256-GCM | AES-256-GCM | Algoritmo de cifrado autenticado utilizado para proteger la caché offline del escáner. |
| JWT | JSON Web Token | Formato de token usado para transmitir credenciales y claims entre cliente y servidor. |
| RBAC | Role-Based Access Control | Modelo de autorización basado en roles y permisos. |
| Multi-tenant | Multi-tenant | Arquitectura en la que una misma instancia sirve a varias organizaciones con aislamiento de datos. |
| GraphQL | GraphQL | Lenguaje de consulta para APIs que permite solicitar exactamente los datos necesarios. |
| WebSocket | WebSocket | Protocolo de comunicación bidireccional usado para revocación de tickets en tiempo real. |
| ORM | Object-Relational Mapping | Técnica que permite mapear entidades de negocio a tablas de base de datos. |
| CI/CD | Continuous Integration / Continuous Deployment | Automatización de integración, pruebas y despliegue continuo. |
| IaC | Infrastructure as Code | Gestión de infraestructura mediante código declarativo. |
| E2E | End-to-End | Pruebas que verifican flujos completos desde la interfaz hasta la persistencia. |

---

## Índice

- [ZENY: Plataforma SaaS de Ticketing para Eventos en Vivo con Validación Resistente al Fraude](#zeny-plataforma-saas-de-ticketing-para-eventos-en-vivo-con-validación-resistente-al-fraude)
  - [Portada](#portada)
  - [Resumen](#resumen)
  - [Abstract](#abstract)
  - [Glosario](#glosario)
  - [Índice](#índice)
  - [1. Introducción y Motivación](#1-introducción-y-motivación)
    - [1.1 Contexto del Proyecto](#11-contexto-del-proyecto)
    - [1.2 Planteamiento del Problema](#12-planteamiento-del-problema)
    - [1.3 Motivación Personal](#13-motivación-personal)
    - [1.4 Justificación Académica](#14-justificación-académica)
  - [2. Análisis del Mercado y Estado del Arte](#2-análisis-del-mercado-y-estado-del-arte)
    - [2.1 Análisis Competitivo](#21-análisis-competitivo)
      - [DICE FM](#dice-fm)
      - [Fever](#fever)
      - [Ticketmaster](#ticketmaster)
      - [Fourvenues](#fourvenues)
      - [Entradium](#entradium)
    - [2.2 Tabla Comparativa de Funcionalidades](#22-tabla-comparativa-de-funcionalidades)
    - [2.3 Diferenciación de ZENY](#23-diferenciación-de-zeny)
      - [2.3.1 Tickets TOTP con Rotación cada 30 Segundos](#231-tickets-totp-con-rotación-cada-30-segundos)
      - [2.3.2 Validación Offline con Caché Cifrada AES-256-GCM](#232-validación-offline-con-caché-cifrada-aes-256-gcm)
      - [2.3.3 Anti-Scalping por Diseño](#233-anti-scalping-por-diseño)
      - [2.3.4 Arquitectura Multi-Tenant SaaS Completa](#234-arquitectura-multi-tenant-saas-completa)
      - [2.3.5 Arquitectura Open-Source y Auto-Desplegable](#235-arquitectura-open-source-y-auto-desplegable)
    - [2.4 Posicionamiento en el Mercado](#24-posicionamiento-en-el-mercado)
  - [3. Objetivos](#3-objetivos)
    - [3.1 Objetivos Generales](#31-objetivos-generales)
    - [3.2 Objetivos Específicos](#32-objetivos-específicos)
    - [3.3 Correspondencia entre Objetivos y Funcionalidades Implementadas](#33-correspondencia-entre-objetivos-y-funcionalidades-implementadas)
    - [3.4 Planificación temporal y evaluación de coste](#34-planificación-temporal-y-evaluación-de-coste)
    - [3.5 Análisis de requisitos](#35-análisis-de-requisitos)
  - [4. Metodología](#4-metodología)
    - [4.1 Metodología ágil adaptada (Spec-Driven Development)](#41-metodología-ágil-adaptada-spec-driven-development)
    - [4.2 Enfoque por fases](#42-enfoque-por-fases)
    - [4.3 Herramientas de desarrollo](#43-herramientas-de-desarrollo)
      - [Nx (gestión del monorepo)](#nx-gestión-del-monorepo)
      - [GitHub Actions (CI/CD)](#github-actions-cicd)
      - [Kiro / Desarrollo asistido por IA](#kiro--desarrollo-asistido-por-ia)
      - [Property-Based Testing (StreamData)](#property-based-testing-streamdata)
      - [Playwright (testing end-to-end)](#playwright-testing-end-to-end)
      - [Docker Compose (entorno de desarrollo local)](#docker-compose-entorno-de-desarrollo-local)
      - [Quality gates (puertas de calidad)](#quality-gates-puertas-de-calidad)
      - [Documentación técnica](#documentación-técnica)
    - [4.4 Estrategia de Testing](#44-estrategia-de-testing)
      - [Property-based testing (StreamData)](#property-based-testing-streamdata-1)
      - [Tests unitarios para lógica de negocio](#tests-unitarios-para-lógica-de-negocio)
      - [Tests de integración GraphQL full-stack](#tests-de-integración-graphql-full-stack)
      - [Tests end-to-end con Playwright](#tests-end-to-end-con-playwright)
      - [Objetivos de cobertura](#objetivos-de-cobertura)
      - [CI gates que bloquean merges](#ci-gates-que-bloquean-merges)
    - [4.5 Gestión del código fuente](#45-gestión-del-código-fuente)
      - [Conventional Commits](#conventional-commits)
      - [Feature branches y pull requests](#feature-branches-y-pull-requests)
      - [Verificaciones automáticas antes del merge](#verificaciones-automáticas-antes-del-merge)
  - [5. Arquitectura y Diseño](#5-arquitectura-y-diseño)
    - [5.1 Diagrama de Contexto del Sistema (C4 Level 1)](#51-diagrama-de-contexto-del-sistema-c4-level-1)
    - [5.2 Diagrama de Contenedores (C4 Level 2)](#52-diagrama-de-contenedores-c4-level-2)
    - [5.3 Diagrama de Componentes (C4 Level 3) — API](#53-diagrama-de-componentes-c4-level-3--api)
    - [5.4 Diagrama de Despliegue](#54-diagrama-de-despliegue)
    - [5.5 Justificación Tecnológica](#55-justificación-tecnológica)
      - [Elixir / Phoenix (Backend)](#elixir--phoenix-backend)
      - [Next.js (Aplicaciones Web)](#nextjs-aplicaciones-web)
      - [Expo / React Native (Aplicaciones Móviles)](#expo--react-native-aplicaciones-móviles)
      - [PostgreSQL (Base de Datos Principal)](#postgresql-base-de-datos-principal)
      - [Redis (Caché y Coordinación)](#redis-caché-y-coordinación)
      - [Meilisearch (Búsqueda Full-Text)](#meilisearch-búsqueda-full-text)
      - [Nx Monorepo (Gestión del Workspace)](#nx-monorepo-gestión-del-workspace)
  - [6. Diseño de Base de Datos](#6-diseño-de-base-de-datos)
    - [6.1 Diagrama Entidad-Relación](#61-diagrama-entidad-relación)
    - [6.2 Descripción de Tablas y Relaciones](#62-descripción-de-tablas-y-relaciones)
      - [6.2.1 Dominio de Identidad y Acceso](#621-dominio-de-identidad-y-acceso)
      - [6.2.2 Dominio Multi-Tenant y RBAC](#622-dominio-multi-tenant-y-rbac)
      - [6.2.3 Dominio de Gestión de Eventos](#623-dominio-de-gestión-de-eventos)
      - [6.2.4 Dominio del Sistema de Tickets](#624-dominio-del-sistema-de-tickets)
      - [6.2.5 Ciclo de Vida Completo del Ticket](#625-ciclo-de-vida-completo-del-ticket)
    - [6.3 Estrategia de Migraciones](#63-estrategia-de-migraciones)
      - [6.3.1 Convenciones de Ecto Migrations](#631-convenciones-de-ecto-migrations)
      - [6.3.2 Estrategia de Índices](#632-estrategia-de-índices)
      - [6.3.3 Consideraciones de Rendimiento](#633-consideraciones-de-rendimiento)
  - [7. Sistema de Tickets TOTP](#7-sistema-de-tickets-totp)
    - [7.1 Algoritmo TOTP (RFC 6238)](#71-algoritmo-totp-rfc-6238)
      - [Fundamento teórico](#fundamento-teórico)
      - [Proceso de generación](#proceso-de-generación)
      - [Ventana de tolerancia](#ventana-de-tolerancia)
      - [Relación con estándares existentes](#relación-con-estándares-existentes)
    - [7.2 Formato del Payload QR](#72-formato-del-payload-qr)
      - [Estructura del código QR](#estructura-del-código-qr)
      - [Generación del código en el cliente](#generación-del-código-en-el-cliente)
      - [Almacenamiento seguro del secreto](#almacenamiento-seguro-del-secreto)
      - [Renovación visual del QR](#renovación-visual-del-qr)
    - [7.3 Flujo de Validación Offline](#73-flujo-de-validación-offline)
      - [Pre-evento: Descarga de la caché cifrada](#pre-evento-descarga-de-la-caché-cifrada)
      - [Estructura de la caché](#estructura-de-la-caché)
      - [Durante el evento: Validación local](#durante-el-evento-validación-local)
      - [Rendimiento](#rendimiento)
      - [Registro local de tickets usados](#registro-local-de-tickets-usados)
      - [Resolución de conflictos: first-scan-wins](#resolución-de-conflictos-first-scan-wins)
    - [7.4 Sincronización y Resolución de Conflictos](#74-sincronización-y-resolución-de-conflictos)
      - [Sincronización de escaneos pendientes](#sincronización-de-escaneos-pendientes)
      - [Propagación de revocaciones](#propagación-de-revocaciones)
      - [Refresco incremental de caché](#refresco-incremental-de-caché)
      - [Eventos del canal Phoenix](#eventos-del-canal-phoenix)
    - [7.5 Seguridad del Sistema](#75-seguridad-del-sistema)
      - [Protección del secreto TOTP](#protección-del-secreto-totp)
      - [Cifrado de la caché del escáner](#cifrado-de-la-caché-del-escáner)
      - [Aislamiento de credenciales del escáner](#aislamiento-de-credenciales-del-escáner)
      - [Revocación y respuesta ante incidentes](#revocación-y-respuesta-ante-incidentes)
      - [Auditoría inmutable](#auditoría-inmutable)
  - [8. Seguridad](#8-seguridad)
    - [8.1 Modelo de Autenticación](#81-modelo-de-autenticación)
      - [JWT RS256 con tokens asimétricos](#jwt-rs256-con-tokens-asimétricos)
      - [Almacenamiento seguro de refresh tokens](#almacenamiento-seguro-de-refresh-tokens)
      - [Estrategia de almacenamiento por plataforma](#estrategia-de-almacenamiento-por-plataforma)
      - [Bloqueo de cuenta por intentos fallidos](#bloqueo-de-cuenta-por-intentos-fallidos)
      - [Autenticación de dos factores (2FA)](#autenticación-de-dos-factores-2fa)
      - [OAuth2 con proveedores externos](#oauth2-con-proveedores-externos)
    - [8.2 Modelo RBAC](#82-modelo-rbac)
      - [Jerarquía de roles globales](#jerarquía-de-roles-globales)
      - [Roles con alcance por empresa](#roles-con-alcance-por-empresa)
      - [Enforcement mediante middleware Absinthe](#enforcement-mediante-middleware-absinthe)
      - [Verificación de membresía en mutaciones con alcance de empresa](#verificación-de-membresía-en-mutaciones-con-alcance-de-empresa)
      - [Restricción del backoffice](#restricción-del-backoffice)
    - [8.3 Validación y Sanitización de Inputs](#83-validación-y-sanitización-de-inputs)
      - [Validación en backend con Ecto Changesets](#validación-en-backend-con-ecto-changesets)
      - [Validación en frontend con Zod](#validación-en-frontend-con-zod)
      - [Módulo Zeny.Validation](#módulo-zenyvalidation)
      - [Módulo Zeny.Sanitization](#módulo-zenysanitization)
      - [Consultas parametrizadas exclusivamente](#consultas-parametrizadas-exclusivamente)
      - [Límites de GraphQL](#límites-de-graphql)
    - [8.4 Rate Limiting y Anti-Scraping](#84-rate-limiting-y-anti-scraping)
      - [Rate limiting distribuido con Hammer + Redis](#rate-limiting-distribuido-con-hammer--redis)
      - [Límites por IP y por usuario](#límites-por-ip-y-por-usuario)
      - [Detección de bots](#detección-de-bots)
      - [Monitor de actividad sospechosa](#monitor-de-actividad-sospechosa)
    - [8.5 Cumplimiento OWASP Top 10](#85-cumplimiento-owasp-top-10)
      - [Medidas transversales adicionales](#medidas-transversales-adicionales)
  - [9. Implementación y Retos](#9-implementación-y-retos)
    - [9.1 Decisiones Técnicas Clave (ADRs)](#91-decisiones-técnicas-clave-adrs)
      - [ADR-001: Elixir sobre Node.js para el backend](#adr-001-elixir-sobre-nodejs-para-el-backend)
      - [ADR-002: GraphQL sobre REST para la API cliente](#adr-002-graphql-sobre-rest-para-la-api-cliente)
      - [ADR-003: TOTP sobre QR estático para tickets](#adr-003-totp-sobre-qr-estático-para-tickets)
      - [ADR-004: Monorepo sobre polyrepo](#adr-004-monorepo-sobre-polyrepo)
      - [ADR-005: Property-based testing para rutas críticas](#adr-005-property-based-testing-para-rutas-críticas)
      - [ADR-006: Phoenix Channels sobre polling para tiempo real](#adr-006-phoenix-channels-sobre-polling-para-tiempo-real)
    - [9.2 Retos del Desarrollo en Windows/WSL](#92-retos-del-desarrollo-en-windowswsl)
      - [Ejecución dual: Elixir en WSL2, frontend en Windows](#ejecución-dual-elixir-en-wsl2-frontend-en-windows)
      - [Compilación de NIFs nativos](#compilación-de-nifs-nativos)
      - [Port forwarding y conectividad](#port-forwarding-y-conectividad)
      - [Limitaciones de inotify](#limitaciones-de-inotify)
      - [Caracteres especiales en la ruta del repositorio](#caracteres-especiales-en-la-ruta-del-repositorio)
      - [Solución: script helper run\_in\_api.sh](#solución-script-helper-run_in_apish)
    - [9.3 Optimizaciones de Rendimiento](#93-optimizaciones-de-rendimiento)
      - [Dataloader para prevención de N+1](#dataloader-para-prevención-de-n1)
      - [Patrón cache-aside con Redis](#patrón-cache-aside-con-redis)
      - [Offloading de búsqueda a Meilisearch](#offloading-de-búsqueda-a-meilisearch)
      - [Connection pooling](#connection-pooling)
      - [Procesamiento asíncrono con Oban](#procesamiento-asíncrono-con-oban)
      - [Auto-escalado horizontal](#auto-escalado-horizontal)
    - [9.4 Estrategia de Testing](#94-estrategia-de-testing)
      - [Métricas del test suite](#métricas-del-test-suite)
      - [Property-based testing con StreamData](#property-based-testing-con-streamdata)
      - [Tests de integración full-stack](#tests-de-integración-full-stack)
      - [Tests end-to-end con Playwright](#tests-end-to-end-con-playwright-1)
      - [Cobertura por aplicación](#cobertura-por-aplicación)
      - [CI gates](#ci-gates)
  - [10. Resultados y Conclusiones](#10-resultados-y-conclusiones)
    - [10.1 Métricas de Rendimiento](#101-métricas-de-rendimiento)
    - [10.2 Métricas de Calidad](#102-métricas-de-calidad)
      - [Suite de tests](#suite-de-tests)
      - [Cobertura de código](#cobertura-de-código)
      - [Análisis estático y compilación](#análisis-estático-y-compilación)
      - [Seguridad](#seguridad)
    - [10.3 Grado de Cumplimiento de Objetivos](#103-grado-de-cumplimiento-de-objetivos)
      - [Objetivos Generales](#objetivos-generales)
      - [Objetivos Específicos](#objetivos-específicos)
    - [10.4 Limitaciones](#104-limitaciones)
    - [10.5 Trabajo Futuro](#105-trabajo-futuro)
    - [10.6 Conclusiones Personales](#106-conclusiones-personales)
  - [11. Cumplimiento académico y criterios transversales](#11-cumplimiento-académico-y-criterios-transversales)
    - [11.1 Correspondencia con la estructura exigida en las bases](#111-correspondencia-con-la-estructura-exigida-en-las-bases)
    - [11.2 Correspondencia con el Proyecto Transversal Integrador](#112-correspondencia-con-el-proyecto-transversal-integrador)
    - [11.3 Sostenibilidad y empleabilidad](#113-sostenibilidad-y-empleabilidad)
    - [11.4 Preparación de la defensa](#114-preparación-de-la-defensa)
  - [12. Referencias](#12-referencias)
  - [Anexos](#anexos)

---

## 1. Introducción y Motivación

### 1.1 Contexto del Proyecto

ZENY es una plataforma SaaS (Software as a Service) de ticketing diseñada específicamente para eventos en vivo. Su propósito es ofrecer a organizadores de eventos una solución integral que abarca desde la creación y gestión de eventos hasta la venta de entradas y su validación en el punto de acceso, con un enfoque diferenciador en la resistencia al fraude mediante validación criptográfica.

La plataforma opera bajo un modelo multi-tenant, donde cada empresa organizadora dispone de su propio espacio aislado dentro del sistema para gestionar sus eventos, venues, equipos de trabajo y entradas. ZENY se compone de tres superficies cliente principales: una aplicación web unificada que incluye la web pública, el dashboard y el backoffice bajo `/backoffice/*`, una aplicación móvil para consumidores y una aplicación móvil para gestores/escáneres. Todas se conectan a un backend centralizado construido con Elixir y Phoenix.

El sistema está diseñado para soportar 50.000 usuarios concurrentes durante picos de venta, con tiempos de respuesta inferiores a 300ms en el percentil 99, y una validación de entradas en modo offline inferior a 50ms. Estos requisitos de rendimiento reflejan las condiciones reales de un evento en vivo, donde miles de asistentes llegan simultáneamente y la conectividad en el recinto puede ser limitada o inexistente.

### 1.2 Planteamiento del Problema

La industria del ticketing para eventos en vivo presenta varios problemas estructurales que afectan tanto a organizadores como a asistentes:

**Fraude en la reventa de entradas.** El mercado secundario de entradas genera pérdidas significativas para organizadores y frustra a consumidores legítimos. Las entradas tradicionales basadas en códigos QR estáticos son trivialmente duplicables: basta con una captura de pantalla para generar copias ilimitadas de una misma entrada. El primer código escaneado invalida al resto, dejando a compradores legítimos sin acceso al evento. Las soluciones existentes dependen de verificación online centralizada, lo que introduce un punto único de fallo.

**Validación offline en recintos con conectividad deficiente.** Los eventos en vivo se celebran frecuentemente en espacios donde la infraestructura de red es insuficiente para soportar la carga de miles de dispositivos simultáneos — festivales al aire libre, naves industriales, recintos históricos. Las plataformas de ticketing convencionales requieren conexión permanente a internet para validar entradas, lo que provoca colas, retrasos y una experiencia degradada en el acceso. La necesidad de una solución que funcione de forma fiable sin conectividad es un requisito operativo real que la mayoría de plataformas no resuelven adecuadamente.

**Experiencia de usuario deficiente en plataformas existentes.** Las plataformas de ticketing dominantes en el mercado español (Ticketmaster, Fever, Entradium, Fourvenues) presentan interfaces anticuadas, procesos de compra con excesiva fricción, y herramientas de gestión para organizadores que no se adaptan a las necesidades de eventos pequeños y medianos. Existe un espacio para una solución moderna que combine una experiencia de usuario fluida con capacidades técnicas avanzadas.

ZENY aborda estos tres problemas mediante un sistema de tickets basado en TOTP (Time-based One-Time Password), donde cada entrada genera códigos criptográficos que cambian cada 30 segundos, haciendo imposible la duplicación. El escáner puede validar estos códigos de forma completamente offline utilizando una caché cifrada con AES-256-GCM, sincronizando con el servidor cuando la conectividad se restablece.

### 1.3 Motivación Personal

La motivación principal para desarrollar ZENY como Trabajo de Fin de Grado es la oportunidad de construir una plataforma de producción completa que integre múltiples disciplinas de la ingeniería del software en un único proyecto cohesivo.

A diferencia de proyectos académicos que se limitan a prototipos o pruebas de concepto, ZENY es un sistema diseñado para operar en condiciones reales: con usuarios concurrentes, requisitos de seguridad estrictos, tolerancia a fallos y despliegue en infraestructura cloud. Este enfoque permite demostrar competencias que van más allá de la implementación de funcionalidades aisladas.

El proyecto combina tecnologías modernas que representan el estado actual de la industria:

- **Elixir y Phoenix** para el backend, aprovechando el modelo de concurrencia de la BEAM VM y los canales en tiempo real para propagación de revocaciones en menos de 1 segundo.
- **React Native con Expo** para las aplicaciones móviles, permitiendo desarrollo multiplataforma con acceso a capacidades nativas como la cámara para el escáner QR.
- **Next.js** para las aplicaciones web, con renderizado del lado del servidor y optimización de rendimiento.
- **PostgreSQL, Redis y Meilisearch** como capa de datos, combinando consistencia transaccional, baja latencia y búsqueda full-text.

Además, el proyecto aborda retos técnicos reales que no suelen aparecer en proyectos académicos convencionales: diseño offline-first con resolución de conflictos, validación criptográfica sin conexión, arquitectura multi-tenant con aislamiento de datos, y despliegue en múltiples entornos (local, NAS doméstico, AWS).

### 1.4 Justificación Académica

Este Trabajo de Fin de Grado demuestra el dominio de los principios fundamentales de la ingeniería del software adquiridos durante el grado, aplicados a un problema real de complejidad significativa:

**Arquitectura de software.** El proyecto implementa una arquitectura de microservicios ligera dentro de un monorepo, con separación clara de responsabilidades entre backend, frontend web, aplicaciones móviles y paquetes compartidos. Se aplican patrones arquitectónicos como CQRS (separación de lectura/escritura), Event Sourcing (audit logs inmutables), y Circuit Breaker (degradación graceful ante fallos de servicios externos).

**Seguridad informática.** ZENY implementa un modelo de seguridad en profundidad que cubre autenticación multifactor (JWT RS256, TOTP, OAuth2), autorización basada en roles con alcance por empresa, protección contra las vulnerabilidades del OWASP Top 10, cifrado de datos en reposo y en tránsito, y un sistema de auditoría completo. El sistema de tickets TOTP representa una aplicación práctica de criptografía aplicada (RFC 4226/6238, HMAC-SHA1, AES-256-GCM).

**Ingeniería de requisitos y testing.** El proyecto sigue una metodología spec-driven donde los requisitos formales preceden a la implementación. La estrategia de testing incluye tests unitarios, tests basados en propiedades (property-based testing con StreamData), tests de integración, y tests end-to-end con Playwright. El backend cuenta con más de 1.200 tests, incluyendo 70 tests de propiedades que verifican invariantes del sistema.

**Despliegue y operaciones.** Se documenta el ciclo de vida completo del software, desde el desarrollo local con Docker Compose hasta el despliegue en producción con Kubernetes en AWS, incluyendo infraestructura como código (Terraform), CI/CD (GitHub Actions), monitorización (Prometheus, Grafana, Jaeger), y procedimientos de disaster recovery.

**Gestión de proyecto.** El desarrollo se organiza en 17 fases con entregables definidos, siguiendo una metodología ágil adaptada con sprints de 1-2 semanas. Se utiliza un sistema de especificaciones formales (requirements → design → tasks) que permite trazabilidad completa entre requisitos y código implementado.

En conjunto, ZENY cubre el ciclo completo de desarrollo de software — desde la captura de requisitos hasta el despliegue en producción — demostrando la capacidad de aplicar de forma integrada los conocimientos adquiridos durante la titulación a un problema real del mercado.

---

## 2. Análisis del Mercado y Estado del Arte

### 2.1 Análisis Competitivo

El mercado de ticketing para eventos en vivo está dominado por un reducido número de plataformas que, a pesar de su posición consolidada, presentan carencias significativas en áreas como la prevención del fraude, la experiencia de usuario y la flexibilidad para organizadores pequeños y medianos. A continuación se analizan las principales plataformas competidoras.

#### DICE FM

DICE es una plataforma mobile-first con sede en Londres que ha crecido significativamente en el mercado europeo. Su propuesta de valor se centra en tres pilares:

- **Entradas no transferibles.** Las entradas están vinculadas a la cuenta del comprador y no pueden reenviarse ni capturarse en pantalla (la app bloquea capturas). Esto elimina la reventa no autorizada, aunque limita la flexibilidad del usuario.
- **Waiting list como mecanismo de reventa.** En lugar de permitir la reventa libre, DICE ofrece una lista de espera gestionada por la plataforma donde las entradas devueltas se redistribuyen al precio original.
- **Funciones sociales.** Los usuarios pueden ver qué amigos asisten a un evento, lo que fomenta la compra por impulso social.

Sin embargo, DICE no ofrece herramientas de gestión para organizadores más allá de la publicación del evento, no soporta validación offline, y su modelo de negocio se basa en comisiones al comprador que no son transparentes hasta el momento del pago.

#### Fever

Fever se posiciona como una plataforma de descubrimiento de experiencias más que como un sistema de ticketing puro. Su enfoque incluye:

- **Curación editorial.** Los eventos son seleccionados y presentados con un enfoque de marketing aspiracional, priorizando experiencias inmersivas y eventos exclusivos.
- **Fever Originals.** La plataforma produce sus propios eventos (Candlelight Concerts, Secret Cinema), lo que la convierte en competidor directo de los organizadores que usan su plataforma.
- **Marketing agresivo.** Inversión significativa en publicidad digital y notificaciones push para impulsar ventas.

Las limitaciones de Fever incluyen la falta de herramientas de gestión para organizadores independientes, la ausencia de un modelo SaaS (Fever controla la relación con el cliente final), y la inexistencia de medidas anti-fraude más allá de la verificación por email.

#### Ticketmaster

Ticketmaster (propiedad de Live Nation) es el líder global del mercado con una cuota dominante en eventos de gran escala. Su posición se sustenta en:

- **Escala masiva.** Contratos exclusivos con los principales recintos y promotoras a nivel mundial.
- **Infraestructura probada.** Capacidad para gestionar millones de transacciones simultáneas durante on-sales de artistas de primer nivel.
- **Verified Fan.** Sistema de pre-registro que intenta limitar la compra automatizada por bots.

No obstante, Ticketmaster es ampliamente criticado por:

- **Comisiones excesivas y opacas.** Las tasas de servicio pueden superar el 30% del precio base de la entrada, con cargos adicionales por "facilidad de entrega" o "procesamiento de pedido".
- **Experiencia de usuario deficiente.** Interfaces anticuadas, colas virtuales con tiempos impredecibles, y un proceso de compra con múltiples pasos innecesarios.
- **Conflicto de intereses.** La integración vertical con Live Nation genera un monopolio de facto que perjudica a organizadores independientes.
- **Reventa integrada.** A través de plataformas asociadas, Ticketmaster facilita la reventa a precios inflados, beneficiándose del mercado secundario que dice combatir.

#### Fourvenues

Fourvenues es una plataforma española especializada en el sector del ocio nocturno. Su propuesta incluye:

- **Gestión integral de venues.** Herramientas para control de aforo, listas de invitados, reservas VIP y gestión de RRPP (relaciones públicas).
- **Enfoque en discotecas y clubs.** Funcionalidades específicas para el sector nocturno: listas de entrada, mesas, botellas.
- **CRM integrado.** Base de datos de clientes con segmentación para campañas de marketing.

Las limitaciones de Fourvenues son su enfoque exclusivo en ocio nocturno (no sirve para conciertos, festivales o eventos culturales), la ausencia de medidas anti-fraude avanzadas, y la falta de aplicación móvil para el consumidor final.

#### Entradium

Entradium es una plataforma española orientada a organizadores pequeños y medianos que buscan una solución asequible:

- **Precios competitivos.** Comisiones más bajas que Ticketmaster, con opciones de tarifa plana para organizadores frecuentes.
- **Facilidad de uso.** Interfaz sencilla para crear y publicar eventos sin conocimientos técnicos.
- **Mercado español.** Presencia consolidada en eventos locales, teatro, y espectáculos de pequeño formato.

Sin embargo, Entradium carece de funcionalidades avanzadas: no ofrece validación offline, no tiene medidas anti-fraude más allá del código QR estático, no dispone de aplicación móvil nativa, y su infraestructura no está diseñada para soportar picos de alta concurrencia.

### 2.2 Tabla Comparativa de Funcionalidades

La siguiente tabla compara las funcionalidades clave de ZENY frente a las plataformas analizadas en seis dimensiones estratégicas:

| Plataforma | Anti-fraude | Validación Offline | Multi-tenant | Precios Abiertos | Escáner Móvil | API / Integraciones |
|---|---|---|---|---|---|---|
| **ZENY** | ✅ TOTP dinámico (30s), revocación <1s | ✅ Caché AES-256-GCM, <50ms | ✅ Aislamiento completo por empresa | ✅ Sin comisiones ocultas, self-hosted | ✅ App nativa con modo offline | ✅ GraphQL, REST scanner, webhooks |
| **DICE FM** | Parcial — entradas no transferibles, bloqueo de capturas | ❌ Requiere conexión | ❌ Plataforma cerrada | ❌ Comisiones opacas al comprador | ❌ Solo app consumidor | ❌ Sin API pública |
| **Fever** | ❌ Solo verificación por email | ❌ Requiere conexión | ❌ Fever controla la relación | ❌ Comisiones variables no transparentes | ❌ Sin escáner dedicado | ❌ Sin API pública |
| **Ticketmaster** | Parcial — Verified Fan, SafeTix (QR rotativo limitado) | ❌ Requiere conexión | ❌ Plataforma monolítica | ❌ Comisiones >30% + cargos ocultos | Parcial — app con funciones limitadas | Parcial — API privada para partners |
| **Fourvenues** | ❌ Sin medidas anti-fraude | ❌ Requiere conexión | ✅ Gestión multi-venue | ✅ Precios claros para organizadores | ❌ Sin app móvil | Parcial — integraciones limitadas |
| **Entradium** | ❌ QR estático duplicable | ❌ Requiere conexión | Parcial — separación básica | ✅ Comisiones bajas y transparentes | ❌ Sin app nativa | ❌ Sin API documentada |

**Lectura de la tabla:** ZENY es la única plataforma que ofrece simultáneamente validación anti-fraude criptográfica, funcionamiento offline del escáner, arquitectura multi-tenant completa, y una app de escáner móvil dedicada con capacidad offline. Las plataformas existentes cubren como máximo dos de estas seis dimensiones.

Adicionalmente, la siguiente tabla detalla funcionalidades complementarias:

| Funcionalidad | ZENY | DICE FM | Fever | Ticketmaster | Fourvenues | Entradium |
|---|---|---|---|---|---|---|
| Revocación en tiempo real (<1s) | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| App móvil consumidor | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Opción self-hosted (NAS/on-premise) | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Código abierto / auto-desplegable | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Resolución de conflictos offline | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

### 2.3 Diferenciación de ZENY

ZENY se diferencia del mercado existente mediante cinco innovaciones técnicas y arquitectónicas que, combinadas, no están presentes en ninguna plataforma competidora:

#### 2.3.1 Tickets TOTP con Rotación cada 30 Segundos

El sistema de tickets de ZENY se basa en el estándar TOTP (RFC 6238), el mismo protocolo utilizado en aplicaciones de autenticación como Google Authenticator. Cada entrada contiene un secreto criptográfico único que genera códigos QR dinámicos que cambian cada 30 segundos.

Este enfoque hace que la duplicación de entradas sea técnicamente imposible:

- Una captura de pantalla del código QR caduca en menos de 30 segundos.
- No existe un código estático que pueda compartirse o revenderse.
- El secreto criptográfico nunca abandona el dispositivo del comprador legítimo.
- La verificación utiliza HMAC-SHA1 con ventanas de tolerancia configurables para compensar desincronización de relojes.

A diferencia de DICE FM, que simplemente bloquea capturas de pantalla (una medida que puede eludirse con un segundo dispositivo), ZENY invalida criptográficamente cualquier copia del código porque el código válido ya habrá cambiado cuando se intente usar. Ticketmaster ha introducido SafeTix con rotación de códigos, pero su implementación depende de conexión permanente y no funciona offline.

#### 2.3.2 Validación Offline con Caché Cifrada AES-256-GCM

El escáner de ZENY puede validar entradas sin conexión a internet mediante una caché local cifrada con AES-256-GCM. Este diseño resuelve el problema real de la conectividad deficiente en recintos de eventos:

- **Pre-sincronización.** Antes del evento, el escáner descarga un hash cache cifrado con los secretos TOTP de todas las entradas válidas.
- **Validación local.** Durante el evento, el escáner genera el código TOTP esperado a partir del secreto almacenado y lo compara con el código presentado por el asistente. La decisión se toma en menos de 50ms.
- **Cifrado en reposo.** La caché se almacena cifrada con AES-256-GCM en el almacenamiento seguro del dispositivo (Keychain en iOS, Keystore en Android), de modo que un dispositivo comprometido no expone los secretos.
- **Sincronización diferida.** Cuando la conectividad se restablece, el escáner sincroniza los registros de escaneo con el servidor, aplicando resolución de conflictos por timestamp (first-scan-wins).

Ninguna plataforma competidora ofrece validación offline con garantías criptográficas equivalentes. Las soluciones existentes requieren conexión permanente o, en el mejor de los casos, almacenan listas de códigos válidos en texto plano sin cifrado.

#### 2.3.3 Anti-Scalping por Diseño

ZENY implementa un modelo anti-scalping que no depende de restricciones artificiales sobre el usuario, sino de propiedades criptográficas inherentes al sistema:

- **Vinculación a identidad.** Cada ticket está asociado a un usuario específico. El secreto TOTP se genera y almacena exclusivamente en el dispositivo del comprador original.
- **Imposibilidad de transferencia del secreto.** El secreto criptográfico reside en el almacenamiento seguro del dispositivo y no puede exportarse sin comprometer la seguridad del sistema operativo. Una captura de pantalla es inútil porque el código cambia cada 30 segundos.
- **Revocación en tiempo real.** Si se detecta un intento de uso fraudulento, el ticket puede revocarse instantáneamente a través de Phoenix Channels, propagándose a todos los escáneres conectados en menos de 1 segundo.
- **Reventa controlada (futuro).** El sistema permite implementar un mercado de reventa gestionado donde la transferencia requiere la generación de un nuevo secreto TOTP para el nuevo propietario, manteniendo la trazabilidad completa.

A diferencia de DICE FM (que bloquea capturas pero permite compartir la cuenta) o Ticketmaster (que ofrece reventa oficial a precios inflados), ZENY hace que la reventa no autorizada sea criptográficamente imposible sin necesidad de restricciones de software que degraden la experiencia del usuario legítimo.

#### 2.3.4 Arquitectura Multi-Tenant SaaS Completa

ZENY opera como una plataforma SaaS multi-tenant donde cada empresa organizadora dispone de un espacio completamente aislado:

- **Aislamiento de datos.** Cada consulta a la base de datos incluye un filtro por `company_id`, garantizando que ninguna empresa pueda acceder a datos de otra. Este aislamiento se aplica a nivel de contexto Ecto, no solo a nivel de interfaz.
- **RBAC con alcance por empresa.** El sistema de roles distingue entre roles globales (SUPERADMIN, SUPPORT) y roles con alcance por empresa (COMPANY_ADMIN, MANAGER), permitiendo que un mismo usuario tenga diferentes permisos en diferentes organizaciones.
- **Gestión independiente.** Cada empresa gestiona sus propios eventos, venues, equipos, entradas y configuración de forma autónoma, sin interferencia ni visibilidad cruzada.
- **Escalabilidad horizontal.** La arquitectura permite añadir nuevas empresas sin impacto en el rendimiento de las existentes, ya que el aislamiento se implementa a nivel de aplicación y base de datos.

Fourvenues ofrece gestión multi-venue pero no un verdadero aislamiento multi-tenant. Entradium separa organizadores pero sin el nivel de aislamiento y control de acceso que ZENY implementa. Ninguna de las plataformas analizadas ofrece un modelo SaaS donde el organizador tenga control total sobre su espacio con roles granulares.

#### 2.3.5 Arquitectura Open-Source y Auto-Desplegable

ZENY adopta una filosofía de código abierto que contrasta radicalmente con el modelo cerrado de todas las plataformas competidoras:

- **Código fuente disponible.** La totalidad del código — backend, frontend, aplicaciones móviles, infraestructura — es auditable y modificable por el organizador.
- **Despliegue self-hosted.** Los organizadores pueden ejecutar ZENY en su propia infraestructura (NAS doméstico, servidor dedicado, o cloud privado) eliminando la dependencia de un proveedor externo y los costes recurrentes de SaaS.
- **Docker Compose optimizado.** Configuración lista para hardware con 4-8 GB de RAM (NAS Synology/QNAP), con Caddy como reverse proxy para certificados SSL automáticos.
- **Sin vendor lock-in.** Al ser auto-desplegable, los organizadores mantienen soberanía total sobre sus datos, sin riesgo de que un cambio de política del proveedor afecte a su operación.
- **Extensibilidad.** La arquitectura modular (monorepo Nx con paquetes compartidos) permite a desarrolladores externos contribuir o adaptar la plataforma a necesidades específicas.

Esta opción está dirigida a organizadores de eventos recurrentes (salas de conciertos, teatros, asociaciones culturales) que prefieren control total sobre sus datos y no necesitan la escalabilidad del cloud. El coste operativo tras la adquisición del hardware es cero: sin comisiones por transacción ni cuotas mensuales de plataforma.

### 2.4 Posicionamiento en el Mercado

ZENY se posiciona en un nicho no cubierto por las plataformas existentes: organizadores de eventos pequeños y medianos que necesitan seguridad de nivel enterprise sin los costes ni la complejidad asociados. La combinación de tickets TOTP, validación offline, y despliegue flexible (cloud o self-hosted) crea una propuesta de valor única que no puede replicarse añadiendo funcionalidades a las plataformas existentes, ya que requiere un rediseño fundamental del modelo de validación de entradas.

---

## 3. Objetivos

### 3.1 Objetivos Generales

Los objetivos generales definen las metas de alto nivel que el proyecto persigue como contribución tanto al ámbito técnico como al académico.

| ID | Objetivo General | Descripción |
|----|-----------------|-------------|
| OG1 | Diseñar e implementar una plataforma SaaS de ticketing completa para eventos en vivo | Cubrir el ciclo completo desde la creación y gestión de eventos hasta la venta de entradas y su validación en el punto de acceso, operando bajo un modelo multi-tenant donde cada empresa organizadora dispone de un espacio aislado con gestión autónoma. |
| OG2 | Desarrollar un sistema de validación de entradas resistente al fraude basado en criptografía TOTP | Implementar un mecanismo donde cada entrada genera códigos criptográficos que cambian cada 30 segundos (RFC 6238), eliminando la posibilidad de duplicación mediante capturas de pantalla o compartición de códigos estáticos. |
| OG3 | Crear un escáner offline capaz de validar entradas sin conectividad a internet | Diseñar una arquitectura que permita a los dispositivos de escaneo funcionar de forma autónoma en recintos con conectividad limitada o inexistente, utilizando cachés cifradas con AES-256-GCM y sincronización diferida sin degradación de la seguridad. |
| OG4 | Demostrar el dominio de la ingeniería del software full-stack a lo largo del ciclo de vida completo | Aplicar de forma integrada los conocimientos adquiridos durante el Grado en Ingeniería Informática, desde la captura de requisitos y diseño arquitectónico hasta el despliegue en producción, testing exhaustivo y documentación técnica. |

### 3.2 Objetivos Específicos

Los objetivos específicos descomponen los objetivos generales en metas concretas, medibles y verificables que guían la implementación del sistema.

| ID | Objetivo Específico | Métrica de Verificación |
|----|---------------------|------------------------|
| OE1 | Implementar una arquitectura multi-tenant con aislamiento de datos por empresa y control de acceso basado en roles (RBAC), soportando roles globales (SUPERADMIN, SUPPORT) y roles con alcance por empresa (COMPANY_ADMIN, MANAGER). | Ninguna consulta devuelve datos de una empresa a usuarios de otra; tests de aislamiento verifican filtrado por `company_id` en todos los contextos. |
| OE2 | Construir un sistema de autenticación seguro con JWT RS256, autenticación de dos factores (TOTP), OAuth2 (Google y Apple) y gestión completa de sesiones con refresh tokens y revocación. | Access tokens de 15 minutos, refresh tokens de 7 días, bcrypt cost ≥ 12, flujos de 2FA y OAuth2 verificados con tests de integración. |
| OE3 | Desarrollar aplicaciones móviles multiplataforma (consumidor + gestor/escáner) con Expo y React Native, compartiendo lógica de negocio mediante paquetes del monorepo. | Apps funcionales en iOS y Android desde un único codebase; `apps/mobile-user` y `apps/mobile-manager` con navegación, autenticación y funcionalidades específicas operativas. |
| OE4 | Implementar revocación de tickets en tiempo real mediante canales WebSocket (Phoenix Channels) con propagación inferior a 1 segundo a todos los escáneres conectados. | Medición de latencia de propagación < 1s en tests de integración; broadcast verificado en canal `scanner:EVENT_ID`. |
| OE5 | Diseñar y desplegar infraestructura como código (IaC) para múltiples entornos: desarrollo local (Docker Compose), NAS doméstico (Caddy + auto-SSL) y producción cloud (AWS con Terraform + Kubernetes/EKS). | Entornos desplegables de forma reproducible; Terraform `plan` sin errores; Docker Compose levanta el stack completo con un comando. |
| OE6 | Alcanzar una cobertura de tests superior al 80% combinando tests unitarios, tests basados en propiedades (property-based testing con StreamData), tests de integración y tests end-to-end con Playwright. | > 1.200 tests unitarios/integración, > 70 tests de propiedades, 27 tests E2E; cobertura medida con ExCoveralls y reportada en CI. |
| OE7 | Implementar una API GraphQL con tiempo de respuesta inferior a 300ms en el percentil 99, capaz de soportar 50.000 usuarios concurrentes durante picos de venta de entradas. | Scripts k6 de carga con 50.000 VUs; umbrales de p99 < 300ms definidos en los tests de rendimiento; HPA configurado para escalar de 3 a 20 pods. |
| OE8 | Construir un sistema de búsqueda full-text con tiempo de respuesta inferior a 100ms utilizando Meilisearch, con indexación automática de eventos y fallback a base de datos cuando el servicio no está disponible. | Búsqueda de eventos con latencia < 100ms medida en k6; indexación automática vía Oban worker; degradación graceful verificada en tests. |

### 3.3 Correspondencia entre Objetivos y Funcionalidades Implementadas

La siguiente tabla establece la trazabilidad entre cada objetivo y las fases, componentes y funcionalidades del sistema que lo satisfacen. Esta correspondencia permite verificar que cada objetivo se materializa en artefactos concretos del proyecto.

| Objetivo | Fases | Componentes / Funcionalidades | Estado |
|----------|-------|-------------------------------|--------|
| **OG1** | 1–6, 14–16 | Monorepo Nx, API Phoenix (GraphQL + REST), apps web/móvil, gestión de eventos y venues, venta de entradas, validación en punto de acceso | ✅ Completo |
| **OG2** | 16 | `packages/totp` (RFC 4226/6238, HMAC-SHA1, Base32), `Zeny.Tickets` context, QR dinámico con rotación 30s, secreto único por entrada | ✅ Completo |
| **OG3** | 16 | Caché cifrada AES-256-GCM en almacenamiento seguro, `expo-sqlite` used-log, sync queue con resolución de conflictos, Phoenix Channel para revocación | ✅ Completo |
| **OG4** | 1–17 | Spec-driven development (requirements → design → tasks), CI/CD (GitHub Actions), documentación técnica, despliegue multi-entorno, TFG académico | ✅ Completo |
| **OE1** | 2–3 | `UserCompanyRole` schema, RBAC middleware Absinthe, filtrado por `company_id` en todos los contextos Ecto, roles globales y por empresa | ✅ Completo |
| **OE2** | 2 | Guardian JWT RS256 (access 15min + refresh 7d), TOTP 2FA con backup codes, OAuth2 Google/Apple (ueberauth), session tracking y revocación | ✅ Completo |
| **OE3** | 6, 15 | `apps/mobile-user` (Expo SDK 52, React Native), `apps/mobile-manager` (Expo SDK 52, scanner mode), paquetes compartidos `@zeny/types`, `@zeny/api-client` | ✅ Completo |
| **OE4** | 16 | Phoenix Channel `scanner:EVENT_ID`, broadcast de revocación < 1s, `Zeny.Tickets.revoke_ticket/2` con notificación a escáneres conectados | ✅ Completo |
| **OE5** | 14 | `docker-compose.yml` (local), `docker-compose.nas.yml` + Caddy (NAS), Terraform modules (VPC, EKS, RDS, ElastiCache, S3, CloudFront), K8s manifests | ✅ Completo |
| **OE6** | 8, 10, 12 | 1.235 tests backend (ExUnit + StreamData), 70 property tests, Playwright E2E 27/27, ExCoveralls, GitHub Actions CI con gates de calidad | ✅ Completo |
| **OE7** | 9, 11, 14 | Absinthe GraphQL con Dataloader, HPA (3–20 pods), k6 load tests (50k VUs, p99 < 300ms), Prometheus alertas de latencia, rate limiting (Hammer + Redis) | ✅ Completo |
| **OE8** | 5 | `Zeny.Search` (Meilisearch client), `SearchIndexWorker` + `SearchSyncWorker` (Oban), GraphQL `search` parameter, DB fallback vía `GracefulDegradation` | ✅ Completo |

### 3.4 Planificación temporal y evaluación de coste

La planificación del proyecto se ha organizado por fases funcionales, de forma que cada bloque produzca entregables verificables antes de avanzar al siguiente. Esta planificación responde a las bases del Proyecto Intermodular, que recomiendan documentar la ejecución, el seguimiento y los recursos utilizados.

| Bloque | Fases | Entregables principales |
|---|---|---|
| Infraestructura base | 1 | Monorepo Nx, Docker Compose, Phoenix API, PostgreSQL, Redis y CI inicial |
| Identidad y negocio | 2–5 | Autenticación, RBAC, usuarios, empresas, venues, eventos y búsqueda |
| Clientes | 6 | Web unificada, dashboard, `/backoffice/*` y aplicaciones móviles iniciales |
| Plataforma operativa | 7–11 | Jobs, notificaciones, seguridad, observabilidad, testing y producción |
| Hardening y despliegue | 12–14 | Deuda técnica, i18n, Docker/NAS/AWS y scripts de demo |
| Producto final | 15–16 | Compra de tickets, QR dinámico, scanner online/offline y revocación |
| Defensa académica | 17–18 | Demo, memoria, manuales, presentación, vídeo y criterios transversales |

| Recurso | Coste estimado | Justificación |
|---|---:|---|
| Desarrollo local | 0 EUR | Uso de equipo propio y herramientas open-source |
| Servicios locales Docker | 0 EUR | PostgreSQL, Redis, Meilisearch, Mailhog y Jaeger sin licencias |
| NAS doméstico para demo | 26–52 EUR/año | Hardware reutilizado, consumo aproximado de 15–30 W |
| EC2 demo opcional | ~66 USD/mes | Alternativa cloud económica para demo pública |
| AWS producción teórica | ~2.152 USD/mes | Arquitectura completa con EKS, RDS, ElastiCache, S3 y observabilidad |

Para la defensa se prioriza el despliegue local o NAS, porque permite demostrar el sistema completo sin asumir costes cloud permanentes. AWS queda documentado como opción de producción, no como requisito para aprobar la demo.

### 3.5 Análisis de requisitos

Los requisitos funcionales y no funcionales se han definido antes de implementar, siguiendo el enfoque spec-driven. La versión detallada se encuentra en `.kiro/specs/core-platform-foundation/requirements.md`; la siguiente tabla resume los requisitos que sustentan la memoria:

| Tipo | Requisito | Evidencia |
|---|---|---|
| Funcional | Registro, login, refresh, 2FA y OAuth2 | Contextos de cuentas, auth resolvers y pruebas de integración |
| Funcional | Gestión de empresas, managers, venues y eventos | GraphQL CRUD, RBAC y dashboard de organizador |
| Funcional | Compra de entradas y generación de tickets | Órdenes, ticket types, Stripe PaymentIntent y tickets TOTP |
| Funcional | Validación online/offline | REST scanner API, Phoenix Channels, caché cifrada y sync queue |
| Funcional | Backoffice administrativo | Usuarios, empresas, auditoría, salud del sistema y bulk actions |
| No funcional | Seguridad por defecto | JWT RS256, bcrypt, rate limiting, sanitización, CSP y auditoría |
| No funcional | Rendimiento | Objetivos API <300ms p99, scanner online <100ms y offline <50ms |
| No funcional | Mantenibilidad | Monorepo, paquetes compartidos, CI, tests y documentación |
| No funcional | Accesibilidad | Labels, contraste, tamaños táctiles y flujos E2E |

---

## 4. Metodología

El desarrollo de ZENY sigue una metodología híbrida que combina principios ágiles con un enfoque formal de especificación. Esta combinación permite mantener la flexibilidad iterativa de las metodologías ágiles mientras se garantiza la trazabilidad y verificabilidad propias de los métodos formales.

### 4.1 Metodología ágil adaptada (Spec-Driven Development)

La metodología adoptada se denomina *Spec-Driven Development* (desarrollo dirigido por especificaciones). A diferencia de un enfoque ágil puro donde los requisitos emergen durante el sprint, en ZENY cada funcionalidad comienza con una especificación formal que precede a la implementación.

**Fuente de verdad — el directorio `.kiro/specs/`:**

Todas las especificaciones residen en el directorio `.kiro/specs/` del repositorio. Este directorio es la fuente de verdad del proyecto: define qué se construye, cómo se construye y en qué orden. Cada feature o módulo del sistema tiene su propia carpeta de especificación que contiene los tres documentos del flujo:

- `requirements.md` — requisitos formales con criterios de aceptación
- `design.md` — diseño técnico y arquitectónico
- `tasks.md` — plan de implementación con tareas atómicas y checkboxes de progreso

Los criterios de aceptación se definen *antes* de que comience la implementación, garantizando que el desarrollador sabe exactamente qué debe cumplir cada pieza de código.

**Flujo de trabajo por funcionalidad:**

1. **Requirements (requisitos formales):** Se redacta un documento `requirements.md` con historias de usuario y criterios de aceptación verificables. Cada criterio sigue el formato WHEN/SHALL para eliminar ambigüedad.
2. **Design (diseño técnico):** Se elabora un documento `design.md` que define la arquitectura, modelos de datos, contratos de API y estrategia de testing para satisfacer los requisitos.
3. **Tasks (plan de implementación):** Se descompone el diseño en tareas atómicas en `tasks.md`, cada una con subtareas específicas, referencias a requisitos y criterios de verificación.

**Trazabilidad requisito → código:**

Cada tarea referencia explícitamente los requisitos que implementa mediante identificadores numéricos (e.g., `_Requirements: 1.1, 1.2, 1.7_`). Esto permite rastrear cualquier línea de código hasta el requisito de negocio que la justifica, y verificar que ningún requisito queda sin implementar.

**Iteración con checkpoints:**

Al final de cada fase se ejecuta un checkpoint de verificación que confirma:
- Todos los tests pasan (unitarios, de propiedades, integración, E2E según aplique).
- El código compila sin warnings (`--warnings-as-errors`).
- El análisis estático no reporta problemas (`credo --strict`).
- Los criterios de aceptación de los requisitos se cumplen.

Solo cuando el checkpoint es satisfactorio se avanza a la siguiente fase. Este mecanismo previene la acumulación de deuda técnica entre fases.

### 4.2 Enfoque por fases

El proyecto se organiza en 20 fases distribuidas en tres bloques:

| Bloque | Fases | Descripción |
| --- | --- | --- |
| Core (11 fases) | 1–11 | Infraestructura, autenticación, gestión de usuarios/empresas/eventos, búsqueda, frontend, jobs, seguridad, observabilidad, testing y producción |
| Extended (6 fases) | 12–16 | Deuda técnica, internacionalización, despliegue, frontend completo, sistema de tickets y escáner |
| Documentación y futuro (3 fases) | 17–20 | Demo, documentación académica, funcionalidades futuras opcionales, actualización post-TFG |

**Desglose detallado de las fases:**

- **Fase 1:** Infraestructura core (Nx monorepo, Docker Compose, Phoenix API, migraciones, Redis, health checks, CI/CD)
- **Fase 2:** Autenticación y autorización (registro, JWT RS256, login, refresh tokens, password reset, OTP, 2FA, OAuth2, RBAC, sesiones)
- **Fase 3:** Gestión de usuarios y empresas (perfiles, uploads, eliminación de cuenta, empresas, invitaciones, auditoría)
- **Fase 4:** Gestión de eventos y venues (CRUD de venues, CRUD de eventos, listado y filtrado, GraphQL)
- **Fase 5:** Búsqueda y descubrimiento (Meilisearch, indexación, búsqueda full-text, fallback a base de datos)
- **Fase 6:** Aplicaciones frontend (web unificada Next.js, mobile consumidor Expo, mobile gestor Expo)
- **Fase 7:** Background jobs y notificaciones (Oban, emails, SMS, webhooks, procesamiento de imágenes)
- **Fase 8:** Seguridad (rate limiting, bot detection, validación de inputs, headers de seguridad, file security)
- **Fase 9:** Monitorización y observabilidad (logging estructurado, Sentry, telemetría, Prometheus, Grafana, tracing)
- **Fase 10:** Testing y documentación (cobertura, API docs, developer docs)
- **Fase 11:** Producción (Terraform, K8s, secrets, backups, disaster recovery, load testing, graceful degradation)
- **Fase 12:** Deuda técnica (cobertura API, GraphQL limits, resolvers móviles)
- **Fase 13:** Internacionalización (Gettext ES/EN, next-intl, expo-localization)
- **Fase 14:** Despliegue (local, NAS con Caddy, AWS con Terraform)
- **Fase 15:** Frontend completo (UX polish web unificada, mobile consumidor, mobile gestor)
- **Fase 16:** Sistema de tickets y escáner (tipos de ticket, compra con Stripe, QR TOTP, escáner offline, revocación en tiempo real)
- **Fase 17:** Demo y presentación TFG (seed data, walkthrough, testing final)
- **Fase 18:** Documentación académica (TFG.md, Manual Técnico, Manual de Usuario, presentación)
- **Fase 19:** Funcionalidades futuras (marketplace, social, analytics — opcionales)
- **Fase 20:** Actualización post-TFG (documentación de funcionalidades añadidas tras la entrega)

**Entregables por fase y checkpoints:**

Cada fase define un conjunto de entregables concretos y un checkpoint de verificación. El checkpoint es una tarea específica al final de cada fase que verifica que todos los criterios de aceptación se cumplen antes de avanzar. Por ejemplo, la Fase 2 (Autenticación) entrega: registro, login, refresh tokens, reset de contraseña, verificación telefónica, 2FA, OAuth2, RBAC y gestión de sesiones — verificados mediante 363 tests sin fallos y compilación limpia.

**Gestión de dependencias (DAG):**

Las dependencias entre fases y entre tareas dentro de cada fase se modelan como un grafo acíclico dirigido (DAG). Las fases 1–5 son estrictamente secuenciales (cada una depende de la anterior). A partir de la Fase 6, algunas fases pueden ejecutarse en paralelo cuando no comparten dependencias. Por ejemplo, la Fase 7 (Background Jobs) y la Fase 8 (Security Hardening) pueden desarrollarse simultáneamente porque operan sobre módulos independientes del backend.

**Waves (ejecución paralela dentro de fases):**

Dentro de cada fase, las tareas se agrupan en *waves* de ejecución paralela. Las tareas sin dependencias mutuas se implementan simultáneamente, mientras que las tareas dependientes esperan a que sus predecesoras completen su checkpoint. Esto optimiza el tiempo de desarrollo sin comprometer la integridad del sistema.

### 4.3 Herramientas de desarrollo

#### Nx (gestión del monorepo)

Nx gestiona el workspace completo del proyecto, que incluye el API (`api`), la web unificada (`web`), las aplicaciones móviles (`mobile-user`, `mobile-manager`) y paquetes compartidos (`ui`, `types`, `api-client`, `config`, `totp`). Sus funciones principales son:

- **Orquestación de tareas:** Ejecuta lint, typecheck, test y build respetando el grafo de dependencias entre proyectos.
- **Caché de computación:** Almacena resultados de tareas anteriores y los reutiliza cuando los inputs no han cambiado, reduciendo tiempos de CI de minutos a segundos.
- **Affected commands:** Detecta qué proyectos se ven afectados por un cambio y ejecuta solo las verificaciones necesarias (`nx affected --target=test`).

#### GitHub Actions (CI/CD)

El pipeline de integración continua se ejecuta en cada push y pull request. Los workflows incluyen:

- **Lint:** Credo (Elixir) + ESLint 9 (TypeScript/JavaScript) para análisis estático.
- **Typecheck:** Dialyzer (Elixir) + TypeScript strict mode para verificación de tipos.
- **Test:** ExUnit + StreamData (backend), Vitest (frontend), Playwright (E2E).
- **Build:** Compilación de releases Elixir y builds de Next.js standalone.
- **Security:** Sobelow (vulnerabilidades Phoenix), mix_audit (dependencias Hex), CodeQL (análisis semántico), TruffleHog (secretos en código).
- **Deploy:** Despliegue automático a staging tras merge a main; despliegue a producción con aprobación manual y estrategia blue-green.

#### Kiro / Desarrollo asistido por IA

El proyecto utiliza agentes de IA como herramienta de desarrollo, siguiendo el paradigma spec-driven:

- Los agentes reciben las especificaciones formales (requirements, design, tasks) como contexto.
- Implementan tareas atómicas una a una, verificando contra los criterios de aceptación.
- El desarrollador humano revisa, valida y aprueba cada implementación.
- Los agentes no toman decisiones arquitectónicas — ejecutan el plan definido en las especificaciones.

Este enfoque permite acelerar la implementación de tareas repetitivas (CRUD, tests, configuración) mientras el desarrollador se concentra en decisiones de diseño y resolución de problemas complejos.

#### Property-Based Testing (StreamData)

Además de tests unitarios convencionales, el proyecto emplea testing basado en propiedades para verificar invariantes del sistema con inputs generados automáticamente:

- **StreamData** genera datos aleatorios que cumplen restricciones definidas (emails válidos, contraseñas con requisitos de complejidad, fechas coherentes).
- Las propiedades expresan invariantes universales: "para todo usuario registrado con credenciales válidas, el login devuelve tokens" o "para todo evento con start_date > end_date, la creación falla".
- El backend cuenta con más de 70 tests de propiedades que cubren autenticación, autorización, gestión de eventos, validación de archivos y auditoría.

Este enfoque complementa los tests unitarios al descubrir casos límite que un desarrollador no anticiparía manualmente.

#### Playwright (testing end-to-end)

Playwright ejecuta tests E2E contra la aplicación web unificada, incluyendo los flujos públicos, de dashboard y de backoffice, simulando interacciones reales de usuario en un navegador Chromium:

- 27 tests E2E verifican flujos completos: registro → login → crear empresa → crear evento → publicar → buscar.
- Los tests se ejecutan contra el stack completo (Phoenix API + PostgreSQL + Redis + Meilisearch).
- Se ejecutan tanto en desarrollo local como en CI con `workers: 1` para evitar artefactos de rate-limiting.

#### Docker Compose (entorno de desarrollo local)

Docker Compose proporciona un entorno de desarrollo reproducible con todos los servicios necesarios:

- **PostgreSQL 16:** Base de datos principal con health checks.
- **Redis 7:** Caché, rate limiting, sesiones y colas.
- **Meilisearch:** Motor de búsqueda full-text para eventos.
- **Mailhog:** Servidor SMTP de desarrollo para verificar emails.
- **Prometheus + Grafana + Jaeger:** Stack de observabilidad para desarrollo.

Un único comando (`docker compose up -d`) levanta todo el entorno, garantizando que cualquier desarrollador puede reproducir el sistema completo independientemente de su máquina.

#### Quality gates (puertas de calidad)

El proyecto define puertas de calidad estrictas que deben superarse antes de cualquier merge:

- **`mix compile --warnings-as-errors`:** Ningún warning del compilador Elixir se tolera; todos deben resolverse antes de integrar código.
- **`mix credo --strict`:** Análisis estático de código Elixir con reglas estrictas de estilo, complejidad y consistencia.
- **ESLint 9 (flat config):** Análisis estático de TypeScript/JavaScript con reglas de calidad y consistencia.
- **TypeScript strict mode:** Verificación de tipos con `strict: true` en todos los proyectos frontend, eliminando `any` implícitos y garantizando type safety.
- **Tests sin fallos:** La suite completa de tests debe pasar sin excepciones.

Estas puertas se ejecutan automáticamente en CI y bloquean el merge de cualquier pull request que no las supere.

#### Documentación técnica

La documentación del proyecto se mantiene como código dentro del repositorio:

- **Markdown in-repo:** Toda la documentación técnica reside en el directorio `docs/` y en archivos raíz (`CONTEXT.md`, `ROADMAP.md`, `STACK.md`), versionada junto al código.
- **Diagramas Mermaid:** Los diagramas de arquitectura, flujos y modelos de datos se escriben en sintaxis Mermaid, renderizables directamente en GitHub y en herramientas de documentación.
- **API docs auto-generados:** El módulo `ZenyWeb.ApiDocs` genera automáticamente documentación GraphQL (introspección JSON + SDL) y OpenAPI para los endpoints REST del escáner, servidos en `/docs` durante desarrollo.

### 4.4 Estrategia de Testing

La estrategia de testing de ZENY combina múltiples niveles de verificación para garantizar la corrección del sistema desde la lógica de negocio individual hasta los flujos completos de usuario.

#### Property-based testing (StreamData)

El nivel más riguroso de testing en ZENY es el testing basado en propiedades, que verifica invariantes universales del sistema con inputs generados automáticamente:

- **StreamData** genera datos aleatorios que cumplen restricciones definidas (emails válidos, contraseñas con requisitos de complejidad, fechas coherentes, UUIDs, roles válidos).
- Las propiedades expresan invariantes que deben cumplirse para *cualquier* input válido: "para todo usuario registrado con credenciales válidas, el login devuelve tokens" o "para todo evento con start_date > end_date, la creación falla con error de validación".
- El backend cuenta con más de 70 tests de propiedades que cubren: autenticación (registro, login, tokens), autorización (RBAC, aislamiento multi-tenant), gestión de eventos (validaciones, visibilidad), validación de archivos (tipos MIME, tamaños), auditoría (inmutabilidad de logs), idempotencia y timezone handling.
- Este enfoque descubre casos límite que un desarrollador no anticiparía manualmente, como combinaciones de caracteres Unicode en nombres de usuario o fechas en zonas horarias con offset no estándar.

#### Tests unitarios para lógica de negocio

Los tests unitarios verifican el comportamiento correcto de funciones y módulos individuales:

- Cada contexto Ecto (`Zeny.Accounts`, `Zeny.Companies`, `Zeny.Events`, `Zeny.Tickets`, `Zeny.Search`) tiene su propia suite de tests unitarios.
- Los tests cubren tanto el camino feliz como los casos de error: validaciones de changeset, permisos insuficientes, recursos no encontrados, conflictos de unicidad.
- Se ejecutan con `mix test.fast` (excluye tests que requieren servicios externos) para feedback rápido durante desarrollo.

#### Tests de integración GraphQL full-stack

Los tests de integración verifican el comportamiento del sistema completo a través de la capa HTTP:

- Utilizan `ConnCase` de Phoenix para enviar peticiones HTTP reales que atraviesan toda la pipeline: plugs → autenticación → Absinthe → resolvers → Ecto → base de datos.
- Cubren flujos completos: registro → login → crear empresa → crear evento → publicar → buscar → archivar.
- Verifican el contrato GraphQL exacto que consumen las aplicaciones frontend, incluyendo la forma de los errores y la paginación por cursor.
- Detectan bugs que los tests unitarios no capturan, como problemas de serialización de enums entre Ecto y Absinthe.

#### Tests end-to-end con Playwright

Playwright ejecuta tests E2E contra la web unificada, simulando interacciones reales de usuario en un navegador Chromium:

- **27 tests E2E** verifican flujos completos en web pública/dashboard (10) y namespace `/backoffice/*` (17): registro, login, navegación, gestión de empresas, gestión de eventos, panel de administración.
- Los tests se ejecutan contra el stack completo (Phoenix API + PostgreSQL + Redis + Meilisearch + Next.js).
- Se ejecutan con `workers: 1` tanto en desarrollo local como en CI para evitar artefactos de rate-limiting cuando las suites se ejecutan desde la misma IP.
- Verifican accesibilidad (WCAG AA) y comportamiento responsive.

#### Objetivos de cobertura

| Ámbito | Objetivo | Estado actual |
| --- | --- | --- |
| Backend global | ≥ 80% | ~80% (1.235 tests, 0 fallos) |
| Rutas críticas (auth, tickets, pagos) | ≥ 90% | Verificado con ExCoveralls |
| Frontend web unificado | ≥ 80% | 80.0% líneas web + 94.31% líneas legacy backoffice antes de la unificación |
| Mobile user | ≥ 80% | 95.65% líneas |
| Mobile manager | ≥ 80% | 100% líneas |

La cobertura se mide con ExCoveralls (backend) y los reporters nativos de Jest/Vitest (frontend), y se reporta como artefacto en cada ejecución de CI.

#### CI gates que bloquean merges

Ningún pull request puede fusionarse a `main` sin superar todas las verificaciones automáticas:

1. **Compilación limpia:** `mix compile --warnings-as-errors` — ningún warning tolerado.
2. **Análisis estático:** `mix credo --strict` + ESLint 9 — sin violaciones de estilo ni complejidad.
3. **Verificación de tipos:** TypeScript strict mode en todos los proyectos frontend.
4. **Tests completos:** ExUnit + StreamData (backend) + Vitest (frontend) + Playwright (E2E) — todos deben pasar.
5. **Seguridad:** Sobelow (vulnerabilidades Phoenix), mix_audit (dependencias Hex), CodeQL (análisis semántico).

Si cualquier gate falla, el merge se bloquea automáticamente hasta que el desarrollador resuelve el problema. Este mecanismo previene la introducción de regresiones y mantiene la calidad del código a lo largo de todo el ciclo de desarrollo.

### 4.5 Gestión del código fuente

#### Conventional Commits

Todos los commits siguen la especificación [Conventional Commits](https://www.conventionalcommits.org/), que estructura los mensajes en categorías semánticas:

| Prefijo | Uso |
| --- | --- |
| `feat:` | Nueva funcionalidad |
| `fix:` | Corrección de bug |
| `chore:` | Mantenimiento (dependencias, configuración) |
| `docs:` | Documentación |
| `test:` | Tests nuevos o modificados |
| `refactor:` | Reestructuración sin cambio funcional |
| `perf:` | Mejora de rendimiento |
| `ci:` | Cambios en CI/CD |

Esta convención permite generar changelogs automáticos, facilita la revisión de código y proporciona un historial legible del proyecto.

#### Feature branches y pull requests

El flujo de trabajo Git sigue el modelo de feature branches:

1. Se crea una rama desde `main` para cada funcionalidad o corrección.
2. El desarrollo se realiza en la rama con commits atómicos.
3. Al completar la funcionalidad, se abre un pull request hacia `main`.
4. El pipeline de CI ejecuta automáticamente todas las verificaciones.
5. Tras pasar las verificaciones, se realiza el merge.

#### Verificaciones automáticas antes del merge

Ningún pull request puede fusionarse a `main` sin superar:

- **Lint:** Análisis estático sin errores (Credo + ESLint).
- **Typecheck:** Verificación de tipos sin errores (Dialyzer + TypeScript).
- **Test:** Suite completa de tests sin fallos.
- **Build:** Compilación exitosa de todos los proyectos afectados.

Estas verificaciones se ejecutan automáticamente en GitHub Actions y actúan como puerta de calidad que previene la introducción de regresiones en la rama principal.

---

## 5. Arquitectura y Diseño

Este capítulo presenta la arquitectura del sistema ZENY utilizando el modelo C4 de Simon Brown, que estructura la documentación arquitectónica en cuatro niveles de abstracción progresiva: contexto, contenedores, componentes y código. Los diagramas se complementan con una justificación tecnológica que fundamenta cada decisión de diseño.

### 5.1 Diagrama de Contexto del Sistema (C4 Level 1)

El diagrama de contexto muestra ZENY como sistema central y sus relaciones con los actores humanos y sistemas externos que interactúan con él. Este nivel de abstracción permite comprender el alcance del sistema sin entrar en detalles de implementación.

```mermaid
C4Context
    title Sistema ZENY — Diagrama de Contexto (C4 Level 1)

    Person(consumer, "Consumidor", "Usuario final que busca eventos, compra entradas y las presenta en el acceso")
    Person(manager, "Gestor / Escáner", "Empleado de la empresa organizadora que gestiona eventos y valida entradas en el punto de acceso")
    Person(admin, "Administrador", "Operador de la plataforma con acceso al backoffice para supervisión global")

    System(zeny, "ZENY Platform", "Plataforma SaaS de ticketing para eventos en vivo con validación resistente al fraude mediante TOTP")

    System_Ext(stripe, "Stripe", "Procesamiento de pagos: PaymentIntents, webhooks de confirmación y reembolsos")
    System_Ext(twilio, "Twilio", "Envío de SMS para verificación OTP y notificaciones transaccionales")
    System_Ext(s3, "Amazon S3", "Almacenamiento de objetos para avatares, logos, imágenes de eventos y exports")
    System_Ext(meilisearch, "Meilisearch", "Motor de búsqueda full-text con tolerancia a errores tipográficos y respuesta <100ms")
    System_Ext(smtp, "Servidor SMTP", "Envío de emails transaccionales: bienvenida, reset de contraseña, invitaciones, confirmaciones")

    Rel(consumer, zeny, "Busca eventos, compra entradas, presenta QR dinámico", "HTTPS / GraphQL")
    Rel(manager, zeny, "Gestiona eventos, escanea entradas (online/offline)", "HTTPS / REST / WebSocket")
    Rel(admin, zeny, "Supervisa usuarios, empresas, auditoría", "HTTPS / GraphQL")

    Rel(zeny, stripe, "Crea PaymentIntents, recibe webhooks", "HTTPS / REST")
    Rel(zeny, twilio, "Envía SMS OTP y notificaciones", "HTTPS / REST")
    Rel(zeny, s3, "Almacena y recupera archivos", "HTTPS / S3 API")
    Rel(zeny, meilisearch, "Indexa y busca eventos", "HTTP / REST")
    Rel(zeny, smtp, "Envía emails transaccionales", "SMTP / TLS")
```

**Actores del sistema:**

- **Consumidor:** Usuario final que interactúa con la plataforma a través de la aplicación móvil o web para descubrir eventos, comprar entradas y presentarlas en el punto de acceso mediante códigos QR dinámicos que cambian cada 30 segundos.
- **Gestor / Escáner:** Empleado de la empresa organizadora que utiliza la aplicación móvil de gestión para administrar eventos y validar entradas en el punto de acceso. El escáner puede operar en modo offline con caché cifrada.
- **Administrador:** Operador de la plataforma ZENY que accede al backoffice para supervisar el estado global del sistema, gestionar usuarios y empresas, y consultar logs de auditoría.

**Sistemas externos:**

- **Stripe:** Procesador de pagos que gestiona el ciclo completo de transacciones mediante PaymentIntents con confirmación asíncrona vía webhooks.
- **Twilio:** Proveedor de SMS utilizado para envío de códigos OTP durante la verificación telefónica y notificaciones transaccionales.
- **Amazon S3:** Almacenamiento de objetos compatible con S3 para archivos estáticos (avatares, logos, imágenes de eventos) con generación de variantes de imagen.
- **Meilisearch:** Motor de búsqueda full-text que indexa eventos con tolerancia a errores tipográficos, filtrado por facetas y respuesta inferior a 100ms.
- **Servidor SMTP:** Servicio de envío de emails transaccionales (Mailhog en desarrollo, proveedor SMTP configurable en producción).

### 5.2 Diagrama de Contenedores (C4 Level 2)

El diagrama de contenedores descompone el sistema ZENY en sus unidades desplegables: aplicaciones, servicios de datos y procesos de background. Cada contenedor representa un proceso o grupo de procesos que se ejecuta de forma independiente.

```mermaid
C4Container
    title Sistema ZENY — Diagrama de Contenedores (C4 Level 2)

    Person(consumer, "Consumidor", "")
    Person(manager, "Gestor / Escáner", "")
    Person(admin, "Administrador", "")

    System_Boundary(zeny, "ZENY Platform") {
        Container(api, "API", "Elixir / Phoenix", "Backend principal: GraphQL (Absinthe) para clientes + REST para escáner y webhooks de pago. Incluye Oban para procesamiento en background.")
        Container(web, "Unified Web App", "Next.js / TypeScript", "Sitio público (SEO, búsqueda de eventos), dashboard de gestión y namespace /backoffice para operadores (SUPERADMIN, SUPPORT)")
        Container(mobile_user, "Mobile User", "Expo / React Native", "App móvil del consumidor: descubrimiento de eventos, compra de entradas, presentación de QR TOTP")
        Container(mobile_manager, "Mobile Manager", "Expo / React Native", "App móvil del gestor: administración de eventos + escáner con modo offline y caché cifrada")

        ContainerDb(postgres, "PostgreSQL", "PostgreSQL 16", "Base de datos principal: usuarios, empresas, eventos, tickets, audit logs. ACID, JSONB, GIN indexes.")
        ContainerDb(redis, "Redis", "Redis 7", "Caché de consultas, sesiones, rate limiting, locks distribuidos, coordinación de colas Oban")
        ContainerDb(meili, "Meilisearch", "Meilisearch", "Índice de búsqueda full-text de eventos con tolerancia a typos y filtrado por facetas")
        ContainerDb(s3store, "S3 Storage", "S3-compatible", "Almacenamiento de archivos: avatares, logos, imágenes de eventos, exports de datos")
    }

    System_Ext(stripe, "Stripe", "Pagos")
    System_Ext(twilio, "Twilio", "SMS")
    System_Ext(smtp, "SMTP", "Email")

    Rel(consumer, web, "Navega eventos, compra entradas", "HTTPS")
    Rel(consumer, mobile_user, "Busca eventos, compra, presenta QR", "")
    Rel(manager, mobile_manager, "Gestiona eventos, escanea entradas", "")
    Rel(admin, web, "Supervisa plataforma en /backoffice", "HTTPS")

    Rel(web, api, "Queries y mutations", "GraphQL / HTTPS")
    Rel(mobile_user, api, "Queries y mutations", "GraphQL / HTTPS")
    Rel(mobile_manager, api, "GraphQL + REST scanner + WebSocket", "HTTPS / WSS")

    Rel(api, postgres, "Lee y escribe datos", "Ecto / TCP 5432")
    Rel(api, redis, "Caché, sesiones, rate limits", "Redix / TCP 6379")
    Rel(api, meili, "Indexa y busca eventos", "HTTP / TCP 7700")
    Rel(api, s3store, "Almacena archivos", "ExAws / HTTPS")

    Rel(api, stripe, "PaymentIntents, webhooks", "HTTPS")
    Rel(api, twilio, "SMS OTP", "HTTPS")
    Rel(api, smtp, "Emails transaccionales", "SMTP / TLS")
```

**Descripción de contenedores:**

| Contenedor | Tecnología | Responsabilidad |
|---|---|---|
| **API** | Elixir/Phoenix | Backend centralizado que expone GraphQL (Absinthe) para todos los clientes y endpoints REST dedicados para el escáner y webhooks de pago. Incluye Oban como sistema de procesamiento de jobs en background (emails, SMS, procesamiento de imágenes, sincronización de búsqueda). |
| **Web App** | Next.js 14+ | Aplicación web pública con SSR para SEO (listado de eventos, páginas de detalle) y dashboard autenticado para organizadores (gestión de eventos, venues, equipo). |
| **Backoffice** | Next.js 14+ | Panel de administración separado, accesible solo para roles SUPERADMIN y SUPPORT. Gestión de usuarios, empresas, logs de auditoría y salud del sistema. |
| **Mobile User** | Expo/React Native | Aplicación móvil del consumidor: descubrimiento de eventos, compra de entradas con Stripe, presentación de tickets con QR TOTP dinámico. |
| **Mobile Manager** | Expo/React Native | Aplicación móvil del gestor: administración de eventos y escáner de entradas con modo offline (caché AES-256-GCM), sincronización diferida y recepción de revocaciones en tiempo real vía Phoenix Channels. |
| **PostgreSQL** | PostgreSQL 16 | Base de datos relacional principal. Almacena todos los datos transaccionales con garantías ACID. Utiliza JSONB para datos flexibles (preferencias de notificación) y GIN indexes para búsqueda por tags. |
| **Redis** | Redis 7 | Almacén en memoria para caché de consultas frecuentes, gestión de sesiones, rate limiting por IP/usuario, locks distribuidos y coordinación de colas de Oban. Latencia sub-milisegundo. |
| **Meilisearch** | Meilisearch | Motor de búsqueda full-text dedicado a eventos. Indexación automática vía Oban workers, tolerancia a errores tipográficos, filtrado por facetas (fecha, ubicación, categoría), respuesta <100ms. |
| **S3 Storage** | S3-compatible | Almacenamiento de objetos para archivos estáticos. Soporta generación de variantes de imagen (thumbnail, small, medium) con stripping de metadatos EXIF por seguridad. |

### 5.3 Diagrama de Componentes (C4 Level 3) — API

El diagrama de componentes descompone el contenedor API en sus módulos internos, mostrando la organización lógica del backend y las dependencias entre componentes. Este nivel de detalle es específico del contenedor más complejo del sistema.

```mermaid
C4Component
    title API (Elixir/Phoenix) — Diagrama de Componentes (C4 Level 3)

    Container_Boundary(api, "API Container") {
        Component(router, "Router", "Phoenix Router", "Enruta peticiones HTTP a los pipelines GraphQL y REST según path y método")
        Component(graphql, "GraphQL Engine", "Absinthe", "Schema, resolvers, types, mutations. Pipeline con middleware de auth, rate limiting y complejidad")
        Component(rest_scanner, "REST Scanner", "Phoenix Controllers", "Endpoints dedicados para activación, verificación y sincronización del escáner")
        Component(auth_middleware, "Auth Middleware", "Guardian + RBAC", "Verificación JWT RS256, inyección de current_user, enforcement de roles por empresa")

        Component(ctx_accounts, "Accounts Context", "Ecto Context", "Registro, perfiles, preferencias, eliminación de cuenta, export de datos")
        Component(ctx_companies, "Companies Context", "Ecto Context", "CRUD de empresas, invitaciones de managers, gestión de roles por empresa")
        Component(ctx_events, "Events Context", "Ecto Context", "CRUD de eventos, visibilidad, publicación, archivado, indexación en búsqueda")
        Component(ctx_tickets, "Tickets Context", "Ecto Context", "Tipos de ticket, órdenes de compra, generación de tickets TOTP, validación, revocación")
        Component(ctx_search, "Search Context", "Meilisearch Client", "Indexación y búsqueda full-text de eventos con fallback a base de datos")

        Component(oban_workers, "Background Workers", "Oban", "Workers para email, SMS, procesamiento de imágenes, sync de búsqueda, limpieza de sesiones, webhooks")
        Component(channels, "Phoenix Channels", "WebSocket", "Canal scanner:EVENT_ID para propagación de revocaciones en tiempo real (<1s)")

        Component(adapter_stripe, "Stripe Adapter", "Stripe SDK", "Creación de PaymentIntents, verificación de webhooks con firma HMAC")
        Component(adapter_twilio, "Twilio Adapter", "HTTP Client", "Envío de SMS OTP y notificaciones transaccionales")
        Component(adapter_s3, "S3 Adapter", "ExAws", "Upload/download de archivos, generación de variantes de imagen, signed URLs")
        Component(adapter_meili, "Meilisearch Adapter", "HTTP Client", "Indexación, eliminación y búsqueda de documentos en Meilisearch")
    }

    ContainerDb(postgres, "PostgreSQL", "")
    ContainerDb(redis, "Redis", "")
    System_Ext(stripe_ext, "Stripe", "")
    System_Ext(twilio_ext, "Twilio", "")
    System_Ext(s3_ext, "S3", "")
    System_Ext(meili_ext, "Meilisearch", "")

    Rel(router, graphql, "Peticiones /graphql")
    Rel(router, rest_scanner, "Peticiones /api/scanner/*")
    Rel(graphql, auth_middleware, "Pipeline de autenticación")
    Rel(rest_scanner, auth_middleware, "Verificación de scanner token")

    Rel(graphql, ctx_accounts, "Resolvers de usuario")
    Rel(graphql, ctx_companies, "Resolvers de empresa")
    Rel(graphql, ctx_events, "Resolvers de evento")
    Rel(graphql, ctx_tickets, "Resolvers de ticket")
    Rel(graphql, ctx_search, "Resolver de búsqueda")
    Rel(rest_scanner, ctx_tickets, "Verificación y sync")

    Rel(ctx_tickets, channels, "Broadcast de revocación")
    Rel(ctx_events, oban_workers, "Encola indexación")
    Rel(ctx_accounts, oban_workers, "Encola emails, exports")

    Rel(oban_workers, adapter_stripe, "Procesa webhooks de pago")
    Rel(oban_workers, adapter_twilio, "Envía SMS")
    Rel(oban_workers, adapter_s3, "Procesa imágenes")
    Rel(oban_workers, adapter_meili, "Sincroniza índice")

    Rel(adapter_stripe, stripe_ext, "HTTPS")
    Rel(adapter_twilio, twilio_ext, "HTTPS")
    Rel(adapter_s3, s3_ext, "HTTPS")
    Rel(adapter_meili, meili_ext, "HTTP")

    Rel(ctx_accounts, postgres, "Ecto queries")
    Rel(ctx_companies, postgres, "Ecto queries")
    Rel(ctx_events, postgres, "Ecto queries")
    Rel(ctx_tickets, postgres, "Ecto queries")
    Rel(auth_middleware, redis, "Sesiones, rate limits")
```

**Componentes principales:**

| Componente | Módulo(s) | Responsabilidad |
|---|---|---|
| **Router** | `ZenyWeb.Router` | Punto de entrada HTTP. Define pipelines `:api` (GraphQL) y `:scanner` (REST). Aplica plugs de seguridad (CORS, CSRF, ForceSSL, RequestId). |
| **GraphQL Engine** | `ZenyWeb.Schema`, `ZenyWeb.Resolvers.*` | Schema Absinthe con types, queries, mutations y middleware. Pipeline incluye verificación de profundidad (max 10), complejidad (max 200) y rate limiting. |
| **REST Scanner** | `ZenyWeb.ScannerController` | Endpoints REST dedicados: `POST /activate`, `POST /verify`, `POST /sync`, `GET /cache/refresh`. Autenticación por scanner token (separada de JWT de usuario). |
| **Auth Middleware** | `Guardian`, `ZenyWeb.Plugs.GraphQLContext`, `Authorize` | Verificación de JWT RS256, extracción de claims, inyección de `current_user` en contexto Absinthe, enforcement de roles RBAC por empresa. |
| **Contexts** | `Zeny.Accounts`, `Zeny.Companies`, `Zeny.Events`, `Zeny.Tickets`, `Zeny.Search` | Capa de lógica de negocio organizada por dominio. Cada contexto encapsula sus schemas Ecto, changesets, queries y reglas de negocio. |
| **Background Workers** | `Zeny.Workers.*` | Workers Oban para procesamiento asíncrono: `EmailWorker`, `SmsWorker`, `ImageProcessingWorker`, `SearchIndexWorker`, `SearchSyncWorker`, `SessionCleanupWorker`, `WebhookWorker`. |
| **Phoenix Channels** | `ZenyWeb.ScannerChannel` | Canal WebSocket `scanner:EVENT_ID` que propaga revocaciones de tickets a todos los escáneres conectados en menos de 1 segundo. |
| **Adaptadores externos** | `Zeny.Payments.Stripe`, `Zeny.Notifications.Sms`, `ExAws.S3`, `Zeny.Search` | Interfaces con servicios externos. Cada adaptador encapsula la comunicación HTTP y el manejo de errores específico del proveedor. |

### 5.4 Diagrama de Despliegue

El sistema ZENY soporta tres topologías de despliegue que cubren desde el desarrollo local hasta la producción en cloud, pasando por un despliegue intermedio en hardware doméstico (NAS). Esta flexibilidad permite a los organizadores elegir el nivel de infraestructura adecuado a sus necesidades y presupuesto.

```mermaid
graph TB
    subgraph LOCAL["Entorno Local (Desarrollo)"]
        direction TB
        DC[Docker Compose]
        DC --> PG_L["PostgreSQL 16<br/>localhost:5432"]
        DC --> RD_L["Redis 7<br/>localhost:6379"]
        DC --> MS_L["Meilisearch<br/>localhost:7700"]
        DC --> MH_L["Mailhog<br/>localhost:8025"]
        DC --> PROM_L["Prometheus<br/>localhost:9090"]
        DC --> GRAF_L["Grafana<br/>localhost:3002"]
        DC --> JAEG_L["Jaeger<br/>localhost:16686"]

        API_L["Phoenix API<br/>localhost:4000<br/>(host, no container)"]
        WEB_L["Next.js Web unificado<br/>localhost:3000<br/>/backoffice incluido"]

        API_L --> PG_L
        API_L --> RD_L
        API_L --> MS_L
    end

    subgraph NAS["Entorno NAS (Self-hosted)"]
        direction TB
        CADDY["Caddy<br/>Reverse Proxy<br/>Auto-SSL (Let's Encrypt)"]
        DC_NAS[Docker Compose]

        CADDY --> API_N["Phoenix API<br/>Container"]
        CADDY --> WEB_N["Next.js Web<br/>Container"]
        CADDY --> BO_N["Next.js Backoffice<br/>Container"]

        DC_NAS --> PG_N["PostgreSQL 16<br/>Persistent Volume"]
        DC_NAS --> RD_N["Redis 7<br/>Memory-limited"]
        DC_NAS --> MS_N["Meilisearch<br/>Persistent Volume"]

        API_N --> PG_N
        API_N --> RD_N
        API_N --> MS_N
    end

    subgraph AWS["Entorno AWS (Producción)"]
        direction TB
        CF["CloudFront CDN"]
        ALB["Application Load Balancer"]

        CF --> ALB
        ALB --> EKS["EKS Cluster"]

        subgraph EKS_PODS["Kubernetes Pods"]
            API_A["API Pods (3-20)<br/>HPA auto-scaling"]
            OBAN_A["Oban Worker Pods<br/>Background processing"]
            WEB_A["Web Pods<br/>Next.js standalone"]
            BO_A["Backoffice Pods<br/>Next.js standalone"]
        end

        EKS --> EKS_PODS

        RDS["RDS PostgreSQL 16<br/>Multi-AZ + 2 Read Replicas"]
        EC["ElastiCache Redis 7<br/>3 nodes, auto-failover"]
        S3_A["S3 Bucket<br/>Archivos estáticos"]
        MS_A["Meilisearch<br/>StatefulSet + PVC"]

        API_A --> RDS
        API_A --> EC
        API_A --> S3_A
        API_A --> MS_A
        OBAN_A --> RDS
        OBAN_A --> EC
    end
```

**Comparativa de entornos:**

| Aspecto | Local | NAS | AWS |
|---|---|---|---|
| **Propósito** | Desarrollo y testing | Self-hosted para organizadores pequeños | Producción con alta disponibilidad |
| **Orquestación** | Docker Compose | Docker Compose + Caddy | EKS (Kubernetes) |
| **SSL/TLS** | No (HTTP) | Automático (Let's Encrypt via Caddy) | ACM + CloudFront |
| **Base de datos** | PostgreSQL container | PostgreSQL con volumen persistente | RDS Multi-AZ + read replicas |
| **Caché** | Redis container | Redis con límite de memoria (512MB) | ElastiCache cluster (3 nodos) |
| **Escalabilidad** | Single instance | Single instance (4-8 GB RAM) | HPA 3-20 pods, auto-scaling |
| **Coste mensual** | $0 | ~$0 (hardware propio) | ~$2.152 (producción) / ~$313 (staging) |
| **Backup** | Manual | Script `backup-nas.sh` (cron) | AWS Backup + S3 cross-region |
| **Recuperación** | N/A | Script `restore-nas.sh` | DR drill automatizado |

### 5.5 Justificación Tecnológica

Cada tecnología del stack de ZENY fue seleccionada tras evaluar alternativas y considerar los requisitos específicos del dominio de ticketing para eventos en vivo. A continuación se justifica cada decisión con los criterios técnicos que la fundamentan.

#### Elixir / Phoenix (Backend)

| Criterio | Justificación |
|---|---|
| **Concurrencia masiva** | La BEAM VM (máquina virtual de Erlang) ejecuta millones de procesos ligeros con scheduling preemptivo. Cada conexión WebSocket, cada petición HTTP y cada job de Oban se ejecuta en su propio proceso aislado, permitiendo soportar 50.000 usuarios concurrentes sin degradación. |
| **Tolerancia a fallos** | El modelo de supervisión OTP reinicia automáticamente procesos fallidos sin afectar al resto del sistema. Un error en el procesamiento de un webhook de Stripe no impacta a las peticiones GraphQL en curso. |
| **Tiempo real nativo** | Phoenix Channels proporciona WebSockets integrados en el framework, permitiendo la propagación de revocaciones de tickets a todos los escáneres conectados en menos de 1 segundo sin infraestructura adicional. |
| **Pattern matching** | El pattern matching de Elixir permite expresar lógica de negocio compleja (validación de estados de ticket, transiciones de visibilidad de eventos, reglas RBAC) de forma declarativa y verificable. |
| **Ecosistema maduro** | Absinthe (GraphQL), Guardian (JWT), Oban (background jobs), Ecto (ORM) son librerías estables y mantenidas que cubren todos los requisitos del backend sin dependencias externas frágiles. |

**Alternativas descartadas:** Node.js/Express (single-threaded, requiere clustering manual para concurrencia), Django/Python (GIL limita paralelismo real), Go (excelente rendimiento pero ecosistema web menos maduro para GraphQL y real-time).

#### Next.js (Aplicaciones Web)

| Criterio | Justificación |
|---|---|
| **SSR para SEO** | Las páginas públicas de eventos necesitan ser indexables por motores de búsqueda. Next.js renderiza HTML en el servidor, garantizando que Google indexe el catálogo de eventos sin depender de JavaScript del cliente. |
| **App Router** | El App Router de Next.js 14+ permite organizar rutas por grupos (`(auth)`, `(public)`, `(dashboard)`) con layouts anidados, simplificando la separación entre contenido público y áreas autenticadas. |
| **React Server Components** | Los RSC permiten ejecutar lógica de datos en el servidor sin enviar código al cliente, reduciendo el bundle size y mejorando el Time to Interactive en páginas de listado de eventos. |
| **Ecosistema React** | Compatibilidad directa con los paquetes compartidos del monorepo (`@zeny/ui`, `@zeny/types`, `@zeny/api-client`), Apollo Client para GraphQL, y TanStack Query para gestión de estado del servidor. |

**Alternativas descartadas:** Remix (menos maduro en el ecosistema empresarial), Nuxt/Vue (requeriría duplicar componentes UI entre web y mobile), Astro (orientado a contenido estático, no a aplicaciones interactivas).

#### Expo / React Native (Aplicaciones Móviles)

| Criterio | Justificación |
|---|---|
| **Codebase único multiplataforma** | Una única base de código TypeScript genera aplicaciones nativas para iOS y Android, reduciendo el esfuerzo de desarrollo y mantenimiento a la mitad respecto a desarrollo nativo dual. |
| **Acceso a cámara nativa** | `react-native-vision-camera` proporciona acceso de bajo nivel a la cámara con procesamiento de frames en tiempo real, necesario para el escáner QR de alta velocidad en condiciones de baja luminosidad. |
| **Almacenamiento seguro** | Expo SecureStore abstrae Keychain (iOS) y Keystore (Android) para almacenar secretos TOTP y la caché cifrada AES-256-GCM sin exponer datos sensibles. |
| **EAS Build y OTA updates** | Expo Application Services permite compilar y distribuir las apps sin configurar Xcode/Android Studio localmente, y las actualizaciones OTA permiten corregir bugs sin pasar por la revisión de las stores. |
| **Paquetes compartidos** | Los paquetes del monorepo (`@zeny/types`, `@zeny/api-client`, `@zeny/totp`) se consumen directamente en las apps móviles, garantizando consistencia de tipos y contratos con el backend. |

**Alternativas descartadas:** Flutter/Dart (ecosistema separado, no comparte código con web React), Swift+Kotlin nativo (doble esfuerzo de desarrollo), Ionic/Capacitor (rendimiento inferior para el escáner de cámara).

#### PostgreSQL (Base de Datos Principal)

| Criterio | Justificación |
|---|---|
| **Transacciones ACID** | La compra de entradas requiere decrementar atómicamente la disponibilidad y crear el ticket en una única transacción. PostgreSQL garantiza que no se venden más entradas de las disponibles incluso bajo alta concurrencia. |
| **JSONB para datos flexibles** | Las preferencias de notificación del usuario (email/push/sms con tipos granulares) se almacenan como JSONB, evitando migraciones de schema para cada nueva preferencia mientras se mantiene la capacidad de consulta. |
| **GIN indexes** | Los índices GIN permiten búsquedas eficientes sobre arrays y JSONB (tags de eventos, categorías), complementando la búsqueda full-text de Meilisearch para filtrados estructurados. |
| **Escalabilidad vertical y horizontal** | Soporta read replicas para distribuir carga de lectura (listados de eventos) y particionamiento de tablas para datos históricos (audit logs, scan logs). |
| **Ecosistema Ecto** | Ecto proporciona un DSL de queries composable, migraciones versionadas, changesets para validación, y soporte nativo para tipos PostgreSQL (UUID, JSONB, arrays, timestamps con timezone). |

**Alternativas descartadas:** MySQL (soporte JSONB inferior, transacciones menos robustas bajo alta concurrencia), MongoDB (sin transacciones ACID multi-documento hasta v4, modelo eventual consistency inadecuado para ticketing), CockroachDB (overhead de consenso distribuido innecesario para el volumen actual).

#### Redis (Caché y Coordinación)

| Criterio | Justificación |
|---|---|
| **Latencia sub-milisegundo** | Las operaciones de caché, verificación de rate limits y consulta de sesiones se resuelven en menos de 1ms, cumpliendo el requisito de <300ms p99 para la API sin añadir latencia perceptible. |
| **Rate limiting atómico** | Los comandos `INCR` + `EXPIRE` atómicos permiten implementar rate limiting por IP y por usuario sin condiciones de carrera, protegiendo endpoints sensibles (login, compra) contra ataques de fuerza bruta. |
| **Gestión de sesiones** | Las sesiones activas se almacenan en Redis con TTL automático, permitiendo revocación instantánea (logout, cambio de contraseña) sin consultar la base de datos principal. |
| **Locks distribuidos** | Los locks con `SET NX EX` coordinan operaciones que requieren exclusión mutua (procesamiento de webhooks idempotentes, reserva temporal de tickets durante el checkout). |

**Alternativas descartadas:** Memcached (sin persistencia, sin estructuras de datos avanzadas), Valkey (fork reciente sin ecosistema consolidado), DragonflyDB (compatible pero menos probado en producción).

#### Meilisearch (Búsqueda Full-Text)

| Criterio | Justificación |
|---|---|
| **Tolerancia a errores tipográficos** | Los usuarios buscan eventos por nombre de artista o venue con frecuentes errores de escritura. Meilisearch corrige automáticamente typos (distancia de Levenshtein configurable) sin configuración adicional. |
| **Respuesta <100ms** | El motor está optimizado para búsquedas instantáneas con índices en memoria, cumpliendo el requisito de <100ms incluso con decenas de miles de eventos indexados. |
| **Filtrado por facetas** | Permite combinar búsqueda textual con filtros estructurados (fecha, ciudad, categoría, rango de precio) en una única query, simplificando la implementación del frontend. |
| **Simplicidad operativa** | A diferencia de Elasticsearch, Meilisearch es un binario único sin dependencia de JVM, con configuración mínima y consumo de recursos predecible (ideal para el despliegue en NAS). |

**Alternativas descartadas:** Elasticsearch (JVM pesada, configuración compleja, sobredimensionado para el volumen de datos), Algolia (SaaS con coste por búsqueda, vendor lock-in), PostgreSQL full-text search (rendimiento inferior para búsqueda fuzzy y typo-tolerant).

#### Nx Monorepo (Gestión del Workspace)

| Criterio | Justificación |
|---|---|
| **Código compartido** | Los paquetes `@zeny/types`, `@zeny/ui`, `@zeny/api-client`, `@zeny/config` y `@zeny/totp` se comparten entre el API, la web unificada y las dos aplicaciones móviles sin duplicación, garantizando consistencia de tipos y contratos. |
| **Orquestación de tareas** | Nx ejecuta lint, typecheck, test y build respetando el grafo de dependencias entre proyectos, paralelizando tareas independientes y serializando las dependientes. |
| **Caché de computación** | Los resultados de tareas se cachean localmente (y opcionalmente en remoto). Si los inputs no cambian, la tarea se resuelve instantáneamente desde caché, reduciendo tiempos de CI. |
| **Affected commands** | `nx affected --target=test` detecta qué proyectos se ven afectados por un cambio y ejecuta solo las verificaciones necesarias, evitando ejecutar la suite completa en cada commit. |

**Alternativas descartadas:** Turborepo (menos maduro para workspaces mixtos Elixir+TypeScript), Lerna (deprecated, sin caché de computación), Bazel (curva de aprendizaje excesiva para el tamaño del equipo).

---

## 6. Diseño de Base de Datos

El diseño de la base de datos de ZENY refleja los requisitos fundamentales del sistema: aislamiento multi-tenant, ciclo de vida completo de tickets con validación criptográfica, y trazabilidad de todas las operaciones sensibles. PostgreSQL fue seleccionado como motor principal por sus garantías ACID, soporte nativo de JSONB para datos semi-estructurados, y capacidad de indexación avanzada (GIN, parciales, compuestos).

La base de datos contiene 14 tablas principales organizadas en cuatro dominios funcionales:

1. **Identidad y acceso**: `users`, `refresh_tokens`, `sessions`, `audit_logs`
2. **Multi-tenancy y RBAC**: `companies`, `user_company_roles`, `invitations`
3. **Gestión de eventos**: `events`, `venues`
4. **Sistema de tickets**: `ticket_types`, `orders`, `tickets`, `scanner_tokens`, `scan_logs`

### 6.1 Diagrama Entidad-Relación

El siguiente diagrama muestra las tablas principales del sistema y sus relaciones. Las claves primarias son UUID v4 generadas por PostgreSQL (`gen_random_uuid()`), lo que permite generación distribuida sin coordinación central.

```mermaid
erDiagram
    users {
        uuid id PK
        varchar email UK
        varchar username UK
        varchar password_hash
        varchar phone
        boolean phone_verified
        text avatar_url
        varchar language
        varchar theme
        jsonb notification_preferences
        varchar global_role
        timestamptz verified_at
        timestamptz locked_until
        integer failed_login_attempts
        timestamptz inserted_at
        timestamptz updated_at
    }

    companies {
        uuid id PK
        varchar name
        text description
        text logo_url
        varchar contact_email
        text website
        jsonb settings
        timestamptz inserted_at
        timestamptz updated_at
    }

    user_company_roles {
        uuid id PK
        uuid user_id FK
        uuid company_id FK
        varchar role
        timestamptz created_at
    }

    events {
        uuid id PK
        uuid company_id FK
        uuid venue_id FK
        varchar title
        text description
        varchar category
        text_array tags
        timestamptz start_date
        timestamptz end_date
        varchar visibility
        varchar timezone
        jsonb metadata
        timestamptz inserted_at
        timestamptz updated_at
    }

    venues {
        uuid id PK
        uuid company_id FK
        varchar name
        text address
        integer capacity
        varchar layout_type
        decimal latitude
        decimal longitude
        jsonb metadata
        timestamptz inserted_at
        timestamptz updated_at
    }

    ticket_types {
        uuid id PK
        uuid event_id FK
        varchar name
        text description
        integer price
        varchar currency
        integer quantity
        integer sold_count
        timestamptz sale_start
        timestamptz sale_end
        jsonb metadata
        timestamptz inserted_at
        timestamptz updated_at
    }

    orders {
        uuid id PK
        uuid user_id FK
        uuid event_id FK
        integer total_amount
        varchar currency
        varchar status
        varchar payment_provider
        varchar payment_id
        jsonb metadata
        timestamptz expires_at
        timestamptz inserted_at
        timestamptz updated_at
    }

    tickets {
        uuid id PK
        uuid ticket_type_id FK
        uuid user_id FK
        uuid order_id FK
        varchar status
        varchar qr_code_hash
        text totp_secret_encrypted
        timestamptz validated_at
        varchar validated_by
        jsonb metadata
        timestamptz inserted_at
        timestamptz updated_at
    }

    scanner_tokens {
        uuid id PK
        uuid event_id FK
        varchar label
        varchar token_hash UK
        varchar entrance_zone
        timestamptz valid_from
        timestamptz valid_until
        timestamptz revoked_at
        integer scan_count
        timestamptz last_used_at
        uuid created_by_id FK
        timestamptz inserted_at
        timestamptz updated_at
    }

    scan_logs {
        uuid id PK
        uuid ticket_id FK
        uuid event_id FK
        uuid scanner_token_id FK
        varchar device_id
        varchar result
        varchar method
        timestamptz scanned_at
        timestamptz synced_at
        jsonb metadata
        timestamptz inserted_at
        timestamptz updated_at
    }

    refresh_tokens {
        uuid id PK
        uuid user_id FK
        varchar token_hash UK
        jsonb device_info
        timestamptz expires_at
        timestamptz created_at
    }

    sessions {
        uuid id PK
        uuid user_id FK
        varchar device_type
        varchar device_name
        varchar ip_address
        text user_agent
        timestamptz last_active_at
        timestamptz created_at
    }

    audit_logs {
        uuid id PK
        uuid user_id FK
        varchar action
        varchar resource_type
        uuid resource_id
        jsonb metadata
        timestamptz created_at
    }

    invitations {
        uuid id PK
        uuid company_id FK
        varchar email
        varchar role
        varchar token_hash UK
        uuid invited_by_id FK
        timestamptz expires_at
        timestamptz accepted_at
        timestamptz created_at
    }

    %% Relaciones de identidad y acceso
    users ||--o{ refresh_tokens : "tiene"
    users ||--o{ sessions : "tiene"
    users ||--o{ audit_logs : "genera"

    %% Relaciones multi-tenant
    users ||--o{ user_company_roles : "pertenece a"
    companies ||--o{ user_company_roles : "tiene miembros"
    companies ||--o{ invitations : "envía"
    users ||--o{ invitations : "invita"

    %% Relaciones de eventos
    companies ||--o{ events : "organiza"
    companies ||--o{ venues : "posee"
    venues ||--o{ events : "alberga"

    %% Relaciones del sistema de tickets
    events ||--o{ ticket_types : "define"
    events ||--o{ orders : "recibe"
    events ||--o{ scanner_tokens : "autoriza"
    events ||--o{ scan_logs : "registra"
    ticket_types ||--o{ tickets : "genera"
    orders ||--o{ tickets : "contiene"
    users ||--o{ orders : "realiza"
    users ||--o{ tickets : "posee"
    users ||--o{ scanner_tokens : "crea"
    scanner_tokens ||--o{ scan_logs : "produce"
    tickets ||--o{ scan_logs : "es escaneado en"
```

### 6.2 Descripción de Tablas y Relaciones

#### 6.2.1 Dominio de Identidad y Acceso

**`users`** — Tabla central del sistema. Almacena la identidad de todos los usuarios independientemente de su rol. Los campos `global_role` (USER, SUPPORT, SUPERADMIN) determinan permisos a nivel de plataforma. El campo `password_hash` es nullable para soportar usuarios que se registran exclusivamente vía OAuth. Las preferencias de notificación se almacenan como JSONB para permitir extensibilidad sin migraciones.

| Columna | Propósito |
|---------|-----------|
| `email`, `username` | Identificadores únicos con constraints CHECK para formato |
| `password_hash` | bcrypt con coste ≥12, nullable para OAuth-only users |
| `global_role` | Enum: USER, SUPPORT, SUPERADMIN |
| `failed_login_attempts`, `locked_until` | Protección contra fuerza bruta (lockout tras 5 intentos) |
| `notification_preferences` | JSONB con claves `email`, `push`, `sms`, `types` |

**`refresh_tokens`** — Tokens de refresco almacenados como hash SHA-256 (nunca en texto plano). Cada token tiene un TTL de 7 días y se asocia a información del dispositivo para permitir revocación selectiva. Un job de Oban limpia tokens expirados periódicamente.

**`sessions`** — Registro de sesiones activas por dispositivo. Permite al usuario ver y revocar sesiones desde su perfil. El campo `last_active_at` se actualiza en cada petición autenticada para detectar sesiones inactivas.

**`audit_logs`** — Tabla inmutable (append-only) que registra todas las operaciones sensibles del sistema. No tiene `updated_at` porque los registros nunca se modifican. Los campos `resource_type` y `resource_id` permiten consultar el historial de cualquier entidad. El campo `metadata` (JSONB) almacena contexto adicional como IP, user-agent, y valores anteriores/posteriores al cambio.

#### 6.2.2 Dominio Multi-Tenant y RBAC

**Patrón de aislamiento multi-tenant:** ZENY implementa aislamiento a nivel de aplicación mediante la clave foránea `company_id` presente en todas las tablas de dominio (`events`, `venues`, `ticket_types` indirectamente vía `events`). Cada consulta a la base de datos incluye un filtro por `company_id` en el contexto Ecto, garantizando que ninguna empresa pueda acceder a datos de otra. Este patrón se aplica en la capa de negocio (contextos Ecto), no solo en la interfaz.

```
┌─────────────────────────────────────────────────────┐
│                    users                             │
│  (identidad global, independiente de empresa)       │
└──────────────────────┬──────────────────────────────┘
                       │
              user_company_roles
              (tabla de unión N:M)
                       │
┌──────────────────────┴──────────────────────────────┐
│                  companies                           │
│  (tenant aislado con sus propios datos)             │
├─────────────────────────────────────────────────────┤
│  → events (company_id FK)                           │
│  → venues (company_id FK)                           │
│  → invitations (company_id FK)                      │
│  → ticket_types (vía events.company_id)             │
│  → orders (vía events.company_id)                   │
└─────────────────────────────────────────────────────┘
```

**`companies`** — Representa un tenant (empresa organizadora). El campo `settings` (JSONB) almacena configuración específica del tenant (moneda preferida, zona horaria por defecto, branding). La tabla no contiene datos de otros tenants; el aislamiento se garantiza por las foreign keys descendentes.

**`user_company_roles`** — Tabla de unión que implementa el modelo RBAC con alcance por empresa. Un usuario puede tener diferentes roles en diferentes empresas. El constraint UNIQUE sobre `(user_id, company_id)` garantiza un único rol por usuario por empresa.

| Rol | Permisos |
|-----|----------|
| `COMPANY_ADMIN` | Gestión completa: eventos, venues, equipo, configuración |
| `MANAGER` | Gestión operativa: eventos, escáner, sin acceso a configuración |

**`invitations`** — Sistema de invitación basado en tokens con expiración de 7 días. El `token_hash` se almacena como hash (nunca el token original). El campo `accepted_at` marca la invitación como consumida. El constraint CHECK valida que el rol asignado sea válido.

#### 6.2.3 Dominio de Gestión de Eventos

**`venues`** — Recintos asociados a una empresa. Las coordenadas geográficas (`latitude`, `longitude`) permiten búsqueda por proximidad. El campo `layout_type` (general_admission, seated, mixed) determina la lógica de asignación de asientos. Un índice parcial sobre coordenadas optimiza consultas geoespaciales solo cuando los datos están presentes.

**`events`** — Entidad central del dominio de negocio. Cada evento pertenece a una empresa y opcionalmente a un venue. El ciclo de vida se gestiona mediante el campo `visibility`:

- `draft` → Evento en preparación, no visible públicamente
- `published` → Evento activo, visible y con venta de entradas habilitada
- `archived` → Evento finalizado, solo consulta histórica

El campo `tags` (array de strings) utiliza un índice GIN para búsquedas eficientes por etiquetas. El campo `timezone` (añadido en migración posterior) almacena la zona horaria IANA del evento para correcta visualización en clientes.

#### 6.2.4 Dominio del Sistema de Tickets

El sistema de tickets implementa un ciclo de vida completo desde la definición de tipos hasta el registro de escaneo:

```
ticket_types ──→ orders ──→ tickets ──→ scan_logs
  (definición)    (compra)   (entrada)   (validación)
```

**`ticket_types`** — Define las categorías de entrada disponibles para un evento (General, VIP, Early Bird). El campo `price` se almacena en céntimos (integer) para evitar errores de punto flotante. El campo `sold_count` se incrementa atómicamente durante la compra mediante `UPDATE ... SET sold_count = sold_count + 1 WHERE sold_count < quantity` para prevenir sobreventa bajo concurrencia.

**`orders`** — Representa una transacción de compra. El ciclo de vida del pedido:

- `pending` → Creado, esperando pago (reserva de 15 minutos)
- `paid` → Pago confirmado vía webhook de Stripe
- `failed` → Pago rechazado
- `refunded` → Reembolso procesado
- `expired` → Tiempo de reserva agotado (liberación automática de cantidad)

El campo `payment_id` almacena el identificador del PaymentIntent de Stripe para reconciliación. El campo `expires_at` permite a un job de Oban liberar reservas expiradas.

**`tickets`** — La entrada individual del asistente. Cada ticket contiene:

- `qr_code_hash`: Hash del contenido del QR para búsqueda rápida durante el escaneo online.
- `totp_secret_encrypted`: Secreto TOTP cifrado con AES-256-GCM. Este secreto genera los códigos dinámicos que cambian cada 30 segundos, haciendo imposible la duplicación de entradas.
- `status`: Ciclo de vida del ticket (pending → active → used/cancelled/refunded).
- `validated_at`, `validated_by`: Registro del momento y dispositivo de validación.

**`scanner_tokens`** — Tokens de autorización para dispositivos de escaneo. Separados de los JWT de usuario por seguridad: un escáner comprometido no expone credenciales de usuario. Cada token está vinculado a un evento específico y tiene ventana de validez temporal. El campo `revoked_at` permite revocación instantánea propagada vía Phoenix Channels.

**`scan_logs`** — Registro inmutable de cada intento de escaneo (exitoso o fallido). Campos clave:

| Campo | Propósito |
|-------|-----------|
| `result` | Enum: valid, already_used, invalid, not_in_cache, conflict |
| `method` | Enum: qr, manual, nfc |
| `scanned_at` | Timestamp del escaneo (puede ser offline) |
| `synced_at` | Timestamp de sincronización con el servidor (null si pendiente) |

La separación entre `scanned_at` y `synced_at` es fundamental para el modo offline: el escáner registra el momento real del escaneo localmente y sincroniza cuando recupera conectividad. La resolución de conflictos usa `scanned_at` como criterio (first-scan-wins).

#### 6.2.5 Ciclo de Vida Completo del Ticket

El siguiente diagrama ilustra el flujo de datos desde la creación de un tipo de ticket hasta su validación en el punto de acceso:

```
1. DEFINICIÓN
   Organizador crea ticket_type para un evento
   → ticket_types.quantity define el aforo máximo

2. COMPRA
   Usuario inicia compra → se crea order (status: pending, expires_at: +15min)
   → Stripe PaymentIntent se crea
   → sold_count se incrementa atómicamente
   → Si pago falla o expira: sold_count se decrementa, order → failed/expired

3. EMISIÓN
   Webhook de Stripe confirma pago → order → paid
   → Se genera ticket con secreto TOTP único (AES-256-GCM encrypted)
   → ticket.status → active
   → QR dinámico disponible en app del usuario

4. VALIDACIÓN
   Escáner presenta QR → genera TOTP esperado desde secreto en caché
   → Compara con código presentado (ventana ±1 período = 90s tolerancia)
   → Si válido: ticket.status → used, scan_log con result: valid
   → Si ya usado: scan_log con result: already_used (rechazo)
   → Si inválido: scan_log con result: invalid

5. SINCRONIZACIÓN (modo offline)
   Escáner almacena scan_logs localmente con scanned_at
   → Al recuperar conexión: POST /api/scanner/sync
   → Servidor aplica first-scan-wins por ticket_id
   → scan_logs.synced_at se actualiza
```

### 6.3 Estrategia de Migraciones

#### 6.3.1 Convenciones de Ecto Migrations

ZENY utiliza el sistema de migraciones de Ecto con las siguientes convenciones:

**Versionado por timestamp:** Cada migración se nombra con un timestamp de 14 dígitos (`YYYYMMDDHHMMSS`) seguido de un nombre descriptivo. Esto garantiza orden de ejecución determinista y evita conflictos en desarrollo paralelo.

```
priv/repo/migrations/
├── 20260313023345_create_users.exs
├── 20260313023346_create_companies.exs
├── 20260313023347_create_venues.exs
├── 20260313023823_create_user_company_roles.exs
├── 20260313023824_create_events.exs
├── 20260313023825_create_refresh_tokens.exs
├── 20260313023826_create_sessions.exs
├── 20260313023827_create_two_factor_auth.exs
├── 20260313023828_create_password_reset_tokens.exs
├── 20260313023829_create_phone_verification_codes.exs
├── 20260313023830_create_audit_logs.exs
├── 20260313023831_create_invitations.exs
├── 20260315000000_add_oban_jobs_tables.exs
├── 20260315000001_create_oauth_identities.exs
├── 20260315000002_add_pending_email_to_users.exs
├── 20260316000001_add_unsubscribe_token_to_users.exs
├── 20260317000001_add_notification_types_to_preferences.exs
├── 20260318000001_add_timezone_to_events.exs
├── 20260510224414_update_oban_to_v14.exs
├── 20260601000001_create_ticket_types.exs
├── 20260601000002_create_orders.exs
├── 20260601000003_create_tickets.exs
├── 20260601000004_create_scanner_tokens.exs
└── 20260601000005_create_scan_logs.exs
```

**Una tabla por migración:** Cada migración crea o modifica una única tabla, facilitando la revisión en pull requests y el diagnóstico de problemas. Las migraciones de alteración (añadir columnas, índices) se separan de las de creación.

**Forward-only en producción:** Las migraciones definen `up/0` y `down/0` para desarrollo local, pero en producción se ejecutan exclusivamente hacia adelante. Los rollbacks en producción se gestionan mediante migraciones correctivas (nueva migración que revierte el cambio), nunca ejecutando `mix ecto.rollback`. Esto evita pérdida de datos y garantiza que el historial de migraciones sea un registro inmutable del esquema.

#### 6.3.2 Estrategia de Índices

La estrategia de indexación sigue el principio de optimizar las consultas más frecuentes sin penalizar excesivamente las escrituras:

**Índices únicos (constraints de integridad):**

| Tabla | Columna(s) | Propósito |
|-------|-----------|-----------|
| `users` | `email` | Unicidad de email |
| `users` | `username` | Unicidad de username |
| `user_company_roles` | `(user_id, company_id)` | Un rol por usuario por empresa |
| `refresh_tokens` | `token_hash` | Búsqueda O(1) por token |
| `scanner_tokens` | `token_hash` | Búsqueda O(1) por token de escáner |
| `invitations` | `token_hash` | Búsqueda O(1) por token de invitación |

**Índices compuestos (consultas frecuentes):**

| Tabla | Columna(s) | Consulta optimizada |
|-------|-----------|---------------------|
| `refresh_tokens` | `(user_id, expires_at)` | Listar tokens activos de un usuario |
| `audit_logs` | `(user_id, created_at)` | Historial de auditoría por usuario |
| `audit_logs` | `(resource_type, resource_id)` | Historial de una entidad específica |
| `scanner_tokens` | `(valid_from, valid_until)` | Tokens activos en ventana temporal |

**Índices GIN (datos semi-estructurados):**

| Tabla | Columna | Tipo | Propósito |
|-------|---------|------|-----------|
| `events` | `tags` | GIN sobre array | Búsqueda por etiquetas: `WHERE 'rock' = ANY(tags)` |

**Índices parciales (optimización de espacio):**

| Tabla | Columna(s) | Condición | Propósito |
|-------|-----------|-----------|-----------|
| `users` | `phone` | `WHERE phone IS NOT NULL` | Solo indexa usuarios con teléfono |
| `users` | `global_role` | `WHERE global_role != 'USER'` | Solo indexa admins/support (minoría) |
| `venues` | `(latitude, longitude)` | `WHERE latitude IS NOT NULL AND longitude IS NOT NULL` | Solo venues con coordenadas |

**CHECK constraints (integridad de datos):**

Todas las tablas con campos enum utilizan CHECK constraints en lugar de tipos enum de PostgreSQL. Esto permite añadir nuevos valores sin migraciones de tipo ALTER TYPE (que requieren transacciones exclusivas en PostgreSQL). Los constraints verifican:

- Formatos de email (regex)
- Rangos válidos de roles y estados
- Coherencia temporal (start_date < end_date, sale_start < sale_end)
- Valores no negativos (price ≥ 0, quantity > 0, sold_count ≥ 0)

#### 6.3.3 Consideraciones de Rendimiento

**UUIDs como clave primaria:** Se utiliza `gen_random_uuid()` (UUID v4) generado por PostgreSQL. Aunque los UUIDs v4 tienen peor localidad de caché que los secuenciales, las ventajas superan el coste:

- Generación distribuida sin coordinación (importante para escalado horizontal)
- No exponen información sobre el orden de creación (seguridad)
- Compatibles con replicación y sharding futuro

**Timestamps con timezone:** Todas las columnas temporales usan `timestamptz` (UTC). La conversión a zona horaria local se realiza exclusivamente en el cliente, garantizando consistencia en consultas y ordenación.

**JSONB vs columnas dedicadas:** Se usa JSONB para datos que varían por instancia (`settings`, `metadata`, `notification_preferences`, `device_info`) y columnas dedicadas para datos que se consultan o filtran frecuentemente (`status`, `role`, `visibility`). Esta decisión equilibra flexibilidad con rendimiento de consulta.

---

## 7. Sistema de Tickets TOTP

El sistema de tickets de ZENY constituye la innovación técnica central de la plataforma. A diferencia de las soluciones convencionales basadas en códigos QR estáticos — trivialmente duplicables mediante una captura de pantalla —, ZENY genera códigos dinámicos que cambian cada 30 segundos utilizando el estándar TOTP (Time-based One-Time Password, RFC 6238). Este capítulo describe el algoritmo, el formato del payload, el flujo de validación offline, la sincronización con resolución de conflictos y las garantías de seguridad del sistema.

La especificación autoritativa del comportamiento del escáner se encuentra en `SCANNER_BEHAVIOUR.md` en la raíz del repositorio.

### 7.1 Algoritmo TOTP (RFC 6238)

#### Fundamento teórico

TOTP es una extensión del algoritmo HOTP (HMAC-based One-Time Password, RFC 4226) que sustituye el contador incremental por un contador basado en el tiempo. La fórmula fundamental es:

```
TOTP(secret, t) = Truncate(HMAC-SHA1(secret, floor(t / T)))
```

Donde:

| Parámetro | Valor en ZENY | Descripción |
|-----------|---------------|-------------|
| `secret` | 20 bytes (160 bits) | Secreto criptográfico único por ticket, generado con `crypto.strong_rand_bytes/1` |
| `t` | Unix timestamp actual | Tiempo en segundos desde epoch (1 enero 1970 00:00:00 UTC) |
| `T` | 30 segundos | Período de rotación del código |
| `floor(t / T)` | Contador temporal | Número de períodos de 30 segundos transcurridos desde epoch |

#### Proceso de generación

1. **Cálculo del contador temporal:** Se divide el timestamp Unix actual entre 30 y se trunca al entero inferior. Esto produce un valor que cambia exactamente cada 30 segundos de forma sincronizada globalmente.

2. **Cómputo HMAC-SHA1:** Se calcula `HMAC-SHA1(secret, counter)` donde `counter` es el valor de 8 bytes (big-endian) del paso anterior. El resultado es un hash de 20 bytes (160 bits).

3. **Truncamiento dinámico (Dynamic Truncation):** Se extrae un offset de los 4 bits menos significativos del último byte del hash. A partir de ese offset se toman 4 bytes consecutivos, se aplica una máscara AND con `0x7FFFFFFF` (para garantizar un entero positivo de 31 bits), y se calcula el módulo `10^6` para obtener un código de 6 dígitos.

4. **Resultado:** Un código numérico de 6 dígitos (con padding de ceros a la izquierda si es necesario) que es válido durante exactamente 30 segundos.

#### Ventana de tolerancia

Para compensar la desincronización de relojes entre el dispositivo del asistente y el escáner, ZENY acepta códigos del período actual y de los períodos adyacentes (±1 período). Esto proporciona una ventana de validez efectiva de 90 segundos:

```
Períodos aceptados = { floor(t/30) - 1, floor(t/30), floor(t/30) + 1 }
```

Esta tolerancia es el mismo enfoque utilizado por Google Authenticator y aplicaciones similares de autenticación de dos factores, pero aplicado aquí a la validación de entradas para eventos.

#### Relación con estándares existentes

| Estándar | Relación con ZENY |
|----------|-------------------|
| RFC 4226 (HOTP) | Base algorítmica: HMAC + truncamiento dinámico |
| RFC 6238 (TOTP) | Extensión temporal: contador = `floor(time/period)` |
| Google Authenticator | Mismo algoritmo (SHA-1, 6 dígitos, 30s), diferente aplicación |

La diferencia fundamental es el contexto de uso: mientras que en autenticación 2FA el usuario introduce manualmente el código, en ZENY el código se codifica dentro de un QR que la aplicación móvil regenera automáticamente cada 30 segundos, y el escáner lo valida sin intervención humana.

### 7.2 Formato del Payload QR

#### Estructura del código QR

El código QR presentado por el asistente en el punto de acceso contiene un payload JSON con tres campos:

```json
{
  "ticketId": "uuid-del-ticket",
  "eventId": "uuid-del-evento",
  "totp": "482917"
}
```

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `ticketId` | UUID v4 | Identificador único del ticket en la base de datos |
| `eventId` | UUID v4 | Identificador del evento al que pertenece el ticket |
| `totp` | String (6 dígitos) | Código TOTP generado en el momento de la presentación |

#### Generación del código en el cliente

El código TOTP se genera **exclusivamente en el dispositivo del comprador** (aplicación móvil `mobile-user`). El flujo es:

1. La aplicación recupera el secreto TOTP del almacenamiento seguro del dispositivo (iOS Keychain / Android Keystore).
2. Calcula `TOTP(secret, current_unix_time)` utilizando la librería `packages/totp`.
3. Construye el payload JSON con `ticketId`, `eventId` y el código TOTP resultante.
4. Codifica el payload como código QR y lo muestra en pantalla.
5. Cada 30 segundos, el código QR se regenera automáticamente con el nuevo TOTP.

#### Almacenamiento seguro del secreto

El secreto TOTP se almacena cifrado con AES-256-GCM en el almacenamiento seguro nativo del dispositivo:

| Plataforma | Mecanismo | Protección |
|------------|-----------|------------|
| iOS | Keychain Services | Hardware Secure Enclave, biometría opcional |
| Android | Android Keystore | TEE (Trusted Execution Environment), biometría opcional |

El secreto **nunca** se transmite en texto plano después de su generación inicial. Durante la compra del ticket, el servidor genera el secreto, lo envía una única vez al dispositivo a través de HTTPS (TLS 1.3), y el dispositivo lo almacena inmediatamente en el almacenamiento seguro. A partir de ese momento, el secreto solo existe en dos lugares: la base de datos del servidor (cifrado) y el almacenamiento seguro del dispositivo del comprador.

#### Renovación visual del QR

La aplicación móvil implementa un temporizador visual que muestra al usuario cuántos segundos restan antes de la siguiente rotación del código. Esto proporciona feedback visual de que el ticket está "vivo" y activo, a diferencia de un QR estático que podría ser una captura de pantalla.

### 7.3 Flujo de Validación Offline

El escáner de ZENY está diseñado para funcionar de forma completamente autónoma sin conectividad a internet. Este es un requisito operativo crítico, dado que los eventos en vivo se celebran frecuentemente en recintos con infraestructura de red insuficiente (festivales al aire libre, naves industriales, recintos históricos).

#### Pre-evento: Descarga de la caché cifrada

Antes del evento, cuando el operador activa el modo escáner introduciendo su token (por ejemplo, `DOOR1`), la aplicación descarga una caché cifrada que contiene los secretos TOTP de todos los tickets válidos para ese evento:

```
POST /api/scanner/activate
Body: { token: "DOOR1", deviceId: "device-uuid" }
Response: { encryptedCache: "...", channelToken: "...", eventMeta: {...} }
```

La caché se almacena localmente en una base de datos **expo-sqlite** cifrada con AES-256-GCM. La clave de cifrado se deriva del almacenamiento seguro del dispositivo (Keychain/Keystore), de modo que la caché es ilegible fuera de la aplicación y del dispositivo específico.

#### Estructura de la caché

Cada entrada en la caché contiene:

```typescript
interface TicketHashEntry {
  hash: string;          // SHA-256(ticket_id + event_id + pepper)
  tierName: string;      // "General" | "VIP" | "Early Bird"
  holderName: string;    // Truncado: "J. García"
  seat?: string;         // "Fila C - Asiento 14" (solo asientos asignados)
  isTransferred: boolean; // True si fue revendido en marketplace
}
```

El pepper del servidor está embebido dentro del blob cifrado de la caché — nunca se transmite directamente. Un dispositivo comprometido no puede extraer el pepper sin romper el cifrado AES-256-GCM.

#### Durante el evento: Validación local

Cuando el escáner lee un código QR, el flujo de validación offline es:

1. **Decodificación del QR:** Se extrae `ticketId`, `eventId` y `totp` del payload JSON.
2. **Cálculo del hash:** Se computa `SHA-256(ticketId + eventId + pepper)` usando el pepper almacenado en la caché cifrada.
3. **Búsqueda en caché:** Se busca el hash resultante en la base de datos local.
4. **Verificación de uso previo:** Se consulta el registro local de tickets usados (tabla `used_tickets` en expo-sqlite).
5. **Decisión:**
   - Hash encontrado + no usado → **VÁLIDO** (pantalla verde)
   - Hash encontrado + ya usado → **YA USADO** (pantalla naranja, muestra timestamp del primer escaneo)
   - Hash no encontrado → **NO EN CACHÉ** (pantalla ámbar, ofrece verificación manual)

#### Rendimiento

| Operación | Tiempo objetivo | Mecanismo |
|-----------|----------------|-----------|
| Decodificación QR | < 200ms | react-native-vision-camera, detección de alta velocidad |
| Cálculo SHA-256 + búsqueda | < 50ms | Índice en expo-sqlite sobre columna `hash` |
| Escritura en log local | < 5ms | INSERT en tabla `used_tickets` |
| **Total (offline)** | **< 50ms** | Sin round-trip de red |

La ausencia de comunicación de red es lo que permite alcanzar tiempos de decisión inferiores a 50 milisegundos. En comparación, una validación online típica requiere 100-500ms dependiendo de la latencia de red.

#### Registro local de tickets usados

Cada escaneo exitoso se registra en expo-sqlite:

```typescript
interface PendingScan {
  id: string;         // UUID local
  hash: string;       // Hash del ticket escaneado
  ticketId: string;   // Decodificado del QR
  eventId: string;
  tokenId: string;    // Token del escáner (e.g. "DOOR1")
  deviceId: string;   // Identificador único del dispositivo
  scannedAt: Date;    // Timestamp local del dispositivo
  result: "valid" | "already_used" | "not_in_cache";
  synced: boolean;    // False hasta sincronización exitosa
}
```

#### Resolución de conflictos: first-scan-wins

Cuando múltiples escáneres operan offline simultáneamente, es posible que el mismo ticket se presente en dos puertas diferentes. La política de resolución es **first-scan-wins** basada en el campo `scannedAt`:

- El primer escaneo (timestamp más antiguo) se considera el check-in autoritativo.
- Los escaneos posteriores del mismo ticket se marcan como `DUPLICATE_CONFLICT`.
- Ambos dispositivos reciben notificación del conflicto en la siguiente sincronización.

### 7.4 Sincronización y Resolución de Conflictos

#### Sincronización de escaneos pendientes

Cuando la conectividad se restablece, el escáner envía automáticamente todos los escaneos pendientes al servidor:

```
POST /api/scanner/sync
Body: { scans: PendingScan[] }
Response: { results: SyncResult[], conflicts: ConflictEvent[] }
```

El servidor procesa cada escaneo del lote y aplica la política **first-scan-wins**:

1. Si el ticket no ha sido marcado como usado en el servidor → se acepta el escaneo y se marca el ticket como usado con el timestamp del escáner.
2. Si el ticket ya fue marcado como usado con un timestamp **posterior** al del escaneo entrante → se actualiza el registro con el timestamp más antiguo (el escaneo offline era el primero real).
3. Si el ticket ya fue marcado como usado con un timestamp **anterior** → el escaneo entrante se marca como conflicto (`DUPLICATE_CONFLICT`).

#### Propagación de revocaciones

Las revocaciones de tickets (por cancelación, reembolso o detección de fraude) se propagan en tiempo real a través de Phoenix Channels:

```
Canal: scanner:EVENT_ID
Evento: ticket:invalidated
Payload: { hash: "sha256-del-ticket-revocado" }
```

| Escenario | Tiempo de propagación |
|-----------|----------------------|
| Escáner online | < 1 segundo (Phoenix Channel push) |
| Escáner offline | Próxima sincronización (cuando recupera conectividad) |

Para escáneres online, la revocación es inmediata: el canal push actualiza la caché local eliminando el hash del ticket revocado. Para escáneres offline, la revocación se aplica en la siguiente sincronización o refresco de caché.

#### Refresco incremental de caché

El escáner puede solicitar actualizaciones incrementales de la caché sin necesidad de descargar el conjunto completo:

```
GET /api/scanner/cache/refresh
Response: { delta: TicketHashEntry[] }
```

El endpoint devuelve únicamente las entradas que han cambiado desde la última sincronización: tickets nuevos (compras de última hora), tickets revocados (cancelaciones) y tickets transferidos (marketplace). Esto minimiza el ancho de banda necesario para mantener la caché actualizada.

#### Eventos del canal Phoenix

El escáner se suscribe al canal `scanner:EVENT_ID` al activarse y recibe los siguientes eventos en tiempo real:

| Evento | Acción en el escáner |
|--------|---------------------|
| `ticket:invalidated` | Elimina el hash de la caché local |
| `ticket:added` | Añade nueva entrada a la caché local |
| `capacity:update` | Actualiza contador de aforo en la cabecera |
| `door:message` | Muestra mensaje broadcast del manager |
| `token:revoked` | Sale del modo escáner, muestra mensaje |

### 7.5 Seguridad del Sistema

El sistema de tickets TOTP implementa un modelo de seguridad en profundidad (defense-in-depth) con múltiples capas de protección:

#### Protección del secreto TOTP

- **En el dispositivo del comprador:** El secreto se almacena cifrado en el almacenamiento seguro nativo (iOS Keychain con Secure Enclave, Android Keystore con TEE). No puede exportarse sin comprometer el sistema operativo.
- **En el servidor:** El secreto se almacena en la base de datos PostgreSQL. El acceso está restringido por RBAC y todas las operaciones sobre secretos generan entradas en el audit log.
- **En tránsito:** El secreto solo se transmite una vez (durante la compra) a través de HTTPS con TLS 1.3. Nunca se retransmite después.
- **En la caché del escáner:** La caché contiene hashes SHA-256 de los tickets (no los secretos directamente). El pepper necesario para recalcular los hashes está embebido dentro del blob cifrado con AES-256-GCM.

#### Cifrado de la caché del escáner

| Aspecto | Implementación |
|---------|----------------|
| Algoritmo | AES-256-GCM (Galois/Counter Mode) |
| Tamaño de clave | 256 bits |
| Derivación de clave | Almacenamiento seguro del dispositivo (Keychain/Keystore) |
| Autenticación | GCM proporciona autenticación integrada (AEAD) |
| Protección contra manipulación | Cualquier modificación del ciphertext invalida el tag de autenticación |

AES-256-GCM es un esquema de cifrado autenticado (AEAD — Authenticated Encryption with Associated Data) que proporciona simultáneamente confidencialidad e integridad. Si un atacante modifica cualquier byte de la caché cifrada, la verificación del tag de autenticación fallará y la caché se rechazará como corrupta.

#### Aislamiento de credenciales del escáner

Los tokens de escáner son **completamente independientes** de los JWT de usuario:

| Propiedad | Token de escáner | JWT de usuario |
|-----------|-----------------|----------------|
| Formato | Alfanumérico corto (max 8 chars) | RS256 firmado |
| Alcance | Un evento + ventana temporal | Sesión completa del usuario |
| Almacenamiento en BD | Hash SHA-256 + salt | Hash del refresh token |
| Compromiso | Solo afecta validación de ese evento | Afecta toda la cuenta del usuario |
| Revocación | Instantánea vía Phoenix Channel | Invalidación de sesión |

Esta separación garantiza que un escáner comprometido no expone credenciales de usuario, datos financieros ni acceso a otros eventos. El daño potencial está contenido al evento específico y la ventana temporal del token.

#### Revocación y respuesta ante incidentes

- **Escáneres online:** La revocación de un token se propaga en menos de 1 segundo a través del canal Phoenix. El escáner sale del modo escáner inmediatamente y muestra un mensaje al operador.
- **Escáneres offline:** La revocación se aplica en la siguiente sincronización. Mientras tanto, el escáner sigue operando con la caché existente — un compromiso aceptable dado que la alternativa (no validar tickets) es peor operativamente.
- **Revocación de tickets individuales:** Se propaga por el mismo canal Phoenix (`ticket:invalidated`), actualizando la caché local de todos los escáneres conectados.

#### Auditoría inmutable

Cada intento de escaneo — exitoso o fallido — produce una entrada inmutable en la tabla `scan_logs`:

```sql
CREATE TABLE scan_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID REFERENCES tickets(id),
  scanner_token_id UUID REFERENCES scanner_tokens(id),
  event_id UUID NOT NULL REFERENCES events(id),
  device_id VARCHAR(255) NOT NULL,
  scanned_at TIMESTAMPTZ NOT NULL,
  result VARCHAR(50) NOT NULL,  -- valid | already_used | invalid | not_in_cache
  method VARCHAR(50) NOT NULL,  -- qr_scan | manual
  sync_status VARCHAR(50) DEFAULT 'pending',
  synced_at TIMESTAMPTZ,
  inserted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

Este registro proporciona trazabilidad completa para:

- **Investigación de fraude:** Identificar patrones de escaneos duplicados o sospechosos.
- **Resolución de disputas:** Demostrar cuándo y dónde se validó un ticket.
- **Análisis operativo:** Medir tiempos de acceso, identificar cuellos de botella en puertas específicas.
- **Cumplimiento normativo:** Registro auditable de todos los accesos al evento.

Los registros de escaneo son inmutables: una vez insertados, no pueden modificarse ni eliminarse. Las correcciones se realizan mediante entradas adicionales que referencian al registro original.

---

## 8. Seguridad

La seguridad es un pilar fundamental de ZENY. Al tratarse de una plataforma que gestiona transacciones económicas, datos personales y acceso físico a eventos, el modelo de seguridad debe cubrir múltiples capas: desde la autenticación del usuario hasta la protección contra ataques automatizados. Este capítulo documenta las decisiones de seguridad implementadas, organizadas en cinco áreas complementarias.

### 8.1 Modelo de Autenticación

ZENY implementa un modelo de autenticación en profundidad que combina múltiples factores y mecanismos de protección para garantizar que solo usuarios legítimos accedan al sistema.

#### JWT RS256 con tokens asimétricos

El sistema de autenticación se basa en JSON Web Tokens firmados con el algoritmo RS256 (RSA + SHA-256), que utiliza un par de claves asimétricas:

- **Clave privada:** Almacenada exclusivamente en el servidor, utilizada para firmar tokens. Nunca abandona el entorno de producción.
- **Clave pública:** Distribuida a los servicios que necesitan verificar tokens sin capacidad de emitirlos.

Esta separación permite que servicios externos (como un futuro API gateway o microservicios) verifiquen la autenticidad de los tokens sin tener acceso a la clave de firma, reduciendo la superficie de ataque en caso de compromiso de un servicio periférico.

Los tokens se emiten con dos duraciones diferenciadas:

| Tipo de token | Duración | Propósito |
|---------------|----------|-----------|
| Access token | 15 minutos | Autorización de peticiones API |
| Refresh token | 7 días | Obtención de nuevos access tokens sin re-autenticación |

La duración corta del access token limita la ventana de exposición en caso de interceptación: un token robado es útil durante un máximo de 15 minutos. El refresh token permite mantener sesiones prolongadas sin comprometer la seguridad.

#### Almacenamiento seguro de refresh tokens

Los refresh tokens nunca se almacenan en texto plano en la base de datos. En su lugar, se almacena un hash SHA-256 del token:

```elixir
defp hash_token(token) do
  :crypto.hash(:sha256, token) |> Base.encode16(case: :lower)
end
```

Cuando un usuario presenta un refresh token para renovación, el servidor calcula el hash del token recibido y lo compara con el hash almacenado. Si la base de datos se ve comprometida, los atacantes obtienen hashes irreversibles, no tokens utilizables.

#### Estrategia de almacenamiento por plataforma

El almacenamiento del refresh token varía según la plataforma cliente para maximizar la seguridad en cada entorno:

| Plataforma | Mecanismo | Justificación |
|------------|-----------|---------------|
| Web unificada (`apps/web`) | Cookie `httpOnly`, `Secure`, `SameSite=Strict` | Inaccesible desde JavaScript, compartida por web, dashboard y `/backoffice/*` |
| Mobile (Expo) | `expo-secure-store` (Keychain en iOS, Keystore en Android) | Cifrado por hardware, aislado por aplicación |

En ningún caso se utiliza `localStorage` o `sessionStorage` para almacenar tokens de autenticación, ya que estos mecanismos son accesibles desde cualquier script JavaScript ejecutado en el contexto de la página, haciéndolos vulnerables a ataques XSS.

#### Bloqueo de cuenta por intentos fallidos

Para prevenir ataques de fuerza bruta contra credenciales, el sistema implementa un mecanismo de bloqueo progresivo:

- **Umbral:** 5 intentos fallidos consecutivos.
- **Acción:** Bloqueo temporal de la cuenta durante 15 minutos.
- **Registro:** Cada intento fallido se registra en el audit log con la IP de origen.
- **Notificación:** Se envía un email al usuario informando del bloqueo (prevención de ataques silenciosos).
- **Reinicio:** El contador se reinicia tras un login exitoso o tras expirar el período de cooldown.

Este mecanismo se complementa con rate limiting a nivel de IP (sección 8.4) para prevenir ataques distribuidos que rotan entre múltiples cuentas.

#### Autenticación de dos factores (2FA)

ZENY soporta autenticación de dos factores mediante TOTP (Time-based One-Time Password), implementada con la librería `nimble_totp`:

- **Activación:** El usuario escanea un código QR con una aplicación autenticadora (Google Authenticator, Authy, 1Password).
- **Verificación:** En cada login, tras validar email y contraseña, el sistema solicita el código TOTP de 6 dígitos.
- **Ventana de tolerancia:** Se aceptan códigos del período actual ±1 (90 segundos totales) para compensar desincronización de relojes.
- **Códigos de respaldo:** Al activar 2FA, se generan 10 códigos de respaldo de un solo uso, almacenados como hashes bcrypt. Permiten acceso si el usuario pierde el dispositivo autenticador.

#### OAuth2 con proveedores externos

Para reducir la fricción de registro y aprovechar la seguridad de proveedores establecidos, ZENY soporta autenticación federada mediante OAuth2:

- **Google Sign-In:** Implementado vía `ueberauth_google`. Verifica el token de identidad y extrae email, nombre y avatar.
- **Apple Sign-In:** Implementado vía `ueberauth_apple`. Cumple con el requisito de Apple para apps distribuidas en App Store.

En ambos casos, si el email del proveedor OAuth coincide con una cuenta existente, se vincula automáticamente. Si no existe cuenta, se crea una nueva con los datos proporcionados por el proveedor.

---

### 8.2 Modelo RBAC

ZENY implementa un sistema de Control de Acceso Basado en Roles (RBAC) con dos niveles de alcance: global y por empresa. Este modelo permite gestionar permisos de forma granular sin la complejidad de un sistema de permisos individuales.

#### Jerarquía de roles globales

Los roles globales otorgan permisos que trascienden los límites de cualquier empresa individual:

| Rol | Alcance | Permisos principales |
|-----|---------|---------------------|
| SUPERADMIN | Sistema completo | Acceso total, gestión de usuarios, configuración del sistema |
| SUPPORT | Sistema completo (lectura) | Consulta de datos de cualquier empresa, gestión de incidencias |
| USER | Propio perfil + empresas asignadas | Operaciones estándar de usuario |

La jerarquía es estricta: SUPERADMIN > SUPPORT > USER. Un SUPERADMIN hereda implícitamente todos los permisos de roles inferiores.

#### Roles con alcance por empresa

Dentro de cada empresa, los usuarios pueden tener roles adicionales que determinan sus permisos en ese contexto específico:

| Rol | Alcance | Permisos principales |
|-----|---------|---------------------|
| COMPANY_ADMIN | Una empresa específica | Gestión completa de la empresa, eventos, venues, equipo |
| MANAGER | Una empresa específica | Gestión de eventos, acceso al escáner, operaciones del día a día |

Un mismo usuario puede tener diferentes roles en diferentes empresas. Por ejemplo, un usuario puede ser COMPANY_ADMIN en su propia empresa y MANAGER en otra donde colabora.

#### Enforcement mediante middleware Absinthe

La autorización se aplica de forma declarativa mediante middleware de Absinthe que se ejecuta antes de cada resolver:

```elixir
defmodule ZenyWeb.Middleware.Authorization do
  @behaviour Absinthe.Middleware

  def call(%{context: %{current_user: user}} = resolution, required_role) do
    if authorized?(user, required_role, resolution) do
      resolution
    else
      resolution
      |> Absinthe.Resolution.put_result({:error, :unauthorized})
    end
  end
end
```

Este enfoque garantiza que la verificación de permisos ocurre antes de la ejecución de cualquier lógica de negocio, eliminando la posibilidad de que un resolver acceda a datos sin autorización previa.

#### Verificación de membresía en mutaciones con alcance de empresa

Las mutaciones que operan sobre recursos de una empresa específica verifican dos condiciones:

1. **Membresía:** El usuario pertenece a la empresa objetivo.
2. **Rol suficiente:** El rol del usuario en esa empresa es igual o superior al requerido para la operación.

```elixir
defp verify_company_access(user, company_id, required_role) do
  case Companies.get_user_role(user.id, company_id) do
    nil -> {:error, :not_found}
    role when role in allowed_roles(required_role) -> :ok
    _role -> {:error, :unauthorized}
  end
end
```

Se verifica primero la existencia del recurso (retornando `:not_found`) antes de verificar la autorización (retornando `:unauthorized`), evitando la filtración de información sobre la existencia de recursos a usuarios no autorizados.

#### Restricción del backoffice

El backoffice administrativo está integrado en `apps/web` bajo `/backoffice/*` y restringido exclusivamente a usuarios con roles SUPERADMIN o SUPPORT:

- El frontend verifica el rol en el `BackofficeAuthGate` y redirige a usuarios no autorizados.
- El backend rechaza cualquier query/mutation de backoffice si el usuario no tiene rol global suficiente.
- Las rutas de backoffice comparten dominio y sesión con la web (`zeny.es/backoffice`), aunque puede existir un alias administrativo que apunte al mismo servicio web.

---

### 8.3 Validación y Sanitización de Inputs

La validación de entradas es la primera línea de defensa contra inyecciones, corrupción de datos y comportamientos inesperados. ZENY implementa validación en múltiples capas para garantizar defensa en profundidad.

#### Validación en backend con Ecto Changesets

Toda entrada de datos al sistema pasa por changesets de Ecto que definen reglas de validación declarativas:

```elixir
def registration_changeset(user, attrs) do
  user
  |> cast(attrs, [:email, :username, :password])
  |> validate_required([:email, :username, :password])
  |> validate_format(:email, ~r/^[^\s]+@[^\s]+\.[^\s]+$/)
  |> validate_length(:password, min: 8, max: 128)
  |> validate_length(:username, min: 3, max: 30)
  |> unique_constraint(:email)
  |> unique_constraint(:username)
  |> put_password_hash()
end
```

Los changesets garantizan que ningún dato inválido alcanza la base de datos, independientemente de la fuente (GraphQL, REST, jobs internos).

#### Validación en frontend con Zod

Las aplicaciones frontend implementan validación equivalente mediante esquemas Zod, proporcionando feedback inmediato al usuario sin esperar la respuesta del servidor:

```typescript
const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
});
```

La validación frontend es una mejora de UX, no un mecanismo de seguridad. El backend siempre re-valida independientemente de lo que el frontend haya verificado.

#### Módulo Zeny.Validation

El módulo `Zeny.Validation` centraliza reglas de validación reutilizables:

- **Formato de email:** Validación RFC 5322 con verificación de dominio.
- **Fortaleza de contraseña:** Mínimo 8 caracteres, al menos una mayúscula, una minúscula y un dígito.
- **Formato de teléfono:** Validación E.164 internacional.
- **UUIDs:** Verificación de formato antes de consultas a base de datos.

#### Módulo Zeny.Sanitization

El módulo `Zeny.Sanitization` elimina contenido potencialmente peligroso de las entradas de texto:

- **Stripping de HTML:** Elimina todas las etiquetas HTML de campos de texto plano.
- **Prevención de XSS:** Escapa caracteres especiales (`<`, `>`, `&`, `"`, `'`) en campos que se renderizan en el frontend.
- **Normalización de espacios:** Elimina espacios duplicados y caracteres de control.

#### Consultas parametrizadas exclusivamente

ZENY utiliza exclusivamente consultas parametrizadas a través de Ecto. No existe ninguna instancia de interpolación de strings en consultas SQL:

```elixir
# CORRECTO: consulta parametrizada
from(u in User, where: u.email == ^email)

# PROHIBIDO: interpolación de strings (no existe en el codebase)
# Repo.query("SELECT * FROM users WHERE email = '#{email}'")
```

Ecto genera consultas parametrizadas por defecto, eliminando la posibilidad de inyección SQL a nivel de framework.

#### Límites de GraphQL

Para prevenir ataques de denegación de servicio mediante queries GraphQL excesivamente complejas:

- **Límite de profundidad:** Máximo 10 niveles de anidamiento. Queries más profundas se rechazan antes de la ejecución.
- **Límite de complejidad:** Máximo 200 puntos de complejidad. Cada campo tiene un coste asignado; queries que excedan el presupuesto se rechazan.

```elixir
pipeline :graphql do
  plug ZenyWeb.Phase.QueryDepth, max_depth: 10
  plug ZenyWeb.Phase.QueryComplexity, max_complexity: 200
end
```

Estos límites previenen queries recursivas o excesivamente amplias que podrían saturar el servidor.

---

### 8.4 Rate Limiting y Anti-Scraping

La protección contra abuso automatizado es esencial en una plataforma de ticketing, donde bots pueden intentar acaparar entradas o realizar ataques de fuerza bruta contra cuentas.

#### Rate limiting distribuido con Hammer + Redis

ZENY utiliza la librería Hammer con backend Redis para implementar rate limiting distribuido que funciona correctamente en entornos multi-nodo:

- **Distribución:** Redis como backend compartido garantiza que los límites se aplican globalmente, no por nodo individual.
- **Granularidad:** Los límites se configuran por endpoint, permitiendo políticas diferenciadas según la sensibilidad de la operación.
- **Persistencia:** Los contadores sobreviven a reinicios de la aplicación gracias al almacenamiento en Redis.

#### Límites por IP y por usuario

Se aplican dos niveles de rate limiting complementarios:

| Endpoint | Límite por IP | Límite por usuario | Ventana |
|----------|--------------|-------------------|---------|
| Login | 10 intentos | 5 intentos | 15 minutos |
| Registro | 5 intentos | N/A | 1 hora |
| Refresh token | 30 peticiones | 30 peticiones | 15 minutos |
| GraphQL (general) | 100 peticiones | 200 peticiones | 1 minuto |
| Compra de tickets | 10 peticiones | 5 peticiones | 5 minutos |

Los límites por IP protegen contra ataques desde una única fuente. Los límites por usuario protegen contra credenciales comprometidas utilizadas desde múltiples IPs.

#### Detección de bots

Un plug de detección de bots analiza patrones sospechosos en las peticiones:

- **Campos honeypot:** Campos invisibles en formularios que solo los bots rellenan. Una petición con un campo honeypot relleno se rechaza silenciosamente.
- **Patrones sospechosos:** Detección de User-Agents conocidos de bots, ausencia de headers estándar, y patrones de timing no humanos.
- **Fingerprinting básico:** Combinación de headers, idioma aceptado y capacidades del navegador para identificar automatizaciones.

#### Monitor de actividad sospechosa

El módulo `Zeny.SuspiciousActivityMonitor` analiza patrones de comportamiento en tiempo real:

- **Múltiples cuentas desde la misma IP:** Alerta cuando una IP crea más de 3 cuentas en 24 horas.
- **Patrones de compra anómalos:** Detección de compras masivas desde una misma cuenta o IP.
- **Intentos de enumeración:** Detección de escaneos secuenciales de endpoints o IDs.
- **Acciones registradas:** Todas las alertas se registran en el sistema de observabilidad para revisión manual.

---

### 8.5 Cumplimiento OWASP Top 10

El OWASP Top 10 (edición 2021) es el estándar de referencia para la identificación de riesgos de seguridad en aplicaciones web. La siguiente tabla documenta cómo ZENY mitiga cada categoría:

| # | Categoría OWASP | Mitigación en ZENY |
|---|----------------|-------------------|
| A01 | Broken Access Control | RBAC con roles globales y por empresa; middleware Absinthe que verifica permisos antes de cada resolver; aislamiento de datos por `company_id` en todas las consultas; verificación de membresía en mutaciones con alcance de empresa |
| A02 | Cryptographic Failures | bcrypt con coste ≥12 para contraseñas; AES-256-GCM para caché offline del escáner; RS256 para firma de JWTs; TLS 1.3 obligatorio en producción; refresh tokens almacenados como hashes SHA-256 |
| A03 | Injection | Consultas parametrizadas exclusivamente vía Ecto (imposibilidad estructural de SQL injection); módulo `Zeny.Sanitization` para prevención de XSS; validación de inputs con changesets tipados |
| A04 | Insecure Design | Desarrollo dirigido por especificaciones (spec-driven); modelado de amenazas documentado; revisión de diseño antes de implementación; property-based testing para verificar invariantes de seguridad |
| A05 | Security Misconfiguration | Headers de seguridad (CSP, X-Frame-Options, X-Content-Type-Options, Strict-Transport-Security); ForceSSL habilitado en producción; introspección GraphQL deshabilitada en producción; configuración por entorno con valores seguros por defecto |
| A06 | Vulnerable and Outdated Components | Dependabot configurado para actualizaciones automáticas; `mix_audit` para auditoría de dependencias Elixir; CodeQL en GitHub Actions para análisis estático; workflow `security.yml` en CI |
| A07 | Identification and Authentication Failures | Bloqueo de cuenta tras 5 intentos fallidos; 2FA con TOTP y códigos de respaldo; rate limiting en endpoints de autenticación; almacenamiento seguro de tokens (httpOnly cookies, SecureStore) |
| A08 | Software and Data Integrity Failures | Audit logs inmutables para todas las operaciones sensibles; verificación de firma HMAC en webhooks entrantes (Stripe, proveedores de pago); integridad de datos garantizada por constraints de base de datos |
| A09 | Security Logging and Monitoring Failures | Logging estructurado con `Zeny.LogFormatter`; integración con Sentry para errores en tiempo real; módulo `Zeny.LogSanitizer` que elimina PII y tokens de los logs; alertas automáticas ante patrones anómalos |
| A10 | Server-Side Request Forgery (SSRF) | No se realizan peticiones HTTP a URLs proporcionadas por usuarios; las integraciones externas (Stripe, proveedores OAuth) utilizan URLs hardcodeadas en la configuración del servidor; no existe funcionalidad de preview de URLs ni fetch de recursos externos controlados por el usuario |

#### Medidas transversales adicionales

Además de las mitigaciones específicas por categoría, ZENY implementa medidas de seguridad transversales:

- **Principio de mínimo privilegio:** Cada componente del sistema opera con los permisos mínimos necesarios. Los tokens de escáner solo autorizan operaciones de validación, no acceso a datos de usuario.
- **Defensa en profundidad:** Múltiples capas de protección (red, aplicación, datos) garantizan que el fallo de una capa no compromete el sistema completo.
- **Fail-secure:** Ante errores o condiciones inesperadas, el sistema deniega acceso por defecto en lugar de concederlo.
- **Separación de secretos:** Las claves criptográficas, credenciales de servicios externos y configuración sensible se gestionan mediante variables de entorno y AWS Secrets Manager, nunca en el código fuente.
- **Auditoría continua:** El workflow `security.yml` ejecuta `mix_audit`, `sobelow` y CodeQL en cada pull request, detectando vulnerabilidades antes de que alcancen la rama principal.

---

## 9. Implementación y Retos

### 9.1 Decisiones Técnicas Clave (ADRs)

Las decisiones arquitectónicas más significativas del proyecto se documentan como Architecture Decision Records (ADRs). Cada ADR captura el contexto, las alternativas evaluadas y la justificación de la elección final.

#### ADR-001: Elixir sobre Node.js para el backend

**Contexto:** El backend de ZENY debe soportar 50.000 usuarios concurrentes durante picos de venta, mantener conexiones WebSocket persistentes para la propagación de revocaciones en tiempo real, y ejecutar tareas en segundo plano (emails, procesamiento de imágenes, sincronización de búsqueda) sin degradar la latencia de las peticiones principales.

**Decisión:** Elixir/Phoenix sobre la BEAM VM.

**Justificación:**

- **Modelo de concurrencia.** La BEAM VM ejecuta procesos ligeros (2 KB de memoria inicial) con planificación preemptiva. Cada conexión WebSocket, cada petición HTTP y cada job de Oban se ejecuta en su propio proceso aislado. Un proceso que falla no afecta al resto del sistema. Node.js, con su event loop single-threaded, requiere clustering y worker threads para aproximar este nivel de concurrencia, añadiendo complejidad operativa.
- **Tolerancia a fallos.** Los árboles de supervisión de OTP reinician automáticamente procesos fallidos. El módulo `ServiceHealth` de ZENY monitoriza servicios externos (Redis, Meilisearch, email) y degrada gracefully sin intervención manual. En Node.js, un error no capturado en una Promise puede derribar el proceso entero.
- **Phoenix Channels nativos.** La propagación de revocaciones de tickets requiere latencia sub-segundo a todos los escáneres conectados. Phoenix Channels está integrado en el framework y escala a millones de conexiones por nodo. Socket.io sobre Node.js requiere Redis adapter para distribución y no ofrece las mismas garantías de entrega.
- **Pattern matching y pipelines.** El código de validación de tickets, resolución de permisos RBAC y transformación de datos GraphQL se expresa de forma declarativa con pattern matching, reduciendo la complejidad ciclomática y facilitando la verificación mediante property-based testing.

**Alternativas descartadas:** Node.js (Express/Fastify), Go (Fiber), Rust (Actix-web). Node.js fue la alternativa más cercana por el ecosistema compartido con el frontend, pero su modelo de concurrencia no se adapta al patrón de conexiones persistentes + jobs en background que ZENY requiere.

#### ADR-002: GraphQL sobre REST para la API cliente

**Contexto:** ZENY tiene una web unificada y dos aplicaciones móviles con necesidades de datos muy diferentes. La pantalla de detalle de evento en la app móvil necesita título, fecha y venue; el backoffice integrado en la web necesita además estadísticas de ventas, audit logs y lista de managers.

**Decisión:** GraphQL (Absinthe) como API principal para clientes, REST solo para el escáner y webhooks.

**Justificación:**

- **Type safety end-to-end.** El esquema GraphQL actúa como contrato tipado entre backend y frontend. GraphQL Code Generator produce tipos TypeScript y hooks tipados a partir del esquema, eliminando errores de integración en tiempo de compilación. Cada cliente solicita exactamente los campos que necesita.
- **Consultas flexibles.** Un único endpoint `/graphql` sirve a la web unificada y a las aplicaciones móviles con requisitos diferentes sin necesidad de versionar endpoints ni crear variantes ad-hoc. El backoffice puede solicitar `users(first: 50) { edges { node { id email roles companies { name } } } }` mientras la app móvil solicita solo `currentUser { id username avatarUrl }`.
- **Reducción de over-fetching.** En una API REST, el endpoint `/events/:id` devolvería todos los campos del evento independientemente del cliente. Con GraphQL, la app móvil solicita solo los 5 campos que renderiza, reduciendo el payload y el tiempo de transferencia en redes móviles.
- **Introspección para desarrollo.** GraphiQL en desarrollo permite explorar el esquema completo, probar queries y verificar respuestas sin documentación externa. En producción, la introspección se deshabilita por seguridad.

**Alternativas descartadas:** REST puro (requeriría múltiples endpoints por recurso y versionado), tRPC (acoplamiento TypeScript que excluye al backend Elixir), gRPC (orientado a comunicación entre servicios, no a clientes web/móvil).

**Excepción:** El escáner utiliza REST (`POST /api/scanner/verify`, `POST /api/scanner/sync`) porque opera en condiciones de conectividad limitada donde la simplicidad del protocolo y la capacidad de retry son prioritarias sobre la flexibilidad de consulta.

#### ADR-003: TOTP sobre QR estático para tickets

**Contexto:** El fraude por duplicación de entradas es el problema central que ZENY resuelve. Los códigos QR estáticos son trivialmente copiables con una captura de pantalla.

**Decisión:** Tickets basados en TOTP (RFC 6238) con rotación cada 30 segundos.

**Justificación:**

- **Anti-fraude criptográfico.** Un código TOTP es válido durante máximo 30 segundos (con ventana de tolerancia de ±1 período). Una captura de pantalla compartida caduca antes de que pueda utilizarse en la entrada del evento. No existe un código estático que pueda revenderse.
- **Capacidad offline.** El escáner puede validar códigos TOTP sin conexión a internet: descarga previamente los secretos TOTP cifrados y genera localmente el código esperado para compararlo con el presentado. Esto es imposible con sistemas que dependen de verificación centralizada en tiempo real.
- **Estándar probado.** TOTP es el mismo algoritmo utilizado por Google Authenticator, Authy y millones de implementaciones 2FA. Su seguridad criptográfica está ampliamente auditada y documentada en RFC 4226 (HOTP) y RFC 6238 (TOTP).
- **Implementación ligera en el cliente.** La generación del código QR dinámico requiere solo HMAC-SHA1 y la hora actual. No necesita conexión a internet, GPS, ni hardware especial. Funciona en cualquier smartphone con reloj sincronizado.

**Alternativas descartadas:** QR estático con verificación online (punto único de fallo), NFC (requiere hardware específico), Bluetooth beacons (alcance limitado, coste de infraestructura), códigos rotativos propietarios sin estándar (reinventar la rueda sin auditoría externa).

#### ADR-004: Monorepo sobre polyrepo

**Contexto:** ZENY consta del API, una web unificada (`apps/web`) y dos aplicaciones móviles (`mobile-user`, `mobile-manager`), con paquetes compartidos para UI, tipos, cliente GraphQL y configuración. Los cambios en el esquema GraphQL afectan simultáneamente al backend y a todos los clientes.

**Decisión:** Monorepo gestionado con Nx.

**Justificación:**

- **Tipos compartidos.** El paquete `@zeny/types` define interfaces TypeScript (User, Event, Company) que se importan en todas las aplicaciones frontend. Un cambio en la estructura de datos se propaga automáticamente y el typecheck detecta incompatibilidades antes del merge.
- **Cambios atómicos.** Cuando se añade un campo al esquema GraphQL, el mismo commit puede actualizar el resolver en Elixir, regenerar los tipos en `@zeny/api-client`, y actualizar los componentes que consumen ese campo. En un polyrepo, esto requiere PRs coordinados en múltiples repositorios con riesgo de desincronización.
- **CI unificado.** Nx calcula el grafo de dependencias y ejecuta solo los targets afectados por cada cambio (`nx affected --target=test`). Un cambio en `packages/ui` ejecuta tests de la web unificada y mobile, pero no del API. Esto reduce el tiempo de CI sin sacrificar cobertura.
- **Configuración compartida.** ESLint, Prettier, TypeScript y Tailwind se configuran una vez en `packages/config` y se heredan en todas las aplicaciones, garantizando consistencia sin duplicación.

**Alternativas descartadas:** Polyrepo con git submodules (complejidad de sincronización), polyrepo con publicación a npm privado (latencia en propagación de cambios, overhead de versionado), monorepo con Turborepo (Nx ofrece mejor soporte para proyectos mixtos Elixir + TypeScript).

#### ADR-005: Property-based testing para rutas críticas

**Contexto:** Las rutas críticas de ZENY (validación TOTP, resolución de permisos RBAC, manejo de tokens, idempotencia) deben funcionar correctamente para cualquier combinación de inputs, no solo para los casos que un desarrollador anticipe manualmente.

**Decisión:** Property-based testing con StreamData para invariantes del sistema, complementando los tests unitarios tradicionales.

**Justificación:**

- **Descubrimiento de edge cases.** StreamData genera cientos de inputs aleatorios por propiedad, descubriendo combinaciones que un test manual no contemplaría. Por ejemplo, los tests de propiedad del módulo de timezone descubrieron que ciertas zonas horarias con offset fraccionario (UTC+5:45, Nepal) producían errores de redondeo en la conversión.
- **Verificación de invariantes.** En lugar de verificar "para este input específico, el output es X", las propiedades verifican "para cualquier input válido, se cumple la invariante Y". Ejemplo: "para cualquier par de timestamps, la resolución de conflictos first-scan-wins siempre selecciona el timestamp menor".
- **Regresión robusta.** Cuando StreamData encuentra un contraejemplo, lo reduce automáticamente al caso mínimo que reproduce el fallo (shrinking). Este caso mínimo se documenta y sirve como test de regresión permanente.
- **Confianza en refactorizaciones.** Los 70 tests de propiedad del backend verifican invariantes fundamentales del sistema. Cualquier refactorización que rompa una invariante se detecta inmediatamente, independientemente de si el caso específico estaba cubierto por un test unitario.

**Alternativas descartadas:** Solo tests unitarios (no descubren edge cases desconocidos), fuzzing (más orientado a seguridad que a corrección lógica), mutation testing (complementario pero no sustitutivo).

#### ADR-006: Phoenix Channels sobre polling para tiempo real

**Contexto:** Cuando un ticket se revoca (por fraude detectado, cancelación o reembolso), todos los escáneres del evento deben recibir la notificación en menos de 1 segundo para evitar que el ticket revocado se use en otra puerta de acceso.

**Decisión:** Phoenix Channels (WebSocket) para comunicación en tiempo real entre servidor y escáneres.

**Justificación:**

- **Latencia sub-segundo.** Phoenix Channels entrega mensajes en milisegundos una vez establecida la conexión. El polling HTTP, incluso con intervalos de 1 segundo, introduce latencia variable y no garantiza entrega inmediata.
- **Soporte nativo en Phoenix.** Los Channels son ciudadanos de primera clase en el framework: cada conexión es un proceso BEAM independiente, la autenticación se integra con el pipeline existente, y el PubSub distribuido permite escalar horizontalmente sin configuración adicional.
- **Eficiencia de red.** Una conexión WebSocket persistente consume menos ancho de banda que polling repetido. En un evento con 20 escáneres y 5.000 tickets, el polling generaría 20 peticiones/segundo innecesarias; los Channels solo transmiten cuando hay un evento real (revocación, actualización de caché).
- **Patrón pub/sub por evento.** Cada escáner se suscribe al topic `scanner:EVENT_ID`. Una revocación publica en ese topic y todos los escáneres del evento la reciben simultáneamente. No hay necesidad de mantener listas de destinatarios ni lógica de routing manual.

**Alternativas descartadas:** HTTP polling (latencia inaceptable para revocaciones), Server-Sent Events (unidireccional, no permite confirmación de recepción), MQTT (protocolo adicional que añade complejidad operativa sin beneficio sobre Channels), Firebase Realtime Database (dependencia externa, vendor lock-in).

---

### 9.2 Retos del Desarrollo en Windows/WSL

El desarrollo de ZENY se realiza en un entorno Windows 11 con WSL2 (Windows Subsystem for Linux). Esta configuración, aunque permite utilizar herramientas nativas de ambos ecosistemas, introduce fricciones específicas que requirieron soluciones dedicadas.

#### Ejecución dual: Elixir en WSL2, frontend en Windows

El backend Elixir/Phoenix se ejecuta dentro de WSL2 (Ubuntu) porque la BEAM VM y las dependencias nativas (bcrypt, libsodium) requieren un entorno Linux. Las aplicaciones frontend (Next.js, Expo) se ejecutan en Windows nativo porque los IDEs (VS Code, Kiro, IntelliJ) operan en el sistema host y las herramientas de desarrollo móvil (Android Studio, simuladores iOS vía red) están instaladas en Windows.

Esta separación genera problemas de traducción de rutas: un path como `C:\Users\sellm\Documents\ZENY\apps\api` no es válido dentro de WSL2, donde el mismo directorio se accede como `/mnt/c/Users/sellm/Documents/ZENY/apps/api`. Las herramientas de automatización (Nx, scripts de CI) deben ser conscientes de esta dualidad.

#### Compilación de NIFs nativos

`bcrypt_elixir` utiliza Native Implemented Functions (NIFs) compiladas en C. Tras actualizaciones del kernel de WSL2 o del toolchain de compilación, la librería precompilada puede quedar incompatible, produciendo errores de enlazado dinámico al arrancar la aplicación:

```
** (UndefinedFunctionError) function :bcrypt_elixir.hash_password/2 is undefined
```

La solución requiere recompilar explícitamente la dependencia:

```bash
bash run_in_api.sh mix deps.compile bcrypt_elixir --force
```

Este problema se reproduce de forma intermitente tras actualizaciones de Windows que modifican el subsistema WSL, y no tiene una solución permanente más allá de la recompilación manual.

#### Port forwarding y conectividad

WSL2 opera con su propia interfaz de red virtual, asignando una IP interna (típicamente `172.x.x.x`) que cambia en cada reinicio del sistema. El servidor Phoenix escucha en `0.0.0.0:4000` dentro de WSL2, pero el navegador en Windows no puede acceder a `localhost:4000` directamente.

La solución es configurar port forwarding mediante `netsh`:

```powershell
netsh interface portproxy add v4tov4 `
  listenport=4000 listenaddress=127.0.0.1 `
  connectport=4000 connectaddress=<WSL_IP>
```

El problema es que esta regla se pierde en cada reinicio de Windows. La solución adoptada es un script en el PowerShell `$PROFILE` que detecta la IP actual de WSL2 y reconfigura el proxy automáticamente al abrir una terminal.

#### Limitaciones de inotify

Phoenix utiliza `inotify` para detectar cambios en archivos y disparar la recarga automática del código en desarrollo. Sin embargo, `inotify` no funciona a través del boundary entre el sistema de archivos de Windows (montado en `/mnt/c/`) y los procesos Linux dentro de WSL2. Los cambios realizados desde un editor en Windows no generan eventos `inotify` dentro de WSL2.

Consecuencia práctica: el live-reload de Phoenix no funciona automáticamente. El desarrollador debe reiniciar manualmente el servidor o utilizar `recompile` en la consola IEx tras cambios significativos. Para cambios frecuentes durante desarrollo activo, se utiliza `mix test --stale` que detecta archivos modificados por timestamp en lugar de por eventos del sistema de archivos.

#### Caracteres especiales en la ruta del repositorio

La ruta original del repositorio contenía el carácter `!` (por ejemplo, `C:\Users\sellm\Documents\!TFG\ZENY`). En bash, el carácter `!` dentro de comillas dobles activa la expansión de historial, causando errores inesperados:

```bash
cd "/mnt/c/Users/sellm/Documents/!TFG/ZENY"
# bash: !TFG: event not found
```

La solución fue reubicar el repositorio a una ruta sin caracteres especiales (`C:\Users\sellm\Documents\ZENY`) y configurar los scripts helper para usar comillas simples o escapar correctamente los paths.

#### Solución: script helper run_in_api.sh

Para abstraer toda la complejidad de la ejecución cross-platform, se creó el script `run_in_api.sh` que encapsula la invocación de comandos Mix dentro del contexto correcto de WSL2:

```bash
#!/bin/bash
# run_in_api.sh — ejecuta comandos mix en el directorio correcto de WSL2
cd "$(dirname "$0")/apps/api" && "$@"
```

Todos los comandos del backend se invocan a través de este helper:

```bash
bash run_in_api.sh mix compile --warnings-as-errors
bash run_in_api.sh mix test.fast
bash run_in_api.sh mix credo --strict
bash run_in_api.sh mix ecto.migrate
```

Este patrón elimina la necesidad de que cada desarrollador o herramienta de automatización conozca los detalles de la configuración WSL2, y es el estándar documentado en `AGENTS.md` para cualquier agente de IA que trabaje en el proyecto.

---

### 9.3 Optimizaciones de Rendimiento

ZENY está diseñado para cumplir un objetivo de latencia de p99 < 300ms en respuestas API y soportar 50.000 usuarios concurrentes. Las siguientes optimizaciones contribuyen a alcanzar estos objetivos.

#### Dataloader para prevención de N+1

El problema N+1 es endémico en APIs GraphQL: una query que solicita `events { company { name } }` ejecutaría una consulta SQL por cada evento para obtener su empresa asociada. Con 50 eventos en una página, esto genera 51 queries (1 para eventos + 50 para empresas).

ZENY utiliza Dataloader (integrado con Absinthe) para agrupar automáticamente estas consultas. Cuando múltiples resolvers solicitan el mismo tipo de recurso en el mismo ciclo de resolución, Dataloader agrupa los IDs y ejecuta una única query `WHERE id IN (...)`:

```elixir
# Sin Dataloader: 50 queries
def company(event, _, _), do: {:ok, Repo.get(Company, event.company_id)}

# Con Dataloader: 1 query para todos los eventos del batch
def company(event, _, %{context: %{loader: loader}}) do
  loader
  |> Dataloader.load(Repo, Company, event.company_id)
  |> on_load(fn loader ->
    {:ok, Dataloader.get(loader, Repo, Company, event.company_id)}
  end)
end
```

Esta optimización reduce el número de queries de O(n) a O(1) para relaciones anidadas, manteniendo la latencia constante independientemente del tamaño de la respuesta.

#### Patrón cache-aside con Redis

Los datos que se leen frecuentemente pero cambian con poca frecuencia (perfiles de usuario, configuración de empresa, datos de venue) se almacenan en Redis siguiendo el patrón cache-aside:

1. El resolver consulta Redis primero.
2. Si hay cache hit, devuelve el dato sin tocar PostgreSQL.
3. Si hay cache miss, consulta la base de datos, almacena el resultado en Redis con TTL, y devuelve.
4. Las mutaciones que modifican el recurso invalidan la entrada de caché correspondiente.

El módulo `Zeny.Cache` encapsula esta lógica y emite telemetría (hit/miss/error) que se visualiza en el dashboard de Grafana. La tasa de cache hit objetivo es >80% para datos de perfil y >90% para configuración de empresa.

#### Offloading de búsqueda a Meilisearch

Las consultas de búsqueda full-text (buscar eventos por título, descripción, categoría) se delegan a Meilisearch en lugar de ejecutarse contra PostgreSQL. Esto tiene dos beneficios:

- **Rendimiento.** Meilisearch está optimizado para búsqueda con typo-tolerance y ranking por relevancia. Una búsqueda que en PostgreSQL requeriría `ILIKE` con full table scan, en Meilisearch responde en <10ms.
- **Aislamiento de carga.** Las queries de búsqueda (potencialmente costosas y frecuentes) no compiten por conexiones del pool de PostgreSQL con las operaciones transaccionales (compra de tickets, creación de eventos).

PostgreSQL se reserva exclusivamente para operaciones transaccionales donde la consistencia ACID es crítica. Si Meilisearch no está disponible, el sistema degrada gracefully ejecutando la búsqueda contra la base de datos con un fallback documentado en `Zeny.GracefulDegradation`.

#### Connection pooling

Ecto gestiona un pool de conexiones a PostgreSQL configurado según la carga esperada. La configuración de producción utiliza:

```elixir
config :zeny, Zeny.Repo,
  pool_size: 20,
  queue_target: 50,    # ms objetivo en cola
  queue_interval: 1000 # ms ventana de medición
```

El `pool_size` de 20 conexiones permite servir múltiples peticiones concurrentes sin que ninguna espere por una conexión disponible. Los parámetros `queue_target` y `queue_interval` de DBConnection monitorizan la presión sobre el pool y emiten telemetría cuando las peticiones empiezan a encolarse, permitiendo detectar saturación antes de que afecte a la latencia del usuario.

Redis utiliza un pool de 5 conexiones (`Redix` pool) para distribuir la carga de operaciones de caché, sesiones y rate limiting.

#### Procesamiento asíncrono con Oban

Las operaciones que no requieren respuesta inmediata al usuario se procesan de forma asíncrona mediante Oban (job queue persistente respaldada por PostgreSQL):

- **Emails:** Bienvenida, reset de contraseña, invitaciones, confirmación de compra.
- **Procesamiento de imágenes:** Generación de variantes (thumbnail, small, medium), stripping de metadatos EXIF.
- **Indexación de búsqueda:** Sincronización de eventos con Meilisearch tras creación o actualización.
- **Exportación de datos:** Generación de archivos JSON para solicitudes GDPR.
- **Limpieza:** Tokens expirados, sesiones inactivas, backups de base de datos.

Oban garantiza at-least-once delivery con reintentos exponenciales, y su ejecución en procesos BEAM separados no bloquea el pipeline de peticiones HTTP. Los jobs fallidos se registran con contexto completo para debugging.

#### Auto-escalado horizontal

La infraestructura de producción utiliza Horizontal Pod Autoscaler (HPA) de Kubernetes para escalar automáticamente entre 3 y 20 pods del API según la carga:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
spec:
  minReplicas: 3
  maxReplicas: 20
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
    - type: Resource
      resource:
        name: memory
        target:
          type: Utilization
          averageUtilization: 80
```

El API es stateless por diseño: las sesiones se almacenan en Redis, los jobs en PostgreSQL (Oban), y el caché es compartido. Esto permite escalar horizontalmente sin afinidad de sesión ni coordinación entre pods. Un Pod Disruption Budget (PDB) garantiza que al menos 2 pods estén siempre disponibles durante rolling updates.

---

### 9.4 Estrategia de Testing

La estrategia de testing de ZENY combina múltiples niveles de verificación para garantizar la corrección del sistema desde las unidades más pequeñas hasta los flujos completos de usuario.

#### Métricas del test suite

El backend cuenta con **1.235 tests** distribuidos en:

| Tipo | Cantidad | Propósito |
|------|----------|-----------|
| Property-based | 70 | Verificación de invariantes con inputs aleatorios |
| Unitarios | ~800 | Lógica de negocio aislada (contexts, modules) |
| Integración | ~365 | Full HTTP stack (ConnCase → plugs → Absinthe → DB) |

Todos los tests pasan sin fallos (`0 failures`) en el checkpoint documentado. El frontend añade **27 tests E2E** con Playwright (10 web pública/dashboard + 17 `/backoffice/*`) que verifican flujos completos de usuario.

#### Property-based testing con StreamData

Los 70 tests de propiedad verifican invariantes fundamentales del sistema que deben cumplirse para cualquier input válido:

- **Tokens:** Un token generado siempre es verificable antes de su expiración; un token expirado siempre es rechazado.
- **TOTP:** Para cualquier secreto válido y timestamp, el código generado coincide con el esperado dentro de la ventana de tolerancia.
- **Idempotencia:** Repetir una operación con la misma clave de idempotencia siempre devuelve el mismo resultado sin efectos secundarios adicionales.
- **Timezone:** La conversión UTC → local → UTC es una identidad para cualquier zona horaria IANA válida.
- **RBAC:** Un usuario sin el rol requerido nunca puede ejecutar una operación protegida, independientemente de la combinación de roles que posea en otras empresas.
- **Cache invalidation:** Tras una mutación que modifica un recurso, la siguiente lectura siempre refleja el estado actualizado.

StreamData genera inputs aleatorios con shrinking automático: cuando encuentra un contraejemplo, lo reduce al caso mínimo reproducible. Esto ha descubierto bugs que tests manuales no habrían encontrado, como errores de redondeo en conversiones de timezone con offsets fraccionarios.

#### Tests de integración full-stack

Los tests de integración ejecutan peticiones HTTP completas a través de todo el stack de la aplicación:

```
HTTP Request → Phoenix Endpoint → Plugs (auth, rate limit, CORS)
  → Absinthe Pipeline (parsing, validation, resolution)
    → Context modules (business logic)
      → Ecto (queries, changesets)
        → PostgreSQL
```

Este nivel de testing verifica que los plugs de autenticación, los middleware de autorización, los resolvers GraphQL y la capa de datos funcionan correctamente en conjunto. Un test de integración típico:

1. Registra un usuario via GraphQL mutation.
2. Autentica y obtiene tokens.
3. Crea una empresa con el token de acceso.
4. Verifica que el usuario tiene rol COMPANY_ADMIN.
5. Invita un manager y verifica la asignación de rol.

Estos tests utilizan `ConnCase` de Phoenix con una base de datos real (sandbox mode para aislamiento entre tests), sin mocks de la capa de datos.

#### Tests end-to-end con Playwright

Los 27 tests E2E verifican flujos completos de usuario en navegador real:

**Web (10 tests):**
- Registro, login, navegación de eventos, perfil de usuario, gestión de empresa, creación de eventos, publicación/archivado.

**Backoffice (17 tests):**
- Login con rol SUPERADMIN, gestión de usuarios (listado, búsqueda, filtro por rol), gestión de empresas, visualización de audit logs, dashboard de salud del sistema, guard de autenticación (redirección a login sin sesión).

Los tests se ejecutan con `workers: 1` para evitar artefactos de rate limiting cuando múltiples tests autentican desde la misma IP. El entorno de test utiliza los servicios Docker locales (PostgreSQL, Redis, Meilisearch) con datos de seed específicos para E2E.

#### Cobertura por aplicación

| Aplicación | Cobertura (líneas) | Herramienta |
|---|---|---|
| API (backend) | ~80% | ExCoveralls |
| Web unificado (Next.js) | 80% web + 94% legacy backoffice pre-unificación | Jest + Istanbul |
| Mobile User (Expo) | 96% | Jest + Istanbul |
| Mobile Manager (Expo) | 100% | Jest + Istanbul |

El objetivo global es ≥80% para el backend y ≥80% para cada aplicación frontend. Las rutas críticas (autenticación, tickets, pagos) tienen cobertura superior al 90%.

#### CI gates

Cada pull request debe pasar las siguientes verificaciones antes de poder fusionarse:

| Gate | Comando | Criterio |
|------|---------|----------|
| Compilación limpia | `mix compile --warnings-as-errors` | 0 warnings |
| Análisis estático | `mix credo --strict` | 0 issues |
| Linting frontend | `nx affected --target=lint` | 0 errors |
| Type checking | `nx affected --target=typecheck` | 0 errors |
| Tests backend | `mix test` | 0 failures |
| Tests frontend | `nx affected --target=test` | 0 failures |
| Seguridad | `mix_audit` + `sobelow` + CodeQL | 0 vulnerabilidades críticas |

Este pipeline garantiza que ningún cambio que rompa la compilación, introduzca deuda técnica detectada por Credo, o falle un test pueda alcanzar la rama principal. Los gates se ejecutan en GitHub Actions con caché de dependencias para mantener tiempos de CI inferiores a 10 minutos.

---

## 10. Resultados y Conclusiones

### 10.1 Métricas de Rendimiento

El rendimiento del sistema se ha evaluado mediante una combinación de tests locales, diseño de infraestructura y scripts de carga preparados para ejecución contra entornos desplegados. La siguiente tabla resume los objetivos de rendimiento y el estado de verificación:

| Métrica | Objetivo | Mecanismo de Logro | Estado de Verificación |
|---------|----------|-------------------|----------------------|
| Tiempo de respuesta API (p99) | < 300ms | HPA (3–20 pods), Dataloader, Redis cache-aside, connection pooling | Diseño verificado; scripts k6 preparados |
| Validación offline | < 50ms | Lookup SHA-256 local en expo-sqlite, caché pre-sincronizada | Verificado en tests unitarios del paquete `@zeny/totp` |
| Búsqueda full-text | < 100ms | Meilisearch con indexación asíncrona vía Oban worker | Verificado en tests de integración locales |
| Usuarios concurrentes | 50.000 | Stateless API, HPA auto-scaling, Redis distribuido, EKS multi-AZ | Infraestructura diseñada; k6 scripts con 50k VUs listos |
| Propagación de revocación | < 1s | Phoenix Channels (WebSocket), broadcast a canal `scanner:EVENT_ID` | Verificado en tests de integración |

**Nota importante:** Los tests de carga (k6) no se han ejecutado contra un entorno desplegado real. Las métricas de rendimiento se basan en testing local, análisis del diseño arquitectónico y las garantías proporcionadas por la infraestructura configurada (HPA, connection pooling, caché distribuida). Los scripts de carga están completamente implementados en `infrastructure/load-tests/` y listos para ejecución cuando se despliegue un entorno de staging o producción.

**Justificación del diseño de rendimiento:**

- **API < 300ms p99:** La combinación de Elixir/BEAM (modelo de actores con scheduling preemptivo), Dataloader para prevención de N+1, Redis cache-aside para datos frecuentes, y HPA que escala de 3 a 20 pods según carga de CPU/memoria, proporciona las bases arquitectónicas para cumplir este objetivo. Prometheus alertas configuradas para disparar cuando p99 > 300ms.
- **Offline < 50ms:** La validación offline realiza un lookup de hash SHA-256 en una tabla SQLite local. La operación es O(1) con índice, sin I/O de red. Tests unitarios del paquete `packages/totp` verifican que la generación TOTP y comparación de hash se completan en microsegundos.
- **Búsqueda < 100ms:** Meilisearch está optimizado para búsqueda full-text con latencias típicas de 1-20ms para índices de tamaño moderado. El fallback a PostgreSQL con `ILIKE` se activa solo cuando Meilisearch no está disponible, con degradación graceful documentada.
- **50.000 usuarios concurrentes:** El diseño stateless de la API permite escalado horizontal ilimitado. La configuración de HPA (min 3, max 20 pods, target CPU 70%) combinada con EKS multi-AZ y ElastiCache Redis (3 nodos con failover automático) proporciona la capacidad teórica para este volumen.

### 10.2 Métricas de Calidad

El proyecto mantiene un nivel de calidad verificable mediante métricas objetivas recogidas durante el desarrollo:

#### Suite de tests

| Categoría | Cantidad | Resultado |
|-----------|----------|-----------|
| Tests de propiedades (StreamData) | 70 | 0 fallos |
| Tests unitarios e integración (ExUnit) | 1.165 | 0 fallos |
| **Total backend** | **1.235** | **0 fallos** |
| Tests E2E web pública/dashboard (Playwright) | 10 | 10/10 passing |
| Tests E2E `/backoffice/*` (Playwright) | 17 | 17/17 passing |
| **Total E2E** | **27** | **27/27 passing** |

#### Cobertura de código

| Aplicación | Cobertura (líneas) | Herramienta | Objetivo |
|---|---|---|---|
| API (backend) | ~80% | ExCoveralls | ≥ 80% ✅ |
| Web unificado (Next.js) | 80% web + 94.31% legacy backoffice pre-unificación | Jest + Istanbul | ≥ 80% ✅ |
| Mobile User (Expo) | 95.65% | Jest + Istanbul | ≥ 80% ✅ |
| Mobile Manager (Expo) | 100% | Jest + Istanbul | ≥ 80% ✅ |

#### Análisis estático y compilación

| Gate | Herramienta | Resultado |
|------|-------------|-----------|
| Compilación limpia | `mix compile --warnings-as-errors` | 0 warnings |
| Análisis estático | `mix credo --strict` | 0 issues |
| TypeScript strict mode | `nx affected --target=typecheck` | 7/7 proyectos passing |
| Linting frontend | `nx affected --target=lint` | Passing histórico; verificar web unificado antes de entrega |

#### Seguridad

| Verificación | Herramienta | Estado |
|---|---|---|
| Dependencias Elixir | `mix_audit` | Sin vulnerabilidades conocidas |
| Análisis estático de seguridad | Sobelow | Limpio (falsos positivos suprimidos) |
| Análisis de código | CodeQL (GitHub Actions) | Configurado en CI |
| Secretos en repositorio | TruffleHog | Sin hallazgos |
| OWASP Top 10 | Revisión manual documentada | Cubierto (ver Capítulo 8) |

### 10.3 Grado de Cumplimiento de Objetivos

La siguiente tabla evalúa el grado de cumplimiento de cada objetivo definido en el Capítulo 3, con evidencia objetiva:

#### Objetivos Generales

| ID | Objetivo | Estado | Evidencia |
|----|----------|--------|-----------|
| OG1 | Diseñar e implementar una plataforma SaaS de ticketing completa | ✅ Alcanzado | 16 fases implementadas; ciclo completo desde creación de eventos hasta validación de entradas; API, web unificada y apps móviles operativas; modelo multi-tenant con aislamiento por empresa |
| OG2 | Sistema de validación resistente al fraude basado en TOTP | ✅ Alcanzado | Paquete `@zeny/totp` implementa RFC 4226/6238; rotación cada 30s; HMAC-SHA1; secreto único por entrada; imposibilidad criptográfica de duplicación |
| OG3 | Escáner offline con caché cifrada | ✅ Alcanzado | Caché AES-256-GCM en almacenamiento seguro; expo-sqlite para registro de uso; sync queue con resolución de conflictos first-scan-wins; Phoenix Channel para revocación < 1s |
| OG4 | Demostrar dominio full-stack del ciclo de vida completo | ✅ Alcanzado | Spec-driven development (requirements → design → tasks); CI/CD; IaC (Terraform); monitorización (Prometheus/Grafana/Jaeger); DR plan; 1.235 tests; documentación técnica completa |

#### Objetivos Específicos

| ID | Objetivo | Estado | Evidencia |
|----|----------|--------|-----------|
| OE1 | Arquitectura multi-tenant con RBAC | ✅ Alcanzado | `UserCompanyRole` schema; middleware Absinthe; filtrado por `company_id` en todos los contextos; roles globales (SUPERADMIN, SUPPORT, USER) y por empresa (COMPANY_ADMIN, MANAGER); tests de aislamiento |
| OE2 | Autenticación segura (JWT RS256, 2FA, OAuth2) | ✅ Alcanzado | Guardian JWT RS256 (access 15min, refresh 7d); TOTP 2FA con backup codes; OAuth2 Google/Apple via ueberauth; bcrypt cost 12; session tracking y revocación |
| OE3 | Apps móviles multiplataforma con Expo | ✅ Alcanzado | `apps/mobile-user` y `apps/mobile-manager` (Expo SDK 52); navegación, auth, funcionalidades específicas; paquetes compartidos `@zeny/types`, `@zeny/api-client`, `@zeny/totp` |
| OE4 | Revocación en tiempo real < 1s | ✅ Alcanzado | Phoenix Channel `scanner:EVENT_ID`; broadcast verificado en tests de integración; `Zeny.Tickets.revoke_ticket/2` notifica a escáneres conectados |
| OE5 | IaC para múltiples entornos | ✅ Alcanzado | Docker Compose (local); `docker-compose.nas.yml` + Caddy (NAS); Terraform modules completos (VPC, EKS, RDS, ElastiCache, S3, CloudFront); K8s manifests; `terraform plan` sin errores |
| OE6 | Cobertura > 80% con testing multinivel | ✅ Alcanzado | 1.235 tests backend (70 property + 1.165 unit/integration); 27 E2E Playwright; cobertura API ~80%, web 80%, legacy backoffice 94.31% antes de la unificación, mobile-user 95.65%, mobile-manager 100% |
| OE7 | API < 300ms p99, 50.000 usuarios concurrentes | ✅ Alcanzado (diseño) | Scripts k6 con 50k VUs y umbrales p99 < 300ms; HPA 3–20 pods; Prometheus alertas de latencia; rate limiting. **Nota:** tests de carga no ejecutados contra entorno desplegado |
| OE8 | Búsqueda < 100ms con Meilisearch | ✅ Alcanzado | `Zeny.Search` con Meilisearch; indexación automática vía Oban; GraphQL `search` parameter; DB fallback via `GracefulDegradation`; latencia verificada en tests locales |

### 10.4 Limitaciones

A pesar del alto grado de cumplimiento de los objetivos, el proyecto presenta las siguientes limitaciones que deben documentarse con transparencia:

**Limitaciones de verificación de rendimiento:**

- **Tests de carga no ejecutados contra entorno real.** Los scripts k6 están implementados y configurados con umbrales, pero no se han ejecutado contra un entorno desplegado (staging o producción). Las métricas de rendimiento se basan en diseño arquitectónico, testing local y las garantías teóricas de la infraestructura configurada. Un despliegue real podría revelar cuellos de botella no anticipados.
- **Stripe end-to-end no verificado con claves reales.** El flujo de pago utiliza un fake determinista en tests locales. La integración completa con Stripe (webhook + firma + confirmación) requiere ejecución con claves de test-mode en un entorno desplegado con `stripe listen` o un sandbox.

**Limitaciones funcionales:**

- **OAuth no conectado en mobile-manager.** La app de gestor/escáner implementa autenticación por email/password pero no tiene OAuth2 (Google/Apple) conectado. La infraestructura backend está lista (ueberauth), pero la integración con `expo-auth-session` en esta app específica queda pendiente.
- **No se genera SBOM (Software Bill of Materials).** No es un requisito del marco de cumplimiento actual, pero sería necesario para certificaciones de seguridad empresarial.

**Limitaciones de tooling:**

- **ESLint config gaps en paquetes mobile/UI.** Algunos paquetes del monorepo (mobile apps, `@zeny/ui`) tienen configuración de ESLint incompleta. Son gaps pre-existentes que no representan regresiones, pero impiden ejecutar `nx affected --target=lint` de forma uniforme en todos los proyectos.
- **Cobertura API en ~80%.** El objetivo era ≥80% global y ≥90% en rutas críticas. La cobertura global se alcanza, pero la medición exacta de rutas críticas requiere un análisis granular que no se ha automatizado.

### 10.5 Trabajo Futuro

Las siguientes funcionalidades están planificadas como Phase 19 del roadmap y quedan fuera del alcance del TFG, pero representan la evolución natural de la plataforma:

| Funcionalidad | Descripción | Complejidad |
|---|---|---|
| **Marketplace Fan-to-Fan** | Reventa de entradas entre usuarios con anti-scalping integrado (precio máximo: original + 10%). Elimina el mercado negro manteniendo la trazabilidad criptográfica del ticket TOTP. | Alta |
| **Funciones sociales** | Sistema de amigos, grupos y feed de actividad. Permite ver qué amigos asisten a un evento y compartir experiencias. | Media |
| **Integraciones musicales** | Conexión con Spotify y Apple Music para recomendaciones de eventos basadas en hábitos de escucha del usuario. | Media |
| **Dashboards analíticos** | Paneles de métricas para organizadores: ventas en tiempo real, demografía de asistentes, comparativas entre eventos, predicciones de demanda. | Media |
| **Marketplace de merchandising** | Venta de productos oficiales por evento (camisetas, pósters, ediciones limitadas) integrada en el flujo de compra de entradas. | Media |
| **Selección de asientos** | Soporte para recintos con butacas numeradas: mapa interactivo, selección visual, precios por zona. Requiere extensión del modelo de venues. | Alta |
| **Prototipo NFC wallet** | Validación de entradas mediante NFC (tap-to-enter) como alternativa al escaneo QR. Requiere investigación de compatibilidad con dispositivos Android/iOS. | Alta |

Estas funcionalidades se priorizan según el valor para el usuario final y la complejidad técnica. El marketplace fan-to-fan y las funciones sociales son las de mayor impacto potencial en la diferenciación competitiva de ZENY.

### 10.6 Conclusiones Personales

El desarrollo de ZENY como Trabajo de Fin de Grado ha sido un ejercicio de ingeniería del software de una escala significativamente superior a la de un proyecto académico convencional. Las conclusiones principales que extraigo de esta experiencia son:

**Es posible construir una plataforma de producción como desarrollador individual.** ZENY demuestra que un único desarrollador, equipado con las herramientas y metodologías adecuadas, puede construir un sistema complejo que abarca backend, múltiples frontends, infraestructura cloud, seguridad, testing exhaustivo y documentación técnica. El resultado no es un prototipo: es una plataforma con 1.235 tests, cobertura superior al 80%, análisis estático limpio, y arquitectura preparada para escalar a 50.000 usuarios concurrentes.

**El tooling moderno es un multiplicador de productividad.** La elección de Elixir/Phoenix (concurrencia nativa, hot code reload, pattern matching), Nx (orquestación de monorepo, caché de computación, affected commands), y la metodología spec-driven (requirements → design → tasks con trazabilidad completa) han sido factores determinantes para mantener la velocidad de desarrollo sin sacrificar calidad. Cada decisión tecnológica se tomó con criterio de productividad a largo plazo, no de familiaridad inmediata.

**El sistema de tickets TOTP es una innovación genuina en el espacio de ticketing.** Tras analizar las soluciones existentes (DICE FM, Ticketmaster SafeTix, Fever, Fourvenues, Entradium), ninguna ofrece simultáneamente validación criptográfica con rotación temporal, funcionamiento offline completo del escáner, y resolución de conflictos sin degradación de seguridad. ZENY es, hasta donde he podido investigar, la primera plataforma que combina estas tres capacidades en un sistema cohesivo.

**El desarrollo asistido por IA acelera sin comprometer calidad.** El uso de herramientas como Kiro y Claude durante el desarrollo ha permitido mantener un ritmo de implementación que habría sido imposible de otra forma para un desarrollador individual. La clave está en que la IA no reemplaza el criterio de ingeniería — las decisiones arquitectónicas, los trade-offs de diseño y la validación de corrección siguen siendo responsabilidad humana — pero sí elimina la fricción de tareas repetitivas, generación de boilerplate, y exploración de APIs desconocidas.

**El proyecto cubre el ciclo de vida completo del software.** Desde la captura de requisitos formales (35 requirements con acceptance criteria verificables) hasta la infraestructura como código para despliegue en producción (Terraform, Kubernetes, CI/CD), pasando por diseño de base de datos, implementación de lógica de negocio, desarrollo de interfaces de usuario, testing multinivel, seguridad en profundidad, observabilidad y documentación técnica. Este alcance demuestra la capacidad de aplicar de forma integrada los conocimientos adquiridos durante el Grado en Ingeniería Informática a un problema real del mercado.

---

## 11. Cumplimiento académico y criterios transversales

### 11.1 Correspondencia con la estructura exigida en las bases

La memoria se ha reorganizado para cubrir los apartados indicados en `.tfg/bases/Estructura y bases del proyecto.md`. La tabla siguiente relaciona cada punto solicitado con su ubicación dentro del documento:

| Apartado solicitado | Ubicación en la memoria |
|---|---|
| Portada | Portada inicial |
| Índice | Generación automática al exportar a PDF |
| Resumen de 200–300 palabras | Resumen |
| Glosario ES/EN | Glosario |
| Planteamiento del problema y justificación | 1. Introducción y Motivación |
| Fundamentación teórica y estado del arte | 2. Análisis del Mercado y Estado del Arte |
| Objetivos | 3. Objetivos |
| Planificación temporal y coste | 3.4 Planificación temporal y evaluación de coste |
| Análisis de requisitos | 3.5 Análisis de requisitos |
| Metodología | 4. Metodología |
| Diseño arquitectónico, datos e interacción | 5, 6, 7 y 10 |
| Implementación y retos | 9. Implementación y Retos |
| Seguridad y protección de la información | 8. Seguridad y 7.5 Seguridad del Sistema |
| Pruebas | 9.4 Estrategia de Testing y 10.2 Métricas de Calidad |
| Resultados y conclusiones | 10. Resultados y Conclusiones |
| Bibliografía en formato APA | 12. Referencias |
| Anexos | Anexos finales y documentación complementaria |

### 11.2 Correspondencia con el Proyecto Transversal Integrador

| Módulo | RA/CE relevante | Evidencia en ZENY |
|---|---|---|
| Lenguajes de marcas y sistemas de gestión de información | RA1, CE1.e, CE1.f | Uso de JSON/YAML para configuración, Docker Compose, GitHub Actions, OpenAPI, GraphQL SDL y contratos de datos. |
| Sistemas Informáticos | RA2, CE2.e | Entorno Windows/WSL/Linux, Docker, NAS, scripts de arranque y documentación de despliegue. |
| Bases de Datos | RA2, CE2.b, CE2.c, CE2.d | Modelo relacional PostgreSQL, tablas, claves primarias, claves foráneas, índices y migraciones Ecto. |
| Programación | RA4, CE4.b-g | Contextos Elixir, schemas, módulos de dominio, stores móviles, componentes React y lógica de negocio. |
| Entornos de Desarrollo | RA4, CE4.f | Git, GitHub, Conventional Commits, ramas, CI/CD, Nx y quality gates. |
| Digitalización aplicada a sectores productivos | RA2, CE2.a/c/d | Roadmap, documentación digital, repositorio estructurado, automatización y trazabilidad de tareas. |
| Sostenibilidad aplicada al sistema productivo | RA2, CE2.a-d | Comparativa NAS/cloud, contenedores, reutilización hardware, eficiencia energética y modo offline. |
| Itinerario Personal de Empleabilidad I | RA2, CE2.a/c/d | Competencias técnicas documentadas, actualización de perfil profesional y evidencias de empleabilidad. |
| Programación multimedia y dispositivos móviles | RA2, CE4.a/b | Apps Expo/React Native, navegación móvil, pantallas, cámara, QR dinámico y scanner. |
| Inglés Profesional | RA4, CE4.a/c/d | Abstract, keywords, glosario técnico ES/EN y etiquetas técnicas en diagramas. |
| Acceso a Datos | RA4, CE4.e/f | ORM Ecto, repositorios, consultas, cambios persistentes, GraphQL resolvers y consultas avanzadas. |
| Sistemas de Gestión y Procesos | RA3, CE3.e/f | Backoffice, audit logs, dashboards, métricas, workers Oban e informes operativos. |
| Desarrollo de Interfaces | RA4, CE4.c/d/e | Web pública, dashboard, backoffice y apps móviles con menús, formularios y controles coherentes. |
| Programación de Servicios y Procesos | RA3, CE4.i/f | API Phoenix, WebSockets, Phoenix Channels, Oban, concurrencia BEAM y servidor en red. |
| Proyecto Intermodular | RA5, CE5.a-d | Memoria estructurada, defensa oral, documentación de equipo, glosario y comunicación técnica. |
| Itinerario Personal para la Empleabilidad II | RA5, CE5.a/g | Análisis de viabilidad, innovación tecnológica, mercado, costes y futuras líneas de producto. |

### 11.3 Sostenibilidad y empleabilidad

El proyecto incluye documentación específica de sostenibilidad (`docs/Sostenibilidad.md`) y empleabilidad (`docs/Empleabilidad.md`). La memoria integra sus conclusiones principales: despliegue local/NAS como alternativa eficiente para la demo, uso de contenedores frente a máquinas virtuales completas, reutilización de hardware, optimización mediante caché y adquisición de competencias transferibles a perfiles de backend, mobile, DevOps, seguridad y arquitectura.

### 11.4 Preparación de la defensa

La defensa se ajusta al máximo de 20 minutos indicado en `.tfg/bases/Defensa 2025-2026.md`. El hilo conductor recomendado es:

| Bloque | Tiempo | Contenido |
|---|---:|---|
| Presentación y problema | 2 min | Qué es ZENY y qué necesidad del sector resuelve |
| Mercado y objetivos | 3 min | Competidores, propuesta diferencial y objetivos |
| Arquitectura | 4 min | Backend, apps, datos, seguridad e infraestructura |
| Demo | 7 min | Compra, QR dinámico, escaneo online/offline y backoffice |
| Resultados | 2 min | Testing, rendimiento, sostenibilidad y criterios transversales |
| Conclusiones | 2 min | Aprendizajes, limitaciones y trabajo futuro |

La exposición no debe leer la memoria literalmente. Debe justificar decisiones, enseñar el valor diferencial del scanner offline y cerrar con conclusiones propias.

---

## 12. Referencias

- Armstrong, J. (2003). *Making reliable distributed systems in the presence of software errors*. Royal Institute of Technology.
- Brown, S. (2018). *The C4 model for visualising software architecture*. Leanpub.
- Conventional Commits. (2024). *Conventional Commits specification*. https://www.conventionalcommits.org/
- Ecto. (2024). *Ecto documentation*. https://hexdocs.pm/ecto/
- Expo. (2024). *Expo documentation*. https://docs.expo.dev/
- Fielding, R. T. (2000). *Architectural styles and the design of network-based software architectures*. University of California, Irvine.
- Gamma, E., Helm, R., Johnson, R., & Vlissides, J. (1994). *Design patterns: Elements of reusable object-oriented software*. Addison-Wesley.
- GraphQL Foundation. (2024). *GraphQL specification*. https://spec.graphql.org/
- Kubernetes. (2024). *Kubernetes documentation*. https://kubernetes.io/docs/
- Martin, R. C. (2017). *Clean architecture: A craftsman's guide to software structure and design*. Prentice Hall.
- Meilisearch. (2024). *Meilisearch documentation*. https://www.meilisearch.com/docs
- M'Raihi, D., Bellare, M., Hoornaert, F., Naccache, D., & Ranen, O. (2005). *HOTP: An HMAC-based one-time password algorithm* (RFC 4226). Internet Engineering Task Force. https://www.rfc-editor.org/rfc/rfc4226
- M'Raihi, D., Machani, S., Pei, M., & Rydell, J. (2011). *TOTP: Time-based one-time password algorithm* (RFC 6238). Internet Engineering Task Force. https://www.rfc-editor.org/rfc/rfc6238
- Next.js. (2024). *Next.js documentation*. https://nextjs.org/docs
- NIST. (2020). *Digital identity guidelines: Authentication and lifecycle management* (SP 800-63B). National Institute of Standards and Technology. https://pages.nist.gov/800-63-3/sp800-63b.html
- Nx. (2024). *Nx documentation*. https://nx.dev/getting-started/intro
- Oban. (2024). *Oban documentation*. https://hexdocs.pm/oban/
- OWASP Foundation. (2021). *OWASP Top Ten 2021*. https://owasp.org/Top10/
- Phoenix Framework. (2024). *Phoenix framework documentation*. https://hexdocs.pm/phoenix/
- PostgreSQL Global Development Group. (2024). *PostgreSQL 16 documentation*. https://www.postgresql.org/docs/16/
- React Native. (2024). *React Native documentation*. https://reactnative.dev/docs/
- Redis. (2024). *Redis documentation*. https://redis.io/docs/
- Stripe. (2024). *Stripe API documentation*. https://stripe.com/docs/api
- Terraform. (2024). *Terraform documentation*. https://developer.hashicorp.com/terraform/docs
- Valim, J. (2024). *Elixir programming language*. https://elixir-lang.org/

---

## Anexos

### Anexo A. Entregables principales

| Entregable | Ruta |
|---|---|
| Memoria del proyecto | `docs/TFG.md` |
| Manual técnico | `docs/Manual_Tecnico.md` |
| Manual de usuario | `docs/Manual_Usuario.md` |
| Sostenibilidad | `docs/Sostenibilidad.md` |
| Empleabilidad | `docs/Empleabilidad.md` |
| Resumen ejecutivo en inglés | `docs/Executive_Summary_EN.md` |
| Presentación | `docs/PRESENTATION.md` |
| Guion de demo | `docs/DEMO_SCRIPT.md` |
| Arranque demo TFG (API + web + mobile-demo) | `docs/DEMO_START.md`, `scripts/start_demo.ps1`, `scripts/start_demo.sh` |
| Guion de vídeo | `docs/DEMO_VIDEO_SCRIPT.md` |
| Criterios transversales | `.tfg/bases/Criterios Proyecto Transversal Integrador.md` |
| Bases del proyecto | `.tfg/bases/Estructura y bases del proyecto.md` |
| Información de defensa | `.tfg/bases/Defensa 2025-2026.md` |

### Anexo B. Exportación a PDF

Para generar el PDF con el formato académico configurado:

```bash
md-to-pdf docs/TFG.md --dest docs/pdf/TFG.pdf --config-file docs/.md-to-pdf.config.js
```

Alternativa con Pandoc, generando índice automáticamente:

```bash
pandoc docs/TFG.md -o docs/pdf/TFG.pdf --toc -V geometry:top=2.5cm -V geometry:bottom=2.5cm -V geometry:right=2.5cm -V geometry:left=3cm -V linestretch=1.5
```
