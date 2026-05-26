# ZENY: plataforma SaaS de ticketing para eventos en vivo con validación antifraude y escáner offline

**Trabajo Fin de Grado / Proyecto Intermodular**
**Ciclo Formativo:** Desarrollo de Aplicaciones Multiplataforma
**Centro:** CES Lope de Vega
**Curso:** 2025-2026
**Autores:** Jonathan Martinez Pullana y Manuel Cerezo Galisteo
**Tutor:** Jose Antonio Agredano Parra
**Fecha de defensa:** 1 y 2 de junio de 2026

---

## Nota de formato para exportación a PDF

Este documento está redactado en Markdown para ser exportado manualmente a PDF. Para ajustarlo a las bases del proyecto, la exportación final debe aplicar las siguientes reglas:

- Formato de página: DIN-A4.
- Fuente: Arial 11 pt.
- Interlineado: 1,5.
- Márgenes: superior, inferior y derecho 2,5 cm; izquierdo 3 cm.
- Alineación: texto justificado.
- Numeración: páginas numeradas en el pie de página.
- Índice: generado automáticamente por el editor o conversor utilizado.
- Citas y referencias: estilo APA 7. edición.
- Anexos: máximo 10 páginas en la memoria principal; el resto de recursos pueden entregarse como documentos independientes dentro de `.tfg`.

---

## Declaración de originalidad y autoría

El presente proyecto ha sido concebido como una solución original para resolver problemas reales del sector de ticketing de eventos en vivo: duplicación de entradas, validación deficiente en entornos sin conectividad, fragmentación entre plataformas web y móviles, y falta de trazabilidad operativa. La memoria no pretende ser un repositorio de código; para eso ya está el proyecto, con su historia y sus decisiones técnicas. Los fragmentos técnicos se describen de forma conceptual, con diagramas, tablas, decisiones de arquitectura y referencias a componentes, evitando reproducir código fuente completo. El código se mantiene en el repositorio del proyecto y la memoria resume el razonamiento técnico, los resultados obtenidos, las dificultades encontradas y las decisiones adoptadas.

---

## Resumen

ZENY es una plataforma SaaS de ticketing para eventos en vivo que integra venta de entradas, gestión multi-tenant de compañías organizadoras, clientes web y móviles, backoffice administrativo y validación antifraude mediante códigos QR dinámicos basados en TOTP. El proyecto responde a problemas habituales del sector: duplicación de QR estáticos, dependencia de conectividad en la puerta del recinto y falta de trazabilidad sobre cada intento de acceso.

El núcleo del sistema es un backend Elixir/Phoenix con GraphQL, REST de escáner, webhooks de pago, PostgreSQL, Redis, Meilisearch, Oban y Phoenix Channels. Sobre él se apoyan una web unificada Next.js (público, dashboard y `/backoffice/*` en el puerto 3000), las apps móviles de producto `mobile-user` y `mobile-manager`, y la app `mobile-demo` para la defensa del TFG, que demuestra integración consumer y escáner en una sola experiencia. Cada ticket genera un QR temporal, admite validación online y offline con caché cifrada y registra conflictos con la regla first-scan-wins.

La calidad no se deja a una sensación de confianza: se contrasta con pruebas unitarias, de integración, property-based (StreamData), tests Jest en frontends y 27 pruebas E2E con Playwright sobre la web unificada. El arranque de demo (`scripts/start_demo`) levanta API, web y Expo con datos semilla. La memoria documenta arquitectura, seguridad, metodología spec-driven, criterios transversales del ciclo formativo, limitaciones honestas y resultados alcanzados, con vista a despliegue NAS o cloud.

**Palabras clave:** ticketing, TOTP, QR dinámico, validación offline, Elixir, Phoenix, GraphQL, React Native, pruebas E2E, PostgreSQL, ciberseguridad.

---

## Abstract

ZENY is a SaaS ticketing platform for live events that integrates ticket sales, multi-tenant company management, web and mobile clients, an administrative backoffice and fraud-resistant validation based on dynamic TOTP QR codes. The project addresses static QR duplication, unreliable venue connectivity and insufficient scan traceability.

The core is an Elixir/Phoenix backend with GraphQL, scanner REST, payment webhooks, PostgreSQL, Redis, Meilisearch, Oban and Phoenix Channels. Clients include a unified Next.js web app (public site, dashboard and `/backoffice/*` on port 3000), production-oriented `mobile-user` and `mobile-manager` apps, and a unified `mobile-demo` for academic defence. Each ticket uses a rotating QR, online/offline validation with encrypted cache and first-scan-wins conflict resolution.

Quality is enforced through unit and integration tests, StreamData property tests, Jest on frontends and 27 Playwright E2E tests on the unified web. A `start_demo` script boots API, web and Expo with seed data. This report documents architecture, security, spec-driven methodology, limitations and results, with paths to NAS or cloud deployment.

**Keywords:** ticketing, TOTP, dynamic QR, offline validation, Elixir, Phoenix, GraphQL, React Native, E2E testing, PostgreSQL, cybersecurity.

---

## Glosario bilingüe

| Término en español | Término en inglés | Definición aplicada en ZENY |
|---|---|---|
| SaaS | Software as a Service | Modelo de software ofrecido como servicio web multiusuario y multiempresa. |
| Ticketing | Ticketing | Gestión de venta, emisión y validación de entradas para eventos. |
| Código QR dinámico | Dynamic QR code | QR cuyo contenido cambia periódicamente, evitando reutilización fraudulenta. |
| TOTP | Time-based One-Time Password | Algoritmo de contraseñas temporales basado en tiempo definido en RFC 6238. |
| HOTP | HMAC-based One-Time Password | Base criptográfica de TOTP definida en RFC 4226. |
| HMAC | Hash-based Message Authentication Code | Código de autenticación calculado con una clave secreta y una función hash. |
| AES-256-GCM | AES-256-GCM authenticated encryption | Cifrado simétrico autenticado usado para proteger la caché offline del escáner. |
| Backend | Backend | Servidor principal que ejecuta reglas de negocio, persistencia, seguridad y API. |
| GraphQL | GraphQL | Lenguaje de consulta para APIs usado como contrato principal entre clientes y backend. |
| REST | REST | Estilo de endpoints HTTP usado en ZENY para escáner y webhooks externos. |
| Phoenix Channels | Phoenix Channels | Capa WebSocket de Phoenix utilizada para revocaciones en tiempo real. |
| ORM | Object-Relational Mapping | Mapeo entre entidades del dominio y tablas de base de datos; en ZENY se usa Ecto. |
| RBAC | Role-Based Access Control | Control de acceso basado en roles globales y roles por compañía. |
| Multi-tenant | Multi-tenant | Arquitectura donde varias compañías usan la misma plataforma con aislamiento lógico. |
| Webhook | Webhook | Notificación HTTP entrante enviada por sistemas externos como pasarelas de pago. |
| Idempotencia | Idempotency | Garantía de que una operación repetida no produce efectos duplicados. |
| Caché offline | Offline cache | Datos descargados previamente para operar sin conexión a internet. |
| Observabilidad | Observability | Capacidad de analizar el estado del sistema mediante logs, métricas y trazas. |
| Pruebas basadas en propiedades | Property-based testing | Estrategia que valida invariantes con datos generados automáticamente. |
| Pruebas E2E | End-to-end testing | Pruebas que recorren flujos completos en navegador (Playwright en ZENY). |
| CI/CD | Continuous Integration / Continuous Deployment | Automatización de build, test y despliegue en GitHub Actions y Nx. |
| Cobertura de código | Code coverage | Porcentaje de líneas ejecutadas por la suite de tests (ExCoveralls, Jest). |
| Despliegue | Deployment | Proceso de llevar la aplicación a un entorno ejecutable local, NAS o cloud. |

---

## Índice

> El índice paginado debe generarse automáticamente al exportar este Markdown a PDF. Esta sección sirve como guía textual de la estructura.

### Correspondencia con la estructura oficial del Proyecto Intermodular (bases §2.2)

| Apartado obligatorio | Capítulo(s) de esta memoria |
|---|---|
| a) Portada | Datos iniciales del documento |
| b) Índice | Esta sección (paginado al exportar) |
| c) Resumen (200-300 palabras) | Resumen y Abstract |
| d) Glosario (max. 2 páginas) | Glosario bilingüe |
| e) Planteamiento y justificación | Capítulos 1 y 2 |
| f) Fundamentación teórica y estado del arte | Capítulo 3 |
| g) Objetivo/s | Capítulo 4 |
| h) Metodología | Capítulo 6 (planificación en cap. 5) |
| i) Resultados | Capítulo 14 (evidencias de pruebas en cap. 13) |
| j) Conclusiones | Capítulo 17 |
| k) Bibliografía APA 7 | Capítulo 18 |
| l) Anexos (max. 10 páginas) | Capítulo 19 |

Los capítulos 5 y 7-12 amplían metodología, arquitectura, implementación y seguridad; no sustituyen los apartados obligatorios, sino que los sustentan.

### Estructura detallada

1. Introducción y descripción del proyecto
2. Planteamiento del problema y justificación
   2.5 Análisis competitivo del sector (2.5.0 perfiles, 2.5.1-2.5.2 tablas)
   2.6 Análisis competitivo ampliado y posicionamiento
   2.7 Cinco innovaciones técnicas de ZENY
3. Fundamentación teórica y estado del arte
   3.12 Síntesis conceptual para defensa
4. Objetivos (OG/OE, trazabilidad fases, tabla requisitos)
   4.4 Matriz de trazabilidad académica y técnica
5. Planificación temporal y costes
6. Metodología de trabajo
   6.5-6.8 Metodología, IA, herramientas
7. Arquitectura general del sistema
   7.6-7.9 Infraestructura, C4, stack, alternativas
   7.10 Arquitectura de demostración TFG (`start_demo`)
8. Backend en profundidad
9. Diseño de base de datos
10. Conexión con aplicaciones web y móviles
   10.10 App móvil de demostración (`mobile-demo`)
   10.11 Web: experiencia de defensa (liquid-glass, i18n, salud API)
   10.12 Flujo de defensa recomendado
11. Seguridad, privacidad y antifraude
   11.10 Consentimiento de cookies (RGPD)
12. Sistema de tickets TOTP y validación offline
13. Pruebas, calidad y verificación
   13.4 Pirámide de pruebas
   13.5 Tests E2E con Playwright
   13.6 Cobertura y verificación por sistema
   13.7 Property-based y dominios críticos
   13.8 CI y quality gates
   13.9-13.12 Plan demo, rendimiento y limitaciones
14. Resultados
   14.8 Métricas de calidad y pruebas
   14.9 Métricas de rendimiento (objetivos vs verificación)
15. Problemas encontrados y soluciones aplicadas
   15.19 Pase visual liquid-glass y rendimiento en dev
   15.20 Estrategia demo frente a apps de producto
16. Sostenibilidad, empleabilidad y criterios transversales
17. Conclusiones
18. Bibliografía
19. Anexos

---

# 1. Introducción y descripción del proyecto

## 1.1 Contexto

La venta y validación de entradas para eventos ha evolucionado desde sistemas físicos impresos hacia plataformas digitales con tickets en formato QR. Este cambió reduce costes operativos, facilita la distribución instantánea y mejora la experiencia de compra. Sin embargo, también introduce riesgos nuevos: capturas de pantalla compartidas, reventa no autorizada, duplicación de códigos, dependencia de conectividad durante la validación y falta de trazabilidad granular sobre los intentos de acceso.

ZENY nace precisamente como respuesta a esa situación. La idea no era hacer una web bonita de venta de entradas y quedarse ahí; el proyecto plantea una plataforma completa donde intervienen varios perfiles: usuarios compradores, gestores de eventos, personal de acceso, administradores de soporte y sistemas externos de pago, correo, búsqueda y observabilidad. Esta variedad de actores exige una arquitectura de software modular, segura y preparada para operar bajo carga.

El proyecto se ha desarrollado como un sistema multiplataforma: backend API, web unificada, app móvil de consumidor, app móvil de gestor/escáner y paquetes compartidos. La decisión de construirlo en un monorepo responde a la necesidad de mantener coherencia entre contratos GraphQL, modelos TypeScript, componentes UI, lógica criptográfica y documentación técnica.

## 1.2 Descripción funcional

ZENY permite que una compañía organizadora cree eventos, configure tipos de entrada, publique el evento en una plataforma pública, venda entradas, emita tickets digitales y valide esos tickets en el recinto. Los usuarios pueden registrarse, buscar eventos, comprar entradas y presentar un QR dinámico desde la web o las apps móviles. Los gestores administran eventos y activan un escáner móvil con validación online y offline. El backoffice integrado en la web (`/backoffice/*`) permite a soporte y administración revisar usuarios, compañías, auditoría y salud del sistema. Para la defensa académica, `mobile-demo` y `start_demo` concentran el flujo completo sobre el mismo backend.

El flujo principal de negocio es el siguiente:

1. Una compañía crea un evento y define tipos de entrada.
2. Un usuario compra una entrada a través de la web o app móvil.
3. El backend reserva stock, genera una orden y confirma el pago.
4. El sistema emite tickets activos con secreto criptográfico individual.
5. La app del usuario genera un QR temporal basado en TOTP.
6. El gestor escanea el QR online o offline.
7. El backend o la caché local verifican el ticket y registran el intento.
8. Si existe conflicto entre escaneos offline, el servidor aplica la regla first-scan-wins.

## 1.3 Diferenciación

La principal diferencia frente a un ticketing convencional es que el QR no es una cadena estática. Un QR estático puede capturarse y reenviarse a otra persona. En ZENY, el QR cambia cada 30 segundos mediante TOTP. Aunque alguien capture la pantalla, el código caduca rápidamente. Además, el escáner no depende exclusivamente del servidor: puede descargar una caché cifrada antes del evento, validar localmente y sincronizar después.

Este diseño combina tres objetivos que normalmente aparecen separados:

- Seguridad antifraude mediante criptografía temporal.
- Funcionamiento offline para recintos con conectividad limitada.
- Trazabilidad completa mediante logs de escaneo y auditoría.

## 1.4 Motivación personal y enfoque del trabajo

La motivación del proyecto no parte solo de construir una aplicación atractiva, sino de resolver un problema técnico completo. Un sistema de ticketing obliga a combinar producto, seguridad, datos, movilidad, despliegue y experiencia de usuario. Esa combinación lo convierte en un buen TFG porque evita quedarse en una única disciplina y exige tomar decisiones reales: qué se valida en backend, que se permite hacer offline, cómo se auditan acciones, cómo se protege un ticket y qué se puede demostrar de forma honesta.

También hay una motivación de aprendizaje muy clara: trabajar con tecnologías modernas sin convertir el proyecto en una simple acumulación de frameworks. ZENY utiliza Elixir/Phoenix, Next.js, Expo, PostgreSQL, Redis, Meilisearch, Docker y Nx, pero el valor no está en nombrarlas. El valor está en explicar por qué se eligieron, qué alternativas se consideraron y qué trade-offs aparecen cuando una plataforma debe funcionar bajo picos de venta o en la puerta de un evento con conectividad irregular.

Finalmente, el proyecto busca ser defendible. Eso significa que cada decisión debe poder justificarse ante un evaluador: el QR dinámico responde al fraude por capturas, el scanner offline responde a la falta de red, GraphQL responde a clientes con necesidades distintas, REST responde a webhooks y scanner, y el monorepo responde a la necesidad de mantener contratos coherentes entre varias aplicaciones.

# 2. Planteamiento del problema y justificación

## 2.1 Necesidad del sector productivo

Los eventos en vivo concentran picos de actividad muy altos en ventanas temporales reducidas. La entrada a un concierto, festival o evento deportivo puede implicar miles de validaciones en pocos minutos. En ese contexto, cualquier fallo de conectividad, lentitud de servidor o duplicación de entradas afecta directamente a la experiencia del usuario y a la seguridad económica del organizador.

Las plataformas existentes suelen resolver una parte del problema, pero no todas simultáneamente. Algunas ofrecen buena experiencia de compra, otras herramientas de gestión para promotores, otras validación mediante apps móviles. Sin embargo, una solución completa debe coordinar venta, pagos, stock, identidad, permisos, escaneo, auditoría, notificaciones y recuperación ante fallos.

## 2.2 Problemas detectados

El proyecto parte de los siguientes problemas concretos:

1. **Duplicación de códigos QR estáticos.** Un QR que no cambia puede compartirse como captura de pantalla. Si el sistema solo invalida el ticket tras el primer uso online, depende de que el escáner llegue al servidor en tiempo real.
2. **Dependencia de conectividad.** Muchos recintos tienen redes saturadas durante la entrada. Si el escáner necesita consultar el servidor para cada validación, el acceso se ralentiza.
3. **Falta de trazabilidad operativa.** Cuando una validación falla, el organizador necesita saber quién intentó escanear, cuándo, desde qué dispositivo y con qué resultado.
4. **Fragmentación de interfaces.** El usuario final, el gestor y el administrador necesitan superficies distintas, pero coherentes en contratos y seguridad.
5. **Riesgos de seguridad.** Autenticación, permisos, pagos, datos personales y escáner requieren separación de credenciales, auditoría y defensa en profundidad.

## 2.3 Justificación técnica

La solución requiere un backend concurrente, robusto y observable. Elixir/Phoenix se ajusta bien al problema por el modelo de procesos ligeros de la BEAM, sus mecanismos de supervisión y la integración nativa de canales WebSocket. GraphQL permite que web y móvil soliciten exactamente los datos necesarios, mientras que REST se reserva para escáner y webhooks, donde la integración externa suele ser más simple y estable.

PostgreSQL proporciona integridad transaccional para compras, stock y tickets. Redis reduce latencia en caché, rate limiting e idempotencia. Meilisearch mejora la búsqueda de eventos sin cargar al motor relacional con consultas textuales intensivas. Oban permite ejecutar trabajos asíncronos con persistencia, reintentos y trazabilidad.

## 2.4 Justificación académica

ZENY cubre competencias del ciclo de Desarrollo de Aplicaciones Multiplataforma: programación backend, acceso a datos, interfaces, aplicaciones móviles, servicios y procesos, despliegue, seguridad, documentación técnica, sostenibilidad y empleabilidad. El proyecto no se limita a una pantalla o prototipo aislado; integra varias capas reales y obliga a resolver problemas de arquitectura, operaciones, testing y experiencia de usuario.

## 2.5 Análisis competitivo del sector

El mercado de ticketing está dominado por plataformas consolidadas que resuelven bien partes del problema, pero no necesariamente todas las necesidades de un organizador pequeño o mediano. El análisis de ZENY no pretende demostrar que las plataformas existentes sean técnicamente deficientes en conjunto; pretende identificar huecos concretos donde una solución académica puede aportar valor: antifraude, validación offline, transparencia operativa, self-hosting y control del dato.

### 2.5.0 Perfiles breves por plataforma

**DICE FM** prioriza experiencia móvil, descubrimiento y control de transferencias en un ecosistema cerrado. Es referencia de producto consumer, pero el organizador no controla arquitectura ni despliegue propio.

**Fever** combina marketplace, marketing y eventos propios con fuerte escala comercial. Resuelve descubrimiento y conversión, no un ciclo técnico auditable de validación offline con caché cifrada.

**Ticketmaster** domina venta masiva y acuerdos con recintos. Demuestra que el problema es real y a escala; ZENY no compite en ese segmento, sino que aprende de sus requisitos de seguridad de acceso.

**Fourvenues** se orienta a ocio nocturno, listas y CRM de locales. Cubre operación comercial del venue, no un núcleo antifraude TOTP con escáner offline documentado.

**Entradium** acerca ticketing online a organizadores pequeños con precios transparentes. Aporta accesibilidad, pero sin API abierta ni scanner offline criptográfico equivalente al de ZENY.

Las tablas siguientes (§2.5.1 y §2.5.2) desarrollan la comparación en dimensiones concretas.

| Plataforma | Fortalezas | Limitaciones observadas desde el enfoque de ZENY |
|---|---|---|
| DICE | Experiencia mobile-first, control de transferencia y enfoque social | Plataforma cerrada, sin orientación self-hosted y con menos flexibilidad para organizadores que necesiten infraestructura propia |
| Fever | Descubrimiento de experiencias, marketing y eventos propios | No es un SaaS neutral para cualquier organizador; la relación con cliente y marca queda muy mediada por la plataforma |
| Ticketmaster | Escala global, acuerdos con recintos y capacidad para grandes ventas | Costes y comisiones percibidas como altas, dependencia de ecosistema cerrado y complejidad para organizadores independientes |
| Fourvenues | Herramientas para ocio nocturno, venues, RRPP y reservas | Enfoque sectorial muy concreto y menor generalidad para conciertos, festivales o eventos culturales |
| Entradium | Sencillez y orientación a eventos locales | Menos foco en antifraude avanzado, scanner offline y arquitectura extensible por API |

ZENY se posiciona como una propuesta distinta: plataforma SaaS de ticketing con control de compañías, web pública, apps móviles, backoffice, scanner offline y validación criptográfica. La diferenciación no consiste en competir en marketing con plataformas consolidadas, sino en demostrar una arquitectura que combina capacidades que suelen aparecer separadas.

| Dimensión | Enfoque ZENY |
|---|---|
| Antifraude | QR dinámico basado en TOTP en lugar de QR estático |
| Operación en puerta | Scanner online/offline con caché cifrada y sincronización posterior |
| Organizaciones | Modelo multi-tenant con roles por compañía |
| Extensibilidad | GraphQL para clientes, REST para scanner/webhooks y adaptadores de pago |
| Despliegue | Desarrollo local reproducible y ruta hacia NAS/cloud |
| Auditoría | Registro de acciones sensibles y scan logs |

Una fuente informal que reforzó la elección del stack fue una conversación pública en Hacker News donde un empleado de DICE explicaba que usaban Elixir para ticketing y descubrimiento de eventos, que el tráfico de ventas podía llegar en ráfagas y que Elixir había resultado un punto intermedio interesante entre rendimiento y productividad, usando también Absinthe, React y Kubernetes (bluehatbrit, 2022). Esta referencia no se usa como evidencia científica, pero sí como señal industrial: en ticketing real existen cargas de ráfaga y equipos que han considerado la BEAM adecuada para ese patrón.

### 2.5.1 Tabla comparativa de funcionalidades (seis dimensiones)

La siguiente tabla resume seis dimensiones estratégicas frente a competidores habituales. Los símbolos indican si la capacidad está presente de forma clara en el producto comercial analizado, no si existe algún equivalente parcial no documentado.

| Plataforma | Anti-fraude | Validación offline | Multi-tenant | Precios abiertos / self-hosted | Escáner móvil | API / integraciones |
|---|---|---|---|---|---|---|
| **ZENY** | TOTP dinámico (30 s), revocación por Channels | Caché AES-256-GCM, objetivo &lt;50 ms local | Aislamiento por `company_id` y RBAC | Sin vendor lock-in; ruta NAS/local | App manager + demo unificada | GraphQL, REST scanner, webhooks |
| **DICE FM** | Parcial (no transferible, bloqueo capturas) | Requiere conexión | Plataforma cerrada | Comisiones opacas al comprador | Solo app consumidor | Sin API pública |
| **Fever** | Verificación por email | Requiere conexión | Fever controla relación | Comisiones variables | Sin escáner dedicado | Sin API pública |
| **Ticketmaster** | SafeTix / Verified Fan (parcial) | Requiere conexión | Monolito cerrado | Comisiones altas | App con funciones limitadas | API para partners |
| **Fourvenues** | Sin antifraude criptográfico documentado | Requiere conexión | Multi-venue | Precios claros para organizadores | Sin app móvil nativa | Integraciones limitadas |
| **Entradium** | QR estático duplicable | Requiere conexión | Separación básica | Comisiones bajas y transparentes | Sin app nativa | Sin API documentada |

**Lectura técnica:** ZENY es la única fila que combina antifraude temporal, escáner offline con cifrado, multi-tenant completo y contratos abiertos para integración. **Lectura sencilla:** muchas plataformas venden bien entradas, pero pocas explican cómo validar en un recinto sin red ni cómo evitar que una captura de pantalla sirva durante mucho tiempo.

### 2.5.2 Funcionalidades complementarias

| Funcionalidad | ZENY | DICE | Fever | Ticketmaster | Fourvenues | Entradium |
|---|---|---|---|---|---|---|
| Revocación en tiempo real (objetivo &lt;1 s) | Sí (Channels) | No documentado | No | No | No | No |
| App móvil consumidor | Sí (`mobile-user` + demo) | Sí | Sí | Sí | No | No |
| Self-hosted / NAS | Documentado | No | No | No | No | No |
| Código auditable / despliegue propio | Repositorio completo | No | No | No | No | No |
| Resolución conflictos offline | first-scan-wins | No | No | No | No | No |

## 2.6 Análisis competitivo ampliado y posicionamiento

Para justificar ZENY, la verdad es que no basta con afirmar que "hace ticketing". El mercado ya tiene soluciones maduras y con fuerte presencia comercial. El valor académico del proyecto aparece al comparar necesidades concretas: seguridad del ticket, operación en puerta, control de datos, independencia técnica, integración con aplicaciones móviles y capacidad de explicar el sistema completo. Desde esa perspectiva, la comparación no se plantea como una descalificación de plataformas existentes, sino como un análisis de huecos funcionales y arquitectónicos.

DICE representa un enfoque muy orientado a experiencia móvil, descubrimiento de eventos y control de transferencia. Su producto muestra que el ticketing moderno no es solo una transacción económica, sino una relación continua entre usuario, artista, promotor y recinto. La ventaja de DICE está en la experiencia cerrada y en la confianza de su ecosistema; la limitación, desde el punto de vista de ZENY, es que el organizador no controla toda la arquitectura ni puede estudiar, modificar o autoalojar el sistema. Para un TFG, esa opacidad reduce el interés técnico, porque las decisiones internas de validación, sincronización y antifraude no son observables.

Fever destaca por marketplace, recomendación, venta y escalabilidad comercial. Es una plataforma fuerte para descubrimiento y conversión. Sin embargo, el problema que ZENY prioriza no es solamente vender más entradas, sino demostrar un ciclo completo y auditable: emisión, pago, QR dinámico, validación online, validación offline, sincronización y resolución de conflictos. Fever puede resolver parte de estos puntos como producto comercial, pero ZENY los convierte en objeto de estudio y defensa técnica.

Ticketmaster es probablemente el referente más reconocible para venta masiva y operación de grandes eventos. Su fortaleza está en la escala, integraciones con recintos, ticketing reservado, soporte empresarial y experiencia acumulada. ZENY no compite con esa escala; sería una comparación injusta y poco honesta. La comparación válida es otra: Ticketmaster evidencia que el problema es real, que la seguridad del ticket importa y que las plataformas de acceso son sistemas críticos. ZENY toma ese problema y lo reduce a un producto académico completo, con tecnologías modernas y despliegue controlable.

Fourvenues se orienta a ocio nocturno, relaciones con clientes, listas, reservas y gestión comercial. Su valor está cerca del CRM y de la operación de locales. ZENY se diferencia porque pone el peso técnico en ticketing antifraude, scanner, QR dinámico y arquitectura multiplataforma. En un futuro podría integrar funciones de CRM o analítica avanzada, pero para la memoria se mantiene el foco: entradas, acceso, seguridad y trazabilidad.

Entradium y plataformas similares ofrecen una solución más accesible para organizadores pequeños o medianos. Ese enfoque es importante porque acerca la venta online a entidades que no necesitan una infraestructura empresarial compleja. ZENY comparte esa sensibilidad por costes y autonomía, pero añade dos objetivos técnicos: que el organizador pueda operar en modo demo/local/NAS y que el sistema tenga una explicación transparente de datos, seguridad, procesos y limitaciones.

| Criterio | DICE | Fever | Ticketmaster | Fourvenues | Entradium | ZENY |
|---|---|---|---|---|---|---|
| Antifraude visible para el usuario | Alto, integrado en app | Medio/alto según evento | Alto en producto comercial | Variable | Variable | QR dinámico TOTP y auditoría |
| Escáner offline explicado | No transparente | No transparente | Producto cerrado | Depende del servicio | Variable | Caché cifrada, cola y sync documentados |
| Multi-tenant | Sí, producto SaaS | Sí | Sí | Sí | Sí | Sí, modelado en compañías y roles |
| API e integraciones | Cerradas o empresariales | Cerradas | Empresariales | Integraciones comerciales | Limitadas | GraphQL, REST scanner y webhooks |
| App scanner | Sí o integración equivalente | Sí o integración equivalente | Sí | Orientada a operación | Según plan | Mobile-manager con modo scanner |
| Self-hosting | No como norma | No | No | No | No | Ruta local/NAS/cloud documentada |
| Transparencia académica | Baja | Baja | Baja | Baja | Baja | Alta: specs, memoria, código y decisiones |

El posicionamiento más honesto de ZENY es el de una solución académica demo-ready, no el de una plataforma comercial certificada. Esto es importante porque evita sobreactuar el resultado. La memoria no afirma que ZENY tenga acuerdos con recintos, SLA empresarial, soporte legal completo o certificación de pasarelas de pago. Afirma que implementa y documenta un núcleo técnico coherente que permite defender decisiones de arquitectura, seguridad, persistencia y experiencia multiplataforma.

La diferenciación se resume en cinco ideas. Primera, el ticket no se representa como un QR estático que puede imprimirse o reenviarse sin control; se representa como un payload temporal basado en TOTP. Segunda, el scanner no depende exclusivamente de internet, porque puede trabajar con caché cifrada y sincronizar posteriormente. Tercera, el sistema entiende el fraude como un problema de ciclo de vida, no como un único algoritmo: hay auditoría, revocación, logs, idempotencia y resolución de conflictos. Cuarta, el modelo multi-tenant permite que varias compañías organicen eventos sin mezclar datos. Quinta, la arquitectura se puede estudiar y desplegar en entornos controlados, lo que aumenta su valor académico.

En términos sencillos, ZENY intenta responder a una pregunta: ¿qué tendría que construir un equipo pequeño para entender de verdad cómo funciona una plataforma de ticketing moderna? La respuesta no es una landing page ni una tabla de eventos. La respuesta incluye seguridad, datos, pagos, móviles, scanner, observabilidad, documentación y una defensa honesta de lo que está listo y lo que queda para producción real.

## 2.7 Cinco innovaciones técnicas de ZENY

Las tablas competitivas resumen diferencias; esta sección las agrupa en cinco innovaciones que, combinadas, no aparecen juntas en las plataformas analizadas. El detalle de implementación está en los capítulos 8, 11 y 12.

### 2.7.1 Tickets TOTP con rotación cada 30 segundos

Cada entrada usa un secreto único y un QR que cambia periódicamente (RFC 6238). Una captura de pantalla caduca en segundos; el secreto no debe abandonar el dispositivo del comprador legítimo. Frente a bloqueos de captura sin criptografía (DICE) o rotación dependiente de red (SafeTix), ZENY prioriza verificación temporal local o en servidor con la misma regla.

### 2.7.2 Validación offline con caché cifrada AES-256-GCM

El escáner descarga hashes o secretos necesarios antes del evento, valida en menos de 50 ms sin red y sincroniza después con regla first-scan-wins. La caché en reposo usa cifrado autenticado y almacenamiento seguro del dispositivo. Ningún competidor analizado documenta un equivalente con las mismas garantías.

### 2.7.3 Anti-especulación y ciclo de vida del ticket

El fraude se trata como ciclo de vida: estados, scan logs, revocación por Channels, idempotencia en pagos. La reventa futura (Fase 19) contempla tope de **precio original sin margen de especulación**, no reventa lucrativa. La revocación en tiempo real reduce ventanas de abuso cuando hay conectividad.

### 2.7.4 Arquitectura multi-tenant SaaS

Varias compañías comparten plataforma con aislamiento por `company_id`, RBAC global (SUPERADMIN, SUPPORT) y roles por empresa (COMPANY_ADMIN, MANAGER). Las consultas de dominio filtran por tenant en backend, no solo en la interfaz.

### 2.7.5 Código auditable y despliegue controlable

El repositorio completo (API, web, móviles, infra) permite demo local, NAS o cloud sin vendor lock-in obligatorio. Docker Compose, scripts `start_demo` y documentación en `.kiro` facilitan reproducibilidad académica y operativa para organizadores que quieran soberanía del dato.

# 3. Fundamentación teórica y estado del arte

## 3.1 Ticketing digital

El ticketing digital sustituye el soporte físico por un identificador verificable mediante aplicaciones o dispositivos de control. Sus ventajas son claras: distribución inmediata, posibilidad de reemisión, integración con pagos online, analítica y reducción de fraude asociado a falsificaciones físicas. No obstante, un ticket digital mal diseñado puede ser incluso más fácil de copiar que una entrada impresa si se basa en un QR estático sin protección adicional.

Las plataformas comerciales como Ticketmaster, Fever, DICE o soluciones locales de gestión de eventos han avanzado en experiencia de compra y control de acceso. Algunas incorporan códigos dinámicos o mecanismos de transferencia controlada, pero no siempre ofrecen un modelo abierto, autoalojable, con escáner offline cifrado y trazabilidad completa. Esta observación justifica investigar un diseño propio que combine prácticas conocidas con una arquitectura académica verificable.

## 3.2 Códigos OTP y TOTP

El algoritmo HOTP fue definido por la IETF como una contraseña de un solo uso basada en HMAC y contador (M'Raihi et al., 2005). TOTP extiende esa idea sustituyendo el contador por una ventana temporal, normalmente de 30 segundos (M'Raihi et al., 2011). Esta familia de algoritmos se usa ampliamente en autenticación de dos factores porque permite generar códigos verificables sin transmitir el secreto compartido.

En ZENY, TOTP se adapta a tickets. El usuario no introduce manualmente un código; la app genera un QR con un payload que incluye el identificador del ticket y el código temporal. El escáner comprueba si ese código coincide con el esperado para la ventana actual. La seguridad depende de que el secreto permanezca protegido y de que el código tenga vida corta.

## 3.3 APIs GraphQL

GraphQL define un lenguaje de consulta y un runtime para APIs donde el cliente especifica los campos que necesita (GraphQL Foundation, s. f.). Esto reduce el over-fetching y permite evolucionar contratos sin crear numerosos endpoints REST versionados. Para un sistema con web, mobile-user, mobile-manager y backoffice, esta flexibilidad es relevante: cada superficie consume datos distintos del mismo dominio.

El riesgo de GraphQL es permitir consultas demasiado profundas o costosas. Por ello, ZENY incluye límites de profundidad y complejidad. Esta decisión responde a recomendaciones de seguridad habituales para APIs GraphQL y evita que un cliente malicioso o erróneo degrade el servicio.

## 3.4 Arquitectura backend concurrente

Elixir se ejecuta sobre la máquina virtual BEAM, diseñada originalmente para sistemas de telecomunicaciones con alta disponibilidad. Phoenix aprovecha ese modelo para ofrecer peticiones HTTP concurrentes, canales WebSocket y supervisión de procesos (Phoenix Framework, s. f.). En un sistema de ticketing, esta característica es relevante porque la carga no es constante: hay picos de compra y, sobre todo, picos de validación antes de cada evento.

La arquitectura también incorpora colas de trabajo. No todas las operaciones deben ejecutarse dentro de la petición HTTP. Enviar correos, procesar imágenes, sincronizar búsqueda o responder a webhooks puede delegarse a jobs persistentes con reintentos. Oban se integra con PostgreSQL, lo que simplifica despliegue y observabilidad respecto a introducir un broker adicional.

## 3.5 Offline-first y sincronización

El enfoque offline-first consiste en permitir que una aplicación realice operaciones útiles sin conexión, sincronizando cuando vuelve la red. En ZENY, esta idea se aplica al escáner. El dispositivo descarga una caché cifrada antes del evento, valida localmente durante la entrada y sube los logs pendientes posteriormente. La dificultad es resolver conflictos: si dos escáneres offline validan el mismo ticket, el servidor debe decidir cuál prevalece. La regla adoptada es first-scan-wins: el primer escaneo por timestamp válido queda confirmado y los posteriores se marcan como conflicto.

## 3.6 Sistemas distribuidos aplicados al acceso a eventos

El acceso a un evento en vivo se comporta como un sistema distribuido aunque el usuario lo perciba como una acción sencilla. Existen varios clientes móviles, una API central, una base de datos transaccional, servicios de pago, colas asíncronas, buscador, caché, canales en tiempo real y dispositivos de escaneo que pueden perder conectividad. Por esta razón, el diseño de ZENY se aleja de una aplicación CRUD simple y se aproxima a un sistema de coordinación: cada ticket tiene un estado, cada compra reserva inventario, cada pago puede llegar mediante webhook y cada validación debe quedar registrada.

La arquitectura se basa en consistencia fuerte donde el fraude sería crítico y en consistencia eventual donde la experiencia de usuario tolera retrasos. La compra de una entrada decrementa inventario dentro de una transacción porque vender más entradas de las disponibles sería un error económico directo. En cambio, el envío de un correo de confirmación o la generación de variantes de imagen puede diferirse a un trabajo asíncrono de Oban, ya que no bloquea la validez de la compra. Esta separación entre el núcleo transaccional y las tareas periféricas reduce latencia y mejora resiliencia.

## 3.7 Comparación de enfoques tecnológicos

Durante el diseño se valoraron alternativas habituales para este tipo de plataforma: backend Node.js/Express, backend Java/Spring, API REST pura, API GraphQL, una única app móvil o dos apps diferenciadas. La elección de Elixir/Phoenix responde a la necesidad de manejar concurrencia, canales en tiempo real y procesos supervisados sin introducir una complejidad operacional excesiva. La VM de Erlang permite modelar servicios independientes y tolerantes a fallos, lo que encaja con tickets, escáner, canales, trabajos y observabilidad.

GraphQL se seleccionó como API principal porque las aplicaciones cliente tienen vistas distintas sobre los mismos recursos. La web pública necesita eventos, búsqueda y metadatos; el dashboard de gestor necesita compañías, venues, managers y ventas; el backoffice necesita usuarios, auditoría y filtros administrativos; las apps móviles requieren tickets y estados de sesión. REST sigue presente donde tiene más sentido: webhooks de pago y endpoints del escáner, que son operaciones estrechas, operativas y fáciles de versionar.

En movilidad se eligieron dos aplicaciones Expo: una para consumidores y otra para gestores/escáner. Esta decisión evita mezclar flujos de comprador con flujos operativos de puerta, reduce errores de permisos y permite optimizar la app manager para cámara, caché offline y sincronización. La separación también facilita explicar el sistema en la defensa: hay un canal de compra y consulta, y otro canal de operación de eventos.

## 3.8 Estado del arte en antifraude de tickets

Los sistemas de ticketing tradicionales suelen basarse en códigos QR estáticos. Este modelo es fácil de implementar, pero presenta una debilidad clara: una captura de pantalla puede compartirse sin pérdida de información. La solución adoptada por ZENY consiste en códigos dinámicos basados en TOTP. El QR contiene información temporal que cambia por intervalos, por lo que una imagen antigua deja de ser válida.

El segundo problema es el acceso sin red. Si el escáner depende completamente de la API, un fallo de cobertura puede bloquear la entrada al recinto. La propuesta de ZENY utiliza cachés criptográficas descargadas previamente, almacenamiento cifrado en el dispositivo y una cola de escaneos pendiente de sincronizar. Así se consigue continuidad operativa sin entregar al dispositivo información innecesaria ni credenciales de usuario.

## 3.9 Anti-scalping por diseño

El fraude en ticketing no se limita a copiar códigos. También aparece en la reventa abusiva, la compra masiva por bots y la transferencia opaca de entradas. ZENY no implementa un marketplace fan-to-fan completo en esta entrega, pero su arquitectura prepara varias bases para reducir scalping: identidad de usuario, auditoría, trazabilidad del ticket, revocación, estado de orden, scanner logs y posibilidad de limitar transferencias futuras por política de negocio.

El QR dinámico aporta una barrera técnica contra la copia simple. La auditoría aporta una barrera operativa: permite investigar usos duplicados, dispositivos sospechosos y patrones de acceso. La arquitectura multi-tenant aporta una barrera administrativa: cada organizador puede gestionar sus eventos, managers y políticas dentro de un aislamiento claro. En futuras iteraciones (Fase 19), el marketplace fan-to-fan contemplaría reventa con **tope de precio igual al original de la entrada**, sin margen de especulación, más trazabilidad de cesiones y nuevo secreto TOTP al comprador legítimo.

## 3.10 Arquitectura auto-desplegable y control del dato

Otra diferencia relevante es la posibilidad de operar el sistema con infraestructura propia. Muchas plataformas comerciales obligan al organizador a aceptar una relación cerrada: datos, pagos, comisiones y experiencia de usuario quedan controlados por el proveedor. ZENY se ha diseñado para poder demostrarse en local o NAS y evolucionar hacia cloud, manteniendo la lógica de negocio en componentes conocidos: API, base de datos, caché, buscador, jobs y storage.

Este enfoque no significa que el self-hosting sea siempre mejor. Gestionar infraestructura implica responsabilidad sobre backups, seguridad, actualizaciones y monitorización. Sin embargo, para un TFG aporta valor académico porque permite explicar todas las capas del sistema y no depender de que un servicio externo o SaaS oculto resuelva la parte más interesante del problema.

## 3.11 Relación con el ciclo formativo

El proyecto integra contenidos de desarrollo multiplataforma, programación, bases de datos, interfaces, servicios y procesos, sistemas, digitalización, sostenibilidad y empleabilidad. No se limita a una aplicación visual: incluye diseño de dominio, persistencia relacional, autenticación, autorización, integraciones externas, observabilidad, pruebas, despliegue local y criterios de operación. Por ello funciona como proyecto transversal: obliga a conectar decisiones de producto con decisiones de arquitectura y con evidencias técnicas verificables.

## 3.12 Síntesis conceptual para defensa

Para defender ZENY conviene separar conceptos que suelen confundirse. Un QR no es seguridad por sí mismo; es un soporte de datos. Si el dato que contiene es estático y suficiente para entrar, una captura puede convertirse en copia funcional. La seguridad aparece cuando ese QR se asocia a un secreto, a una ventana temporal, a un estado en servidor y a un registro de uso. Por eso el proyecto habla de QR dinámico y no simplemente de "código QR".

TOTP tampoco es magia. Es una forma de derivar códigos temporales a partir de un secreto compartido y el tiempo. Su utilidad en ZENY es reducir la vida útil de una captura. Si alguien guarda una imagen del QR, esa imagen deja de ser válida cuando cambia la ventana. Esto no elimina todos los ataques, pero sube el coste del fraude y permite combinarlo con controles de backend, scanner y auditoría.

Offline-first no significa que cada dispositivo pueda decidir siempre de forma perfecta. Significa que el sistema acepta que la red puede fallar y diseña una operación limitada para continuar. En ZENY, el scanner offline no reemplaza al servidor; actúa con una caché autorizada y luego sincroniza. Esta distinción es importante: el servidor sigue siendo autoridad final para reconciliar conflictos.

GraphQL no es una moda para sustituir REST en todos los casos. En ZENY se usa donde el cliente necesita componer datos variados: web, dashboard y apps. REST se mantiene donde el contrato debe ser pequeño y estable: scanner y webhooks. Esta combinación demuestra criterio: elegir el protocolo por el problema, no por preferencia ideológica.

El monolito modular tampoco es una arquitectura menor. Un monolito mal organizado puede ser una masa difícil de mantener, pero un monolito modular con contextos claros permite evolucionar rápido, probar reglas y desplegar con menos piezas. Para un TFG, esa opción es más defendible que microservicios prematuros. Los microservicios solo tienen sentido cuando hay razones medibles.

Por último, seguridad y rendimiento no se presentan como apartados separados del producto. Afectan a todas las decisiones: qué datos se meten en el QR, dónde se guarda un token, cómo se indexa una tabla, qué ocurre si falla Redis, cómo se limita una query GraphQL y qué ve el operador cuando se cae la red. Esta visión transversal es uno de los aprendizajes más importantes del proyecto.

La defensa oral puede apoyarse en una analogia sencilla. En una entrada tradicional, el papel y el sello intentan demostrar autenticidad. En ZENY, la autenticidad se reparte entre varios elementos: un ticket registrado, un secreto que no viaja, un código temporal, un scanner autorizado, una base de datos que guarda estado y un log que deja constancia. Si uno de esos elementos se estudia de forma aislada, el sistema parece más simple de lo que es. Si se estudian juntos, aparece la arquitectura real.

También es importante explicar que la innovación del proyecto no consiste en "hacerlo todo desde cero". Un buen proyecto técnico usa estándares y herramientas conocidas cuando conviene: RFC 6238 para TOTP, PostgreSQL para integridad, Phoenix para concurrencia, GraphQL para clientes ricos y Docker para reproducibilidad. La aportación está en seleccionar, integrar y justificar esas piezas en un dominio exigente. Esa es una competencia profesional: saber cuándo reutilizar conocimiento probado y cuándo construir una capa propia.

Esa síntesis ayuda a responder preguntas difíciles del tribunal sin perderse entre nombres de librerías. Si preguntan por seguridad, se responde con capas. Si preguntan por rendimiento, se responde con escenarios y medición. Si preguntan por offline, se responde con caché, límites y reconciliación. Si preguntan por negocio, se responde con posicionamiento académico, costes y alcance real.

En definitiva, el concepto central es coherencia técnica demostrable, no acumulación de funcionalidades.

# 4. Objetivos

## 4.1 Objetivo general

Diseñar, desarrollar y documentar una plataforma multiplataforma de ticketing para eventos en vivo que permita venta, gestión y validación de entradas con mecanismos antifraude, soporte offline para escáner y una arquitectura backend segura, escalable y observable.

## 4.2 Objetivos específicos

1. Construir un backend Phoenix con GraphQL, REST específico, RBAC, auditoría, jobs asíncronos y observabilidad.
2. Modelar una base de datos relacional en PostgreSQL para usuarios, compañías, eventos, tickets, órdenes, tokens de escáner y logs.
3. Implementar autenticación segura con JWT RS256, refresh tokens, OAuth, 2FA y bloqueo de cuenta.
4. Diseñar un sistema de tickets con QR dinámico basado en TOTP y validación online/offline.
5. Crear una web unificada para marketplace, dashboard y backoffice bajo `/backoffice/*`.
6. Desarrollar aplicaciones móviles de producto (`mobile-user`, `mobile-manager`) y una app de demostración unificada (`mobile-demo`) para la defensa.
7. Incorporar búsqueda full-text, caché, rate limiting, idempotencia y degradación controlada.
8. Preparar despliegues local, NAS y referencia cloud mediante Docker, Kubernetes y Terraform.
9. Verificar el sistema con pruebas unitarias, integración, property-based tests, E2E Playwright y cobertura por superficie, con objetivo global ≥80 % en rutas críticas.
10. Elaborar documentación académica y manuales conforme a las bases del Proyecto Intermodular, incluyendo arranque reproducible de demo (`start_demo`).

### 4.2.1 Objetivos generales (OG)

| ID | Objetivo general | Descripción resumida |
|---|---|---|
| OG1 | Plataforma SaaS de ticketing completa | Ciclo venta-gestión-validación multi-tenant |
| OG2 | Validación antifraude con TOTP | QR dinámico RFC 6238, sin duplicación por captura |
| OG3 | Escáner offline con caché cifrada | AES-256-GCM, sync y first-scan-wins |
| OG4 | Dominio full-stack del ciclo de vida | Spec-driven, CI/CD, IaC, pruebas y documentación TFG |

### 4.2.2 Objetivos específicos formales (OE)

| ID | Objetivo específico | Métrica de verificación |
|---|---|---|
| OE1 | Multi-tenant y RBAC | Aislamiento por `company_id`; tests de permisos |
| OE2 | Autenticación segura | JWT RS256 15 min / refresh 7 d, bcrypt ≥12, 2FA, OAuth |
| OE3 | Apps móviles y demo | `mobile-user`, `mobile-manager`, `mobile-demo`; paquetes compartidos |
| OE4 | Revocación &lt;1 s | Phoenix Channel `scanner:EVENT_ID` |
| OE5 | IaC multi-entorno | Docker Compose, NAS, Terraform/K8s referencia |
| OE6 | Calidad y cobertura | ExUnit, StreamData, Jest, Playwright 27; objetivo ≥80 % con informe |
| OE7 | API p99 y concurrencia | HPA, k6 preparado; **no ejecutado** en staging (diseño) |
| OE8 | Búsqueda &lt;100 ms | Meilisearch + fallback PostgreSQL |

## 4.3 Relación entre objetivos y evidencias

| Objetivo | Evidencia en el proyecto |
|---|---|
| Backend Phoenix | `apps/api`, contextos de dominio, resolvers GraphQL, scanner REST, channels |
| Persistencia | Migraciones Ecto, PostgreSQL, tablas de dominio y constraints |
| Seguridad | JWT RS256, bcrypt, 2FA, OAuth, rate limiting, sanitización, auditoría |
| Ticket TOTP | `packages/totp`, generación QR, scanner caché, validación |
| Web unificada | `apps/web`, rutas públicas, dashboard y `/backoffice/*` |
| Móvil consumidor (producto) | `apps/mobile-user`, tickets, QR, compra, perfil |
| Móvil gestor (producto) | `apps/mobile-manager`, eventos, escáner, offline queue |
| Móvil demo (defensa) | `apps/mobile-demo`, flujos consumer + manager según roles |
| Infraestructura | Docker Compose, NAS, Kubernetes, Terraform, `start_demo` |
| Testing | ExUnit, StreamData, Jest (web 105, user 87, manager 42), Playwright 27 E2E |
| Documentación | `.tfg`, bases, manual usuario, `docs/DEMO_START.md`, anexos |

### 4.3.1 Trazabilidad objetivos, fases y estado

| Objetivo | Fases `.kiro` | Evidencia principal | Estado |
|---|---|---|---|
| OG1 / OE1–OE3 | 1–6, 14–16 | API, web `/backoffice/*`, móviles, demo | Completo (demo-ready) |
| OG2 / OE4 | 16 | `packages/totp`, Channels, scan logs | Completo |
| OG3 | 16 | Caché offline, sync, mobile-manager/demo | Completo |
| OG4 | 1–18 | Specs, CI, tests, memoria, `start_demo` | Completo |
| OE5 | 12–14 | Docker, NAS, Terraform | Documentado |
| OE6 | 8, 10, 12, 13 | 1235 tests backend (con Docker), Jest, Playwright 27 | Verificado salvo ExCoveralls pendiente |
| OE7 | 9, 11, 14 | k6 en repo, HPA manifests | Diseño; load test no en prod |
| OE8 | 5 | Meilisearch, workers Oban | Completo en local |

## 4.4 Matriz de trazabilidad académica y técnica

La trazabilidad es fundamental en un TFG técnico porque permite relacionar lo que se prometió con lo que se ha construido y con la evidencia disponible. Sin esta relación, la memoria podría convertirse en una descripción generalista. En ZENY se ha intentado que cada objetivo tenga una correspondencia con una funcionalidad, un conjunto de archivos o una decisión documentada.

| Objetivo específico | Funcionalidad relacionada | Evidencia en proyecto | Limitación o matiz |
|---|---|---|---|
| Gestionar usuarios y sesiones | Registro, login, refresh, 2FA, OAuth y bloqueo de cuenta | Contextos de autenticación, requisitos 1-7 y estado de `CONTEXT.md` | OAuth requiere credenciales y redirect URIs reales por entorno |
| Gestionar empresas y roles | Compañías, invitaciones, roles por compañía y backoffice | `Companies`, `user_company_roles`, RBAC y rutas `/backoffice/*` | La gobernanza empresarial real exigiría términos legales y soporte |
| Crear y publicar eventos | Venues, eventos, visibilidad, búsqueda y marketplace | `Events`, Meilisearch, web pública y apps móviles | La analítica comercial avanzada queda como evolución |
| Comprar tickets | Tipos de entrada, órdenes, stock, Stripe PaymentIntent | Phase 16, `orders`, `ticket_types`, `tickets` | Pagos en modo test/demo; producción exige claves y validación bancaria real |
| Validar entradas | Scanner REST, QR dinámico, scan logs y canales | `POST /api/scanner/verify`, `scan_logs`, `scanner:EVENT_ID` | Las métricas de campo dependen de pruebas en recinto real |
| Trabajar sin conectividad | Caché cifrada, cola local y sync posterior | `packages/totp`, mobile-manager, scanner sync | Offline no recibe revocaciones hasta reconectar |
| Proteger datos | Hash de tokens, cookies httpOnly, sanitización y auditoría | Steering de seguridad, requisitos OWASP y ASVS | Cumplimiento legal final requiere documentos y procesos de empresa |
| Operar el sistema | Health checks, métricas, logs, tracing y runbooks | Prometheus, Grafana, Jaeger, Sentry, `CONTEXT.md` | La operación 24/7 requiere equipo, guardias y SLA |
| Mantener calidad | ExUnit, StreamData, Jest, Playwright, lint, typecheck, CI | Suite documentada en cap. 13; backend requiere Docker para 0 fallos | Cobertura ExCoveralls pendiente de corrida con DB; no inventar porcentajes sin informe |

### 4.4.1 Resumen de requisitos (spec-driven)

Detalle en [`.kiro/specs/core-platform-foundation/requirements.md`](.kiro/specs/core-platform-foundation/requirements.md). Resumen para la memoria:

| Tipo | Requisito | Evidencia en ZENY |
|---|---|---|
| Funcional | Registro, login, refresh, 2FA, OAuth | Contextos auth, resolvers, tests integración |
| Funcional | Empresas, managers, venues, eventos | GraphQL CRUD, RBAC, dashboard |
| Funcional | Compra, tickets, pago | Órdenes, Stripe test, tickets TOTP |
| Funcional | Validación online/offline | REST scanner, caché, Channels |
| Funcional | Backoffice administrativo | `/backoffice/*`, auditoría, salud |
| No funcional | Seguridad | JWT, bcrypt, rate limit, CSP, auditoría |
| No funcional | Rendimiento | Objetivos p99; Dataloader; Meilisearch |
| No funcional | Mantenibilidad | Monorepo Nx, CI, documentación `.kiro` |
| No funcional | Accesibilidad | Labels, contraste, flujos E2E web |

Los requisitos funcionales se agrupan en cinco bloques. El primer bloque es identidad: registro, autenticación, sesiones, 2FA, OAuth y recuperación de cuenta. El segundo bloque es organización: compañías, roles, invitaciones, venues y eventos. El tercero es ticketing: tipos de entrada, órdenes, pago, emisión de tickets y gestión de stock. El cuarto es validación: scanner, QR dinámico, caché offline, sync y revocación. El quinto es administración: backoffice, auditoría, soporte, observabilidad y documentación.

Los requisitos no funcionales son igual de importantes. La seguridad exige autenticación robusta, autorización contextual, no exponer secretos, no almacenar tokens en claro y registrar acciones sensibles. El rendimiento exige evitar N+1, usar caché cuando aporta valor, separar búsqueda de la base transaccional y mantener endpoints de scanner ligeros. La disponibilidad exige degradación controlada: si falla búsqueda, debe existir fallback; si falla email, el pedido no debe quedar corrupto; si falla internet en puerta, el scanner debe poder continuar dentro de los límites de la caché. La mantenibilidad exige contextos claros, monorepo, convenciones y pruebas.

La metodología Spec-Driven Development aporta orden a esta matriz. Primero se definen requisitos; después se diseña la solución; luego se divide en tareas; posteriormente se implementa; finalmente se verifica y se documenta. Esta secuencia evita un defecto habitual en proyectos académicos: construir pantallas atractivas sin demostrar que el dominio está bien modelado. En ZENY, el valor no está solo en que una pantalla muestre un evento, sino en que esa pantalla se apoye en permisos, contratos, datos consistentes y pruebas.

Desde una perspectiva académica, esta matriz también ayuda a defender límites. No todo lo diseñado tiene el mismo grado de madurez comercial. El núcleo de ticketing y scanner se presenta como demo-ready e implementado según el estado del proyecto; integraciones externas como OAuth, push y pasarelas adicionales se describen con su condición de credenciales, sandbox o producción pendiente. Esta diferencia es sana: una memoria rigurosa no debe esconder lo que queda por hacer, sino explicar por qué queda fuera del alcance razonable del TFG.

Explicado de forma sencilla: cada objetivo debe poder contestar tres preguntas. ¿Qué problema resuelve? ¿Dónde se ve en el proyecto? ¿Qué no se puede prometer todavía? Si una funcionalidad no supera esas tres preguntas, no se debe vender como resultado cerrado.

# 5. Planificación temporal y costes

## 5.1 Planificación por fases

La planificación se ha organizado por fases incrementales. Cada fase produce entregables verificables antes de avanzar a la siguiente.

| Fase | Bloque | Entregables |
|---|---|---|
| 1 | Infraestructura base | Monorepo Nx, Docker Compose, Phoenix API, PostgreSQL, Redis |
| 2 | Autenticación | Registro, login, JWT, refresh, reset, 2FA, OAuth, RBAC |
| 3 | Usuarios y compañías | Perfiles, compañías, invitaciones, auditoría |
| 4 | Eventos y recintos | CRUD de venues, eventos, visibilidad, filtros |
| 5 | Búsqueda | Meilisearch, indexacion, fallback a base de datos |
| 6 | Frontend inicial | Web, mobile-user, mobile-manager, backoffice |
| 7 | Procesos en segundo plano | Oban, emails, SMS, webhooks, limpieza |
| 8 | Seguridad | Rate limiting, validación, sanitización, ForceSSL, secrets |
| 9 | Observabilidad | Logs, métricas, tracing, Sentry, Prometheus, Grafana |
| 10 | Testing y documentación | Tests, cobertura, documentación técnica |
| 11 | Producción | Dockerfiles, Kubernetes, Terraform, backups |
| 12 | Hardening | Límites GraphQL, coverage gap, resolvers móviles |
| 13 | Internacionalizacion | Traducciones y estructura i18n |
| 14 | Despliegue demo | NAS, EC2 demo, scripts, seeds |
| 15 | UX final | Web y mobile pulidos |
| 16 | Tickets y escáner | Ticket lifecycle, TOTP, offline caché, channels |
| 17 | Reescritura móvil | Expo SDK, QR, scanner, tests móviles |
| 18 | Demo y TFG | Datos demo, guion, defensa, memoria y manuales |

## 5.2 Cronograma sintetico

```mermaid
gantt
    title Planificación ZENY TFG
    dateFormat  YYYY-MM-DD
    axisFormat  %d/%m
    section Base técnica
    Monorepo e infraestructura      :done, a1, 2026-02-01, 10d
    Backend core                    :done, a2, after a1, 25d
    Seguridad y observabilidad      :done, a3, after a2, 20d
    section Producto
    Web y backoffice                :done, b1, 2026-03-20, 25d
    Apps móviles                    :done, b2, 2026-04-05, 30d
    Tickets y escáner               :done, b3, 2026-04-20, 25d
    section Entrega
    Demo y despliegue               :done, c1, 2026-05-10, 10d
    Documentación TFG               :active, c2, 2026-05-20, 10d
```

## 5.3 Evaluación de costes

Para la defensa se prioriza un despliegue local o NAS. AWS queda documentado como referencia productiva, pero no es necesario asumir costes cloud permanentes para demostrar el TFG.

| Concepto | Opción demo | Opción producción |
|---|---:|---:|
| API + web | Equipo local/NAS | Kubernetes/EKS o EC2 |
| Base de datos | PostgreSQL Docker | RDS PostgreSQL |
| Caché | Redis Docker | ElastiCache Redis |
| Búsqueda | Meilisearch Docker | Meilisearch gestionado o VM |
| Almacenamiento | Volumen local/NAS | S3 + CloudFront |
| Coste estimado demo | 0-15 EUR/mes si se usa hardware propio | No aplica |
| Coste estimado cloud | No necesario para defensa | Variable, documentado para staging/producción |

## 5.4 Desglose de fases reales del proyecto

La planificación se apoyó en una especificación por fases recogida en `.kiro`. Esta forma de trabajo permitió convertir el proyecto en hitos verificables en lugar de una lista informal de tareas. El resultado final agrupa veinte fases, de las cuales las fases 1 a 18 cubren el alcance principal del TFG y las fases 19 y 20 quedan como trabajo posterior u opcional.

| Fase | Area | Resultado incorporado a la memoria |
|---|---|---|
| 1 | Infraestructura base | Monorepo Nx, Docker Compose, Phoenix API, PostgreSQL, Redis, health checks y CI/CD |
| 2 | Autenticación y autorización | Registro, login, JWT RS256, refresh tokens, 2FA, OAuth, RBAC y sesiones |
| 3 | Usuarios y compañías | Perfil, ficheros, exportación de datos, borrado, compañías, managers y auditoría |
| 4 | Eventos y recintos | CRUD de venues y eventos, visibilidad, filtros y esquema GraphQL |
| 5 | Búsqueda | Integración de Meilisearch y búsqueda desde API |
| 6 | Aplicaciones cliente | Web Next.js, apps Expo, paquetes compartidos y accesibilidad |
| 7 | Trabajos en segundo plano | Oban, email, SMS, webhooks, preferencias e imágenes |
| 8 | Seguridad | Rate limiting, anti-scraping, validación, cabeceras, HTTPS, secretos, XSS y CSRF |
| 9 | Observabilidad | Logs estructurados, Sentry, Prometheus, Grafana, trazas y telemetría de caché |
| 10 | Testing y documentación | Unit tests, property tests, integración, E2E, cobertura y docs API |
| 11 | Preparación producción | Backups, escalabilidad, idempotencia, timezones, despliegue y degradación |
| 12 | Deuda técnica | Cobertura API, límites GraphQL, ForceSSL y resolvers móviles |
| 13 | Internacionalizacion | i18n backend, web y mobile en español e inglés |
| 14 | Despliegue | Local, NAS y referencia AWS |
| 15 | Finalizacion frontend | Pulido web, apps móviles y backoffice demo-ready |
| 16 | Ticketing y escáner | Ticket types, compra, TOTP, scanner online/offline y revocación |
| 17 | Demo y presentación | Datos de demo, EAS, Stripe test, QoL, accesibilidad y pruebas finales |
| 18 | Documentación académica | Memoria, manuales, sostenibilidad, empleabilidad y materiales de defensa |

Esta tabla también sirve como trazabilidad académica: cada bloque del documento se apoya en una fase concreta, y cada fase tiene un conjunto de resultados o evidencias. La fase 19 se reserva para funcionalidades futuras fuera de alcance: reventa fan-to-fan a precio original, social gamificado, colaboraciones con streaming/festivales, Artists Marketplace, zonas de recinto, Wallet NFC/pulseras y analítica avanzada (ver §17.4).

## 5.5 Riesgos planificados

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| Fallo de red en puerta | Alta | Muy alto | Escáner offline, caché cifrada y sincronización posterior |
| Doble validación de entrada | Media | Muy alto | Regla first-scan-wins, scan logs y reconciliación servidor |
| Saturación en venta | Media | Alto | Phoenix, Redis, transacciones, idempotencia y colas |
| Error de proveedor de pago | Media | Alto | Webhooks idempotentes y reserva temporal de inventario |
| Fuga de credenciales | Baja | Muy alto | Secret management, tokens hash, cookies httpOnly y no logging de secretos |
| Incompatibilidades Windows/WSL | Alta | Medio | Helper `run_in_api.sh`, documentación y comandos estandarizados |
| Cambios de dependencias | Media | Medio | Nx, typecheck, lint, tests y actualización progresiva |

La planificación no se limitó a fechas. Se identificaron riesgos que afectan directamente a la viabilidad de la demo y del producto real. Esto explica por qué el trabajo de seguridad, pruebas y observabilidad aparece antes de la fase final de ticketing: sin esa base, el escáner sería una funcionalidad llamativa pero frágil.

# 6. Metodología de trabajo

## 6.1 Enfoque general

La metodología ha sido iterativa e incremental. Se ha trabajado por especificaciones: requisitos, diseño, tareas, implementación y verificación. Este enfoque evita construir pantallas sin contrato backend o endpoints sin consumidores reales. Cada módulo se ha documentado y verificado con gates técnicos.

## 6.2 Gestión del código

El repositorio usa un monorepo Nx con commits convencionales (`feat:`, `fix:`, `docs:`, `test:`, `chore:`). Ejemplo: `feat(scanner): add offline cache sync endpoint`. Esta decisión facilita cambios atómicos cuando una funcionalidad afecta a backend, cliente GraphQL, web y móvil. Por ejemplo, una nueva query de GraphQL puede implementarse en Elixir, tiparse en `@zeny/api-client` y consumirse en una pantalla móvil dentro de la misma rama.

## 6.3 Quality gates

La pirámide de pruebas, los 27 tests E2E Playwright, la cobertura por superficie y las limitaciones (sin E2E móvil, load tests pendientes) se documentan en el **capítulo 13**.

Los gates principales son:

- Compilación backend con warnings como errores.
- Credo estricto para Elixir.
- Tests backend unitarios, integración y property-based (StreamData).
- Tests E2E Playwright sobre web unificada y `/backoffice/*`.
- Typecheck TypeScript en paquetes y apps.
- Lint frontend.
- Tests móviles y property-based tests.
- Playwright para flujos web.
- Validación Docker Compose y manifiestos de infraestructura.

## 6.4 Documentación como parte del desarrollo

La documentación no se deja para el final como una traducción superficial del código. El proyecto mantiene `ROADMAP.md`, `CONTEXT.md`, `.kiro/specs`, steering rules y documentación técnica. Para la entrega académica, esta memoria transforma ese conocimiento técnico en una narración evaluable: problema, objetivos, metodología, arquitectura, resultados y conclusiones.

## 6.5 Metodología detallada de ejecución

La metodología real del proyecto combina desarrollo iterativo con especificación previa. No se ha trabajado como una cascada rígida, pero tampoco como una sucesión improvisada de pantallas. Cada bloque importante parte de una pregunta: qué problema resuelve, qué contrato expone, qué datos modifica, qué riesgos introduce y cómo se verifica. Esta forma de trabajo se aproxima a un enfoque *Spec-Driven Development*: primero se describen requisitos y diseño, después se implementa y finalmente se verifica contra criterios concretos.

El ciclo aplicado puede resumirse así:

1. **Exploracion.** Identificar necesidad, contexto y restricciones. Ejemplo: el scanner debe funcionar aunque no haya internet.
2. **Requisito.** Convertir la necesidad en comportamiento verificable. Ejemplo: el scanner debe poder validar contra caché local y sincronizar después.
3. **Diseño.** Definir arquitectura, tablas, endpoints, eventos, estados y riesgos.
4. **Implementación.** Construir el cambió en la capa adecuada: contexto backend, schema GraphQL, REST, cliente web, app móvil o infraestructura.
5. **Verificación.** Ejecutar pruebas, typecheck, lint, validaciones de configuración y revisión manual de flujos.
6. **Documentación.** Actualizar `CONTEXT.md`, `ROADMAP.md`, `.kiro/specs`, manuales o memoria según el impacto.
7. **Cierre.** Registrar limitaciones, decisiones y elementos pendientes para no vender como completo lo que aún depende de credenciales, entorno o pruebas de campo.

Dentro de cada fase de `.kiro`, las tareas sin dependencias mutuas se agrupan en **olas (waves)** para ejecutarlas en paralelo; las dependientes esperan el checkpoint de la tarea previa. Esto reduce tiempo de desarrollo sin romper integridad del sistema.

```mermaid
flowchart LR
  subgraph fase [Fase N]
    W1[Ola 1: tareas paralelas]
    W2[Ola 2: depende de ola 1]
    W3[Ola 3: integración]
  end
  W1 --> W2 --> W3
```

| Fase métodologica | Ejemplo en ZENY | Resultado esperado |
|---|---|---|
| Requisitos | Ticketing, OAuth, webhooks, scanner offline | Criterios de aceptacion claros |
| Diseño | Contextos Phoenix, tablas Ecto, contratos GraphQL/REST | Arquitectura antes de código |
| Construccion | API, web, mobile-user, mobile-manager | Funcionalidad integrada |
| Verificación | Tests, typecheck, compose config, revisión manual | Menos regresiones |
| Documentación | Manual, memoria, README entrega, anexos | Entrega defendible |

La principal ventaja de esta metodología es la trazabilidad. Si una pantalla móvil necesita mostrar tickets, se puede rastrear hacia atrás: operación GraphQL, resolver, contexto de dominio, tabla, permisos, pruebas y documentación. Esto evita que el proyecto sea una suma de piezas inconexas.

## 6.6 Uso responsable de asistencia por IA

Durante el desarrollo se han utilizado herramientas de asistencia para acelerar tareas de documentación, exploracion y refactor. El uso de IA no sustituye la autoría ni la responsabilidad técnica. La regla aplicada es que la dirección del proyecto, las decisiones de arquitectura, la validación de resultados y la selección final de contenidos siguen siendo humanas.

En un TFG esto debe explicarse con honestidad. La asistencia puede ayudar a redactar borradores, encontrar inconsistencias, proponer listas de comprobacion o generar esqueletos, pero no puede validar por si sola que un sistema sea seguro, correcto o desplegable. Por eso la memoria se apoya en fuentes del repositorio (`STACK`, `CONTEXT`, `ROADMAP`, `.kiro`) y en verificaciones locales, no solo en texto generado.

| Uso aceptable | Riesgo | Control aplicado |
|---|---|---|
| Resumir contexto técnico | Alucinación o error | Verificar contra archivos del repositorio |
| Proponer estructura de memoria | Formato incompleto | Comparar con bases oficiales |
| Generar borradores | Falta de originalidad | Reescritura, revisión y selección humana |
| Revisar riesgos | Exceso de generalidad | Conectar cada riesgo con ZENY |
| Sugerir alternativas | Stack incoherente | Mantener decisiones documentadas |

## 6.7 Explicación técnica y sencilla del método

**Explicación técnica.** La metodología usa especificaciones como fuente de verdad. Cada funcionalidad tiene una dependencia entre requisitos, diseño, tareas, implementación y pruebas. El monorepo permite coordinar cambios transversales; los gates detectan errores; y la documentación registra decisiones para que la memoria no dependa de recuerdos sueltos.

**Explicación sencilla.** Antes de construir una pieza, se decide qué debe hacer y cómo se comprobará. Después se implementa, se prueba y se documenta. Así, cuando alguien pregunte por qué existe una tabla, un endpoint o una app móvil separada, la respuesta no es "porque sí", sino porque responde a una necesidad concreta del proyecto.

## 6.8 Herramientas de trabajo y control

Nx es la herramienta que permite tratar ZENY como un monorepo organizado y no como una carpeta grande. Su valor está en el grafo de dependencias: una modificación en un paquete compartido puede afectar a web, mobile-user, mobile-manager o api-client. En lugar de ejecutar siempre todo, Nx permite razonar sobre proyectos afectados y mantener targets de lint, test, typecheck, build o dev por aplicación. Para un TFG con varias superficies, esto ayuda a demostrar disciplina de ingeniería.

Docker Compose se utiliza para reproducir dependencias locales: PostgreSQL, Redis, Meilisearch, Mailhog, Jaeger y servicios auxiliares. Esta decisión reduce la distancia entre "mi ordenador" y un entorno realista. No convierte la demo local en producción, pero evita depender de instalaciones manuales y facilita que el tribunal o un evaluador puedan entender qué servicios necesita el sistema.

GitHub Actions y la estrategia de CI/CD se documentan como control automatizado. En un proyecto real, cada cambio debería pasar por lint, typecheck, tests y verificaciones de seguridad. En el TFG, la memoria recoge esa filosofía aunque la ejecución final concreta dependa del entorno. El objetivo es que la calidad no sea una revisión manual al final, sino una red de controles repetibles.

Playwright se usa para flujos de usuario en web y backoffice. Las pruebas unitarias comprueban funciones y dominios; Playwright comprueba que una persona pueda navegar, autenticarse, ver pantallas y ejecutar flujos relevantes. Es especialmente útil para detectar errores de integración: rutas protegidas, formularios, estados de carga, CORS o cambios visuales que no aparecen en tests de dominio.

StreamData y property-based testing tienen un papel especial. En vez de probar solo un ejemplo concreto, generan múltiples casos y validan propiedades. Esto encaja con TOTP, QR, sincronización, validaciones y estados. Por ejemplo, un código válido debe verificarse dentro de su ventana; un código fuera de ventana debe rechazarse; una cola de scans no debe duplicar elementos sincronizados; una restricción de unicidad debe sostenerse con entradas diversas.

Conventional commits y commits pequeños forman parte de la metodología aunque la memoria no incluya el historial completo. Su utilidad es mantener intención. Un `fix:` comunica corrección, un `feat:` comunica nueva funcionalidad, un `docs:` comunica documentación. En proyectos académicos suele ignorarse esta capa, pero ayuda a reconstruir decisiones y separar cambios de producto, infraestructura y documentación.

Kiro, specs y asistencia IA se emplean como soporte de planificación y revisión. La regla importante es que la IA no sustituye verificación. Puede proponer estructura, detectar incoherencias o ayudar a redactar, pero el repositorio, las pruebas, los documentos fuente y la revisión humana deciden. Esta memoria refleja esa postura: usar herramientas modernas sin abdicar del criterio técnico.

La combinación de estas herramientas responde a una idea sencilla: no basta con que el código exista. Hay que poder arrancarlo, probarlo, entenderlo, modificarlo y defenderlo. Un sistema que solo funciona en la cabeza de quien lo programó no es mantenible. ZENY intenta que el conocimiento quede distribuido entre código, tests, docs, specs y memoria.

# 7. Arquitectura general del sistema

## 7.1 Vista de contexto

```mermaid
C4Context
    title ZENY - Diagrama de contexto
    Person(usuario, "Usuario comprador", "Busca eventos, compra entradas y presenta QR dinámico")
    Person(gestor, "Gestor de eventos", "Gestiona eventos y valida entradas")
    Person(admin, "Administrador soporte", "Supervisa usuarios, empresas y auditoría")
    System(zeny, "ZENY Platform", "Ticketing SaaS con validación antifraude online/offline")
    System_Ext(stripe, "Stripe", "Pagos en modo test/productivo")
    System_Ext(email, "SMTP/Mailhog", "Envío de correos")
    System_Ext(push, "Push notifications", "Avisos móviles")
    Rel(usuario, zeny, "Usa web/app móvil")
    Rel(gestor, zeny, "Usa dashboard y app escáner")
    Rel(admin, zeny, "Usa /backoffice/*")
    Rel(zeny, stripe, "PaymentIntent y webhooks")
    Rel(zeny, email, "Correos transaccionales")
    Rel(zeny, push, "Notificaciones")
```

## 7.2 Vista de contenedores

```mermaid
flowchart TB
    U[Usuario comprador] --> WEB[apps/web<br/>Next.js unificado]
    U --> MU[apps/mobile-user<br/>producto consumidor]
    U --> MD[apps/mobile-demo<br/>demo TFG]
    G[Gestor] --> MM[apps/mobile-manager<br/>producto escáner]
    G --> MD
    G --> WEB
    A[Admin] --> WEB
    WEB --> API[apps/api<br/>Phoenix + Absinthe GraphQL]
    MU --> API
    MM --> API
    MD --> API
    MM <--> CH[Phoenix Channels<br/>scanner:event:id]
    MD <--> CH
    CH <--> API
    API --> DB[(PostgreSQL)]
    API --> REDIS[(Redis)]
    API --> MEILI[(Meilisearch)]
    API --> OBAN[Oban jobs]
    API --> STRIPE[Stripe]
    API --> SMTP[SMTP/Mailhog]
```

## 7.3 Monorepo

El monorepo contiene:

| Carpeta | Responsabilidad |
|---|---|
| `apps/api` | Backend Phoenix, GraphQL, REST, jobs, channels |
| `apps/web` | Web pública, dashboard, backoffice |
| `apps/mobile-user` | App del comprador |
| `apps/mobile-manager` | App del gestor y escáner |
| `apps/mobile-demo` | App móvil unificada para la demo del TFG (consumidor + manager/scanner) |
| `packages/api-client` | Operaciones GraphQL y cliente compartido |
| `packages/totp` | Criptografía TOTP, caché y validación |
| `packages/ui` | Componentes web compartidos |
| `packages/mobile-ui` | Componentes y tokens móviles |
| `infrastructure` | Docker, Kubernetes, Terraform, scripts |
| `.kiro` | Requisitos, diseño, tareas y reglas técnicas |
| `.tfg` | Entrega académica y bases |

## 7.4 Decisiones oficiales de stack

El stack final se documento en `STACK.md` como fuente de verdad para evitar decisiones contradictorias durante la implementación. Las decisiones principales son:

| Capa | Decisión | Justificación |
|---|---|---|
| Monorepo | Nx | Grafo de dependencias, ejecución incremental y paquetes compartidos |
| Backend | Elixir + Phoenix | Concurrencia, tolerancia a fallos y canales en tiempo real |
| API | GraphQL + REST operativo | Flexibilidad para clientes y contratos simples para scanner/webhooks |
| Jobs | Oban | Reintentos, trabajos programados y persistencia en PostgreSQL |
| Web | Next.js App Router unificado | Público, dashboard, cuenta y `/backoffice/*` en una única superficie |
| UI web | Tailwind CSS v4 + `@zeny/ui` | Consistencia visual y reutilización |
| Mobile | Expo + React Native + Expo Router | Entrega rápida iOS/Android y navegación por archivos |
| Scanner | react-native-visión-camera | Rendimiento y mejor comportamiento en condiciones de poca luz |
| Datos | PostgreSQL | Transacciones fuertes para compras, tickets y auditoría |
| Caché | Redis | Rate limits, locks, idempotencia, sesiones y caché de baja latencia |
| Búsqueda | Meilisearch | Búsqueda de eventos rápida y simple de operar |
| Ficheros | S3 compatible | Almacenamiento externo para avatares, logos e imágenes |
| Pagos | Stripe, Redsys, PayPal | Patrón de adaptadores por proveedor |

La arquitectura final también establece una restricción importante: la administración no se despliega como una aplicación separada. El backoffice vive dentro de `apps/web` bajo `/backoffice/*`. Esta consolidación reduce superficie de despliegue, simplifica CI/CD y evita documentar dos frontends Next.js distintos.

## 7.5 Superficies de ejecución

ZENY no es una sola aplicación. El sistema se compone de varias superficies que cooperan:

- API Phoenix en `apps/api`, responsable de dominio, seguridad, persistencia, GraphQL, REST, jobs, canales y métricas.
- Web unificada en `apps/web`, responsable de marketplace público, cuenta de usuario, dashboard de gestor y backoffice administrativo.
- App `mobile-user`, orientada a registro, búsqueda de eventos, compra, visualización de tickets y QR dinámico.
- App `mobile-manager`, orientada a gestión operativa, escaneo, caché offline, sync y revocaciones.
- App `mobile-demo`, superficie unificada para la defensa del TFG; reutiliza contratos del backend y expone flujos de comprador y escáner según roles de compañía.
- Arranque de demostración: `scripts/start_demo.ps1` y `scripts/start_demo.sh` (documentado en `docs/DEMO_START.md`).
- Paquetes compartidos para tipos, API client, UI, configuración y criptografía TOTP.

Esta división permite evolucionar cada experiencia sin duplicar las reglas de negocio. Las reglas viven en el backend; los clientes consumen contratos. En la práctica, esto evita que la validación de una entrada dependa de una pantalla concreta.

## 7.6 Infraestructura de despliegue y operaciones

La infraestructura de ZENY está pensada para separar tres necesidades: desarrollo local reproducible, demostración controlada del TFG y posibilidad de despliegue real. En local se utiliza Docker Compose para levantar dependencias como PostgreSQL, Redis, Meilisearch, Mailhog, Jaeger y servicios de observabilidad. Esta decisión permite que el backend Phoenix trabaje contra servicios equivalentes a los de producción sin exigir que cada desarrollador instale manualmente todos los componentes.

En un despliegue realista, la API y la web se publican detrás de un proxy inverso con TLS. La API conserva el control sobre GraphQL, REST del scanner, webhooks de pago y métricas. La web unificada sirve la parte pública, el dashboard de organizadores y el backoffice bajo `/backoffice/*`. Las aplicaciones móviles se distribuyen como artefactos Expo/EAS y consumen la API mediante HTTPS.

```mermaid
flowchart TB
    User[Usuario web] --> CDN[CDN / Proxy TLS]
    Manager[Gestor / Scanner] --> CDN
    Buyer[App comprador] --> CDN
    Provider[Proveedores externos<br/>Stripe, PayPal, Revolut, Google, Apple] --> CDN

    CDN --> Web[Next.js web unificada]
    CDN --> API[Phoenix API]

    API --> PG[(PostgreSQL)]
    API --> Redis[(Redis)]
    API --> Search[(Meilisearch)]
    API --> Jobs[Oban jobs]
    API --> Storage[(S3 compatible)]
    API --> Metrics[Prometheus / Grafana / Jaeger / Sentry]
    Jobs --> Email[Email / SMS / Push]
```

Los manifiestos de Kubernetes y los módulos Terraform documentan una ruta de escalado: separar réplicas de API, workers y servicios persistentes; gestionar secretos mediante variables o gestor de secretos; y automatizar recursos de red, base de datos y almacenamiento. Para la entrega del TFG esta infraestructura no debe interpretarse como una certificación de producción completa, sino como una preparación técnica coherente. El sistema queda demo-ready en local y preparado para una evolución a producción cuando existan dominios, certificados, claves reales y pruebas de carga ejecutadas en entorno desplegado.

Las variables sensibles no forman parte del código fuente. La configuración esperada incluye claves JWT RS256, secreto de Phoenix, credenciales de base de datos, claves de Stripe u otros proveedores, credenciales OAuth, claves de notificaciones y secretos de webhooks. Esta separación es importante porque una memoria académica puede describir la arquitectura, pero no debe exponer credenciales ni material operativo reutilizable por un atacante.

La operación también contempla procedimientos de recuperación: backups de PostgreSQL, reintentos de jobs con Oban, health checks de dependencias, degradación cuando Redis o Meilisearch fallan, y trazabilidad mediante logs estructurados. En ticketing, la disponibilidad no es solo una métrica técnica; si la puerta de un evento se queda sin red, el escáner debe seguir validando entradas mediante caché cifrada y sincronizar los escaneos cuando vuelva la conectividad.

## 7.7 Vista C4 de componentes API

La arquitectura puede explicarse con el modelo C4: contexto, contenedores y componentes. La vista de contexto describe actores y sistemas externos; la vista de contenedores separa web, API, apps móviles y datos; la vista de componentes baja al interior del backend. Esta última es especialmente importante porque evita presentar Phoenix como una caja negra.

```mermaid
flowchart TB
    Endpoint[Phoenix Endpoint] --> Security[Plugs de seguridad<br/>CORS, CSRF, rate limit, auth]
    Security --> Absinthe[Absinthe Schema<br/>queries y mutations]
    Security --> Rest[REST Controllers<br/>scanner y webhooks]
    Absinthe --> Resolvers[Resolvers por dominio]
    Rest --> Controllers[Controladores operativos]
    Resolvers --> Contexts[Contextos ZENY]
    Controllers --> Contexts
    Contexts --> Repo[Ecto Repo]
    Contexts --> Jobs[Oban Workers]
    Contexts --> Channels[Phoenix Channels]
    Contexts --> External[Adaptadores externos]
    Repo --> Postgres[(PostgreSQL)]
    Jobs --> Postgres
    External --> Stripe[Stripe / pagos]
    External --> Search[Meilisearch]
    External --> Push[Email / SMS / Push]
```

La capa de transporte no contiene el negocio principal. Los resolvers traducen GraphQL a casos de uso, los controladores REST gestionan contratos operativos y los contextos mantienen las reglas de dominio. Esto permite que una regla como "un manager solo puede operar eventos de su compañía" no dependa de si la petición llego desde web, app móvil o scanner.

## 7.8 Justificación tecnológica del stack

La elección de Elixir/Phoenix se justifica por concurrencia, tolerancia a fallos y canales en tiempo real. En ticketing existen dos patrones de carga complicados: ventas con ráfagas repentinas y validación en puerta con muchas operaciones pequeñas en poco tiempo. El modelo de procesos ligeros de la BEAM encaja con conexiones WebSocket, jobs y peticiones concurrentes. La referencia informal de DICE usando Elixir en ticketing reforzó que este patrón no era puramente académico (bluehatbrit, 2022).

Next.js se selecciona para la web porque permite combinar rutas públicas, dashboard y backoffice en una única aplicación. El App Router facilita layouts diferenciados y renderizado adecuado según página. La alternativa de mantener un backoffice separado se descarto en la fase final porque duplicaba autenticación, despliegue, traducciones y estilos.

Expo y React Native permiten desarrollar dos apps móviles multiplataforma sin duplicar toda la lógica de producto. La app de usuario prioriza compra, tickets y QR; la app manager prioriza cámara, scanner, caché offline y sincronización. Separarlas evita que un comprador vea flujos de gestión y que un gestor opere desde una app cargada de funcionalidad irrelevante para puerta.

PostgreSQL es la fuente de verdad porque las compras y validaciones requieren transacciones, constraints, índices y consistencia. Redis se utiliza para caché, rate limiting, locks e idempotencia; no sustituye a PostgreSQL. Meilisearch se usa para búsqueda full-text porque buscar eventos por texto y filtros no debe cargar siempre al motor transaccional. Oban se elige frente a colas Redis como Exq porque se integra con PostgreSQL, reduce infraestructura adicional y mantiene jobs durables junto a la misma base operativa; Exq queda como alternativa razonable si en el futuro interesara compatibilidad con ecosistemas tipo Sidekiq/Resque o una cola Redis dedicada (akira, s. f.).

Nx se justifica por el monorepo. Cuando cambia el esquema GraphQL, pueden verse afectados backend, paquete `api-client`, web y apps móviles. Un grafo de dependencias permite ejecutar tareas afectadas y mantener paquetes compartidos sin publicar versiones internas a un registro externo.

## 7.9 Alternativas tecnologicas descartadas

Una arquitectura no se entiende solo por las herramientas elegidas, sino también por las herramientas descartadas. En ZENY se priorizó una combinación capaz de sostener concurrencia, tiempo real, consistencia transaccional, desarrollo multiplataforma y una defensa académica clara. Las alternativas evaluadas no son peores de forma absoluta; simplemente encajaban peor con las restricciones del proyecto.

Node.js con Express, NestJS o Fastify era una alternativa natural por ecosistema, velocidad de desarrollo y cercania con TypeScript. Habría facilitado compartir lenguaje entre frontend y backend. Sin embargo, el proyecto necesitaba explicar concurrencia, canales en tiempo real, jobs, tolerancia a fallos y dominio transaccional con un enfoque robusto. Phoenix aporta una plataforma integrada para HTTP, WebSockets, supervisión, telemetría y procesos concurrentes. En un ticketing con ráfagas de venta y scanner, esa integración reduce complejidad accidental.

Java con Spring Boot también habría sido una opción muy sólida. Tiene madurez empresarial, seguridad, JPA, observabilidad, integraciones y una comunidad enorme. El motivo para descartarlo no fue falta de capacidad, sino coste de complejidad y expresividad para este TFG. Spring Boot puede ser excelente en equipos grandes, pero para un proyecto individual con varias aplicaciones cliente, el stack Phoenix permitía avanzar más rápido sin renunciar a arquitectura seria. Además, Elixir facilita explicar sistemas concurrentes de una forma muy alineada con el problema.

Go se considero por despliegue simple, rendimiento y concurrencia. Un backend Go podría validar tickets con baja latencia y compilar en binarios pequeños. El coste estaría en construir o seleccionar más piezas: GraphQL, jobs, WebSockets, validaciones, migraciones, telemetría y estructura de dominios. Para servicios concretos futuros, Go sigue siendo una alternativa atractiva; para el núcleo académico completo, Phoenix ofreció más batería incluida.

Rust con Axum o Actix habría aportado seguridad de memoria y rendimiento. En un componente crítico de validación criptográfica sería una opción interesante. Sin embargo, el objetivo principal no era exprimir microsegundos, sino construir una plataforma completa y mantenible. Rust aumenta la curva de implementación, especialmente cuando se combinan dominio, GraphQL, base de datos, jobs, integraciones externas y dos apps móviles. Como evolución futura, un microservicio Rust para validación masiva podría tener sentido si hubiera mediciones que lo justificaran.

En frontend, SvelteKit o Astro podrían haber reducido peso para páginas públicas. Astro sería especialmente válido para contenido estático o marketing. Pero ZENY no es solo una web pública: incluye dashboard, backoffice, autenticación, formularios, estado de compra y consumo de GraphQL. Next.js permite unificar rutas públicas, dashboard y backoffice con un ecosistema amplio, soporte de App Router y despliegue conocido. El coste es mayor complejidad en APIs async, caché y separación server/client components, pero el beneficio compensa para una aplicación operativa.

En movilidad, una alternativa sería desarrollar aplicaciones nativas separadas para Android e iOS. Eso daría control máximo de cámara, almacenamiento seguro y rendimiento. El coste sería duplicar código y elevar mucho el alcance. Expo/React Native permite compartir patrones, acelerar iteración y mantener una experiencia suficiente para demo técnica. Para producción extrema, se podría extraer el scanner a módulos nativos o usar librerías específicas cuando el hardware del recinto lo exigiera.

MongoDB fue descartado como base principal porque el dominio tiene invariantes relacionales fuertes: usuarios, roles por compañía, eventos, tipos de entrada, órdenes, tickets, pagos, scan logs y auditoría. Se necesitan claves foraneas, transacciones, constraints e índices compuestos. PostgreSQL protege reglas que no deben depender solo de código de aplicación. MongoDB podría encajar en catálogos flexibles o almacenamiento documental auxiliar, pero no como fuente de verdad del ticketing.

ClickHouse y TimescaleDB aparecen como opciones futuras, no como sustitutos iniciales. ClickHouse sería útil para analítica pesada sobre millones de eventos, clicks, compras o scans. TimescaleDB encajaría para series temporales: escaneos por minuto, latencias, métricas de infraestructura o asistencia acumulada. En la fase actual, PostgreSQL más Meilisearch cubren la necesidad principal. Introducir un motor analítico antes de tener volumen real sería sobredimensionar.

Para jobs, Exq se valoró como alternativa basada en Redis y compatible conceptualmente con colas tipo Sidekiq/Resque. Oban se eligió porque persiste trabajos en PostgreSQL, evita otra dependencia crítica para durabilidad y se integra bien con Ecto. En ZENY, los jobs afectan a emails, webhooks, expiración de órdenes, limpieza de tokens y tareas operativas; que esos jobs vivan cerca de la base transaccional simplifica la demo y la explicación.

La conclusion arquitectonica es conservadora: el monolito modular Phoenix es correcto para un TFG y para una demo avanzada. Permite separar dominios sin multiplicar despliegues. Los microservicios no se descartan por ideologia; se posponen hasta que existan motivos medibles: equipos independientes, dominios con carga distinta, necesidad de aislamiento operativo o requisitos de latencia imposibles de cumplir dentro del monolito. Cambiar a microservicios sin esos motivos sería arquitectura teatral, no ingeniería.

## 7.10 Arquitectura de demostración TFG (`start_demo`)

La defensa académica exige un stack reproducible en minutos, no un manual de veinte pasos dispersos. Para ello se documentan los scripts `scripts/start_demo.ps1` (Windows) y `scripts/start_demo.sh` (Linux/macOS/WSL), descritos en `docs/DEMO_START.md`. El flujo levanta, en orden: servicios Docker (PostgreSQL, Redis, Meilisearch, Mailhog, observabilidad), migraciones Ecto, seed de demo (`mix seed.demo`), reindexado de búsqueda, servidor Phoenix, desarrollo web (`nx run web:dev` en el puerto 3000) y Expo `mobile-demo` con dev client en LAN.

**Explicación técnica:** no existe servidor backoffice en el puerto 3001. La administración vive en `http://localhost:3000/backoffice`. El despliegue NAS (`scripts/deploy-nas.sh`) construye solo imágenes `zeny-api` y `zeny-web`; el backoffice es routing de la web unificada. El menu `start.ps1` (tecla T) delega en `start_demo` para el guion de defensa.

**Explicación sencilla:** un solo comando prepara “todo el circo” para enseñar compra, ticket, escáner y panel de admin sin montar cinco terminales a mano.

| Servicio | URL local |
|---|---|
| API Phoenix | http://localhost:4000 |
| GraphiQL | http://localhost:4000/graphiql |
| Web (público + dashboard + backoffice) | http://localhost:3000 |
| Backoffice | http://localhost:3000/backoffice |
| Mailhog | http://localhost:8025 |

```mermaid
sequenceDiagram
    participant Dev as Desarrollador
    participant Script as start_demo
    participant Docker as Docker Compose
    participant API as Phoenix API
    participant Web as Next.js web
    participant Expo as mobile-demo

    Dev->>Script: Ejecutar script
    Script->>Docker: up -d
    Script->>API: ecto.migrate + seed.demo + phx.server
    Script->>Web: web:dev :3000
    Script->>Expo: mobile-demo start (LAN)
    Note over Dev,Expo: Cuentas demo impresas al finalizar (ver anexo)
```

Las apps `mobile-user` y `mobile-manager` no se arrancan automáticamente en `start_demo`; son el producto ideal documentado en código y tests Jest. La demo oral prioriza `mobile-demo` por unificar comprador y escáner con los mismos contratos GraphQL y REST que el backend expone en producción de laboratorio.

# 8. Backend en profundidad

## 8.1 Visión general

El backend es el núcleo del proyecto. Expone la lógica de negocio, protege los datos, coordina pagos, genera tickets, válida escaneos, pública eventos en tiempo real y registra auditoría. Se ha construido con Elixir y Phoenix porque el dominio requiere concurrencia, tolerancia a fallos y WebSockets fiables.

La API se divide en contextos de dominio. Esta estructura evita que los resolvers GraphQL contengan reglas de negocio directamente. Los resolvers reciben la petición, validan contexto y delegan a módulos como `Accounts`, `Companies`, `Events`, `Tickets`, `Search`, `Audit`, `Payments` o `Scanner`.

## 8.2 Capas del backend

```mermaid
flowchart TB
    HTTP[Phoenix Endpoint] --> PLUGS[Plugs<br/>CORS, auth, rate limit, idempotency]
    PLUGS --> GQL[Absinthe GraphQL Pipeline]
    PLUGS --> REST[REST Scanner/Webhooks]
    GQL --> RES[Resolvers]
    REST --> CTRL[Controllers]
    RES --> CTX[Contexts]
    CTRL --> CTX
    CTX --> ECTO[Ecto Schemas + Changesets]
    ECTO --> REPO[Repo]
    REPO --> PG[(PostgreSQL)]
    CTX --> REDIS[(Redis)]
    CTX --> JOBS[Oban Workers]
    CTX --> CHANNELS[Phoenix Channels]
    CTX --> SEARCH[Meilisearch]
```

## 8.3 Contextos principales

| Contexto | Responsabilidad |
|---|---|
| `Zeny.Accounts` | Usuarios, perfiles, sesiones, preferencias |
| `Zeny.Auth` | Tokens JWT, OAuth, 2FA, refresh tokens |
| `Zeny.Companies` | Empresas, roles por compañía, invitaciones |
| `Zeny.Events` | Eventos, recintos, visibilidad, publicacion |
| `Zeny.Tickets` | Tipos de entrada, órdenes, tickets, scanner tokens y scan logs |
| `Zeny.Payments` | PaymentIntent, webhooks, adaptadores de pago |
| `Zeny.Search` | Indexacion y búsqueda de eventos |
| `Zeny.Audit` | Registro de acciones relevantes |
| `Zeny.Cache` | Cache distribuida y telemetría |
| `Zeny.GracefulDegradation` | Fallbacks si Redis, búsqueda, email o storage fallan |

## 8.4 API GraphQL

GraphQL es la interfaz principal para web y móviles. Permite que cada cliente solicite datos adaptados a su pantalla. La web pública consulta eventos y detalles; el dashboard consulta compañías, eventos propios y órdenes; el backoffice consulta usuarios, compañías y logs; las apps móviles consultan tickets y datos de scanner.

El esquema GraphQL se organiza por tipos, queries y mutations. Se aplican reglas de seguridad:

- `current_user` se inyecta desde el token de acceso.
- Las mutaciones con alcance de compañía verifican membresía y rol.
- Las queries paginadas usan cursor pagination cuando aplica.
- Se limitan profundidad y complejidad de queries.
- Los errores se devuelven estructurados sin filtrar internals.

## 8.5 REST para escáner y webhooks

Aunque GraphQL es la API primaria, REST se usa donde aporta simplicidad:

| Endpoint | Uso |
|---|---|
| `POST /api/scanner/activate` | Activar dispositivo escáner con token |
| `POST /api/scanner/verify` | Verificar ticket online |
| `POST /api/scanner/sync` | Subir escaneos offline pendientes |
| `GET /api/scanner/cache/refresh` | Descargar delta de caché cifrada |
| Webhooks de pago | Recibir confirmaciones externas firmadas |

Esta separación evita forzar GraphQL para flujos operativos con payloads concretos y requisitos de firma/idempotencia.

## 8.6 Flujo de compra y emisión de ticket

```mermaid
sequenceDiagram
    participant Cliente as Web/App
    participant API as Phoenix API
    participant DB as PostgreSQL
    participant Pago as Stripe
    participant Jobs as Oban

    Cliente->>API: purchaseTickets(eventId, ticketTypeId, qty)
    API->>DB: BEGIN + bloqueo de stock
    API->>DB: crear order pending + tickets reserved
    API->>Pago: crear PaymentIntent
    Pago-->>API: client_secret
    API-->>Cliente: order + clientSecret
    Pago->>API: webhook payment_intent.succeeded
    API->>DB: marcar order paid + tickets active
    API->>Jobs: encolar email confirmación
    API-->>Pago: 200 OK
```

## 8.7 Flujo de validación online

```mermaid
sequenceDiagram
    participant Scanner as App gestor
    participant API as Scanner REST API
    participant Tickets as Zeny.Tickets
    participant DB as PostgreSQL
    participant Channel as Phoenix Channel

    Scanner->>API: POST /api/scanner/verify (payload QR)
    API->>Tickets: validar scanner token
    Tickets->>DB: buscar ticket + evento + estado
    Tickets->>Tickets: verificar TOTP y ventana temporal
    alt Ticket válido
        Tickets->>DB: marcar ticket como used
        Tickets->>DB: registrar scan_log
        Tickets->>Channel: broadcast ticket_used
        API-->>Scanner: VALID
    else Ya usado o inválido
        Tickets->>DB: registrar intento fallido
        API-->>Scanner: USED / INVALID / REVOKED
    end
```

## 8.8 Jobs asíncronos

Oban se utiliza para:

- Correos de bienvenida, reset, invitaciones y confirmaciones.
- Procesamiento de imágenes y variantes.
- Indexacion de eventos en Meilisearch.
- Procesamiento de webhooks.
- Limpieza de tokens expirados.
- Exportaciones de datos GDPR.
- Backups y tareas programadas.

La ventaja es que una petición HTTP no queda bloqueada por tareas lentas. Además, los jobs quedan persistidos y pueden reintentarse si falla un servicio externo.

## 8.9 Observabilidad y salud

El backend emite logs estructurados, métricas y trazas. Se monitorizan tiempos de respuesta, queries Ecto, jobs Oban, llamadas externas, memoria BEAM, run queue y errores. Prometheus recoge métricas, Grafana permite visualización, Sentry registra excepciones y los health checks verifican dependencias como PostgreSQL, Redis y Meilisearch.

## 8.10 Degradación controlada

Un sistema real no puede asumir que todos los servicios estaran siempre disponibles. ZENY aplica degradación controlada:

- Si Redis falla, se continúa sin caché cuando es seguro hacerlo.
- Si Meilisearch falla, se usa búsqueda en base de datos.
- Si email falla, se reintenta mediante job.
- Si un webhook se repite, la idempotencia evita efectos duplicados.

## 8.11 Dominio de autenticación

El dominio de autenticación incluye registro, login, refresh token, OAuth, 2FA, OTP telefonico, sesiones y recuperación de contraseña. Las claves de diseño son:

- Las contraseñas se almacenan con bcrypt y coste mínimo 12.
- Los access tokens son JWT RS256 de vida corta.
- Los refresh tokens tienen rotación e invalidación.
- Las sesiones conservan información de dispositivo para que el usuario pueda revisar y revocar accesos.
- Los flujos sensibles generan auditoría y aplican rate limiting.

Esta capa es crítica porque el resto del sistema se apoya en ella. Un fallo de autenticación no solo expondria cuentas, también permitiría acceder a tickets, compañías, eventos o funciones de backoffice. Por eso la implementación separa tokens de usuario y tokens de escáner: un dispositivo de puerta no necesita actuar como usuario completo.

## 8.12 Dominio multi-tenant: compañías y roles

ZENY está pensado para múltiples organizadores. Una compañía puede gestionar eventos, venues, managers y ventas. El modelo de roles combina permisos globales y permisos asociados a compañía:

| Rol | Ambito | Responsabilidad |
|---|---|---|
| USER | Global | Comprar entradas y gestionar perfil |
| SUPPORT | Global | Soporte operativo limitado |
| SUPERADMIN | Global | Administración completa del sistema |
| COMPANY_ADMIN | Compañía | Administrar datos, managers, eventos y ventas de su compañía |
| MANAGER | Compañía | Operar eventos, consultar información y usar flujos de gestión |

Esta separación evita que un manager de una compañía acceda a eventos de otra. En la API las mutaciones de compañía verifican pertenencia y rol antes de modificar datos. En la web, el backoffice y dashboard aplican gates de autorización para reducir errores de navegación, pero la defensa real se mantiene en backend.

## 8.13 Dominio de eventos y venues

Los eventos se modelan con estados de visibilidad y se relacionan con venues. Esto permite trabajar con borradores, publicar cuando la información está completa y archivar eventos pasados. Los venues almacenan datos como nombre, dirección, capacidad y coordenadas. La capacidad no es solo informativa: alimenta validaciones de tipos de entrada y evita crear inventarios inconsistentes.

Meilisearch se utiliza para búsqueda y descubrimiento. La API mantiene los datos transaccionales en PostgreSQL y proyecta la información pública necesaria al motor de búsqueda. De este modo, la búsqueda puede ser rápida sin comprometer la fuente de verdad.

## 8.14 Dominio de pagos y reservas

La compra de tickets se plantea como un proceso de reserva temporal. Cuando un usuario inicia una compra, la API crea una orden pendiente, reserva entradas durante una ventana limitada y solicita al proveedor de pago un PaymentIntent o equivalente. Si el pago se confirma, el webhook marca la orden como pagada y activa los tickets. Si falla o expira, se libera inventario.

El punto delicado es la idempotencia. Un webhook puede llegar más de una vez, una petición puede reintentarse y un cliente puede perder conectividad tras confirmar el pago. Por eso las operaciones críticas usan claves de idempotencia, estados explicitos y transiciones controladas.

## 8.15 Dominio de auditoría

La auditoría es transversal. No se utiliza como un simple log de depuracion, sino como registro de acciones sensibles. Debe permitir responder preguntas como:

- Quien creo o modifico una compañía.
- Quien público o archivo un evento.
- Que scanner válido una entrada.
- Cuando se revoco un token de escáner.
- Que usuario intento una acción no autorizada.

En un sistema de tickets, la trazabilidad es parte de la seguridad. Si una incidencia ocurre en puerta, no basta con saber que el ticket aparece como usado; hay que saber cuando, por que dispositivo, en que modo y con qué resultado.

## 8.16 Observabilidad desde el backend

La observabilidad incluye logs estructurados, métricas, trazas distribuidas y health checks. ZENY incorpora Prometheus, Grafana, Jaeger, Sentry y telemetry handlers. Esto permite detectar consultas lentas, errores, tiempos de respuesta, uso de memoria, jobs fallidos y problemas de cache.

En términos académicos, esta parte demuestra madurez de ingeniería: un proyecto no está preparado solo porque compile. Debe poder operarse, diagnosticarse y recuperarse. El objetivo no es mostrar paneles decorativos, sino crear mecanismos para saber si la API responde, si Redis falla, si los webhooks se repiten o si un endpoint supera los límites de latencia.

## 8.17 Ciclo completo de una petición backend

Una petición a ZENY no llega directamente a una consulta de base de datos. Atraviesa una cadena de responsabilidades que separa transporte, seguridad, dominio y persistencia:

1. El cliente envia una petición GraphQL o REST.
2. Phoenix recibe la petición y aplica plugs de seguridad.
3. Se asigna un request id para trazabilidad.
4. Se validan cabeceras, origen, tamaño y formato.
5. Si la ruta es autenticada, se verifica token o scanner token.
6. Se construye el contexto de usuario, rol y compañía.
7. El resolver o controlador válida argumentos.
8. El contexto de dominio ejecuta la operación.
9. Ecto aplica cambios mediante changesets y transacciones.
10. Se emite auditoría si la acción es sensible.
11. Se publican eventos de telemetría.
12. Se responde con datos o errores estructurados.

Este ciclo evita que la lógica de negocio quede repartida por controladores. Por ejemplo, una mutación para publicar un evento no decide permisos en el componente web ni en la pantalla móvil. La decisión se centraliza en el backend, donde puede auditarse y probarse.

```mermaid
sequenceDiagram
    participant Client as Cliente
    participant Plug as Phoenix Plugs
    participant Auth as Auth/RBAC
    participant Resolver as Resolver/Controller
    participant Context as Contexto dominio
    participant DB as PostgreSQL
    participant Audit as Audit log
    participant Telemetry as Telemetry

    Client->>Plug: HTTP request
    Plug->>Auth: Validar token/contexto
    Auth->>Resolver: Contexto autorizado
    Resolver->>Context: Ejecutar caso de uso
    Context->>DB: Changeset/transacción
    Context->>Audit: Registrar acción sensible
    Context->>Telemetry: Emitir métricas
    Context-->>Resolver: Resultado dominio
    Resolver-->>Client: Respuesta estructurada
```

## 8.18 Contratos GraphQL principales

GraphQL actúa como contrato principal para clientes web y móviles. Las operaciones se agrupan por dominios y se consumen desde `@zeny/api-client`, evitando queries sueltas en componentes. La siguiente tabla resume familias de operaciones y su finalidad:

| Familia | Operaciones representativas | Consumidor principal |
|---|---|---|
| Auth | registro, login, refresh, logout, currentUser | Web y apps móviles |
| Users | perfil, avatar, sesiones, preferencias | Cuenta de usuario y backoffice |
| Companies | crear compañía, actualizar, managers, invitaciones | Dashboard y backoffice |
| Venues | crear, editar, listar venues | Gestores |
| Events | crear, publicar, archivar, listar, buscar | Web pública, dashboard, apps |
| TicketTypes | configurar precios, cantidad y ventanas de venta | Gestores |
| Orders | compra, estado de orden, historial | Comprador |
| Tickets | mis tickets, detalle, estado, cancelacion | Comprador y gestor |
| Admin | usuarios, compañías, audit logs | Backoffice |

El uso de GraphQL no elimina la necesidad de criterios de seguridad. ZENY evita consultas ilimitadas mediante límites de profundidad y complejidad, usa paginación cursor-based para listados y aplica Dataloader o consultas controladas para evitar N+1. La regla práctica es que cada operación debe tener propietario de dominio y caso de uso claro.

## 8.19 Contratos REST del scanner

El scanner no usa GraphQL como interfaz principal porque sus operaciones son muy concretas y deben ejecutarse con baja latencia. REST ofrece endpoints pequeños, fáciles de cachear, depurar y versionar. Los contratos conceptuales son:

| Endpoint | Propósito | Seguridad |
|---|---|---|
| `POST /api/scanner/activate` | Activar dispositivo con token | Scanner token inicial, expiración y auditoría |
| `POST /api/scanner/verify` | Validar QR online | Scanner token activo y evento autorizado |
| `POST /api/scanner/sync` | Sincronizar scans offline | Cola firmada/validada y resolución first-scan-wins |
| `GET /api/scanner/cache/refresh` | Descargar o refrescar caché | Autorización por evento y dispositivo |

La separación de estos endpoints ayuda a que un error en la web pública no afecte directamente a la puerta del evento. También permite aplicar rate limits y auditoría específicos para escaneo, distintos de los usados en login o compra.

## 8.20 Idempotencia y consistencia

La idempotencia se aplica en operaciones donde repetir una petición podría producir efectos duplicados. En ticketing, los ejemplos más importantes son pagos, webhooks, compras y sincronización de escaneos. Si Stripe reenvía un webhook, el sistema no debe crear dos confirmaciones ni activar dos veces el mismo ticket. Si un dispositivo offline sincroniza dos veces la misma cola por mala conexión, el servidor debe reconocer escaneos ya procesados.

La consistencia se gestiona según criticidad. Inventario, pago y validación de tickets se resuelven con estados y transacciones. En cambio, indexacion de búsqueda, correos y notificaciones son consistentes de forma eventual. Esta distinción mantiene el rendimiento sin sacrificar invariantes de negocio.

## 8.21 Diagrama de dominios backend

```mermaid
flowchart LR
    Auth[Auth<br/>JWT, OAuth, 2FA, sesiones]
    Accounts[Accounts<br/>usuarios, perfiles]
    Companies[Companies<br/>tenants, managers]
    Events[Events<br/>eventos, venues]
    Tickets[Tickets<br/>types, orders, tickets]
    Scanner[Scanner<br/>tokens, verify, sync]
    Payments[Payments<br/>Stripe/webhooks]
    Jobs[Jobs<br/>Oban workers]
    Audit[Audit<br/>logs inmutables]
    Obs[Observability<br/>metrics, tracing]

    Auth --> Accounts
    Accounts --> Companies
    Companies --> Events
    Events --> Tickets
    Tickets --> Payments
    Tickets --> Scanner
    Scanner --> Audit
    Payments --> Jobs
    Events --> Jobs
    Tickets --> Audit
    Auth --> Audit
    Jobs --> Obs
    Scanner --> Obs
    Payments --> Obs
```

Este diagrama muestra que el dominio de tickets no está aislado. Depende de eventos, pagos, auditoría, scanner y jobs. Por eso la fase de ticketing se desarrollo al final, cuando las piezas base ya existian.

## 8.22 Integración backend con la web

La aplicación web (`apps/web`) es el cliente principal para navegadores. No se plantea como una simple página de marketing, sino como una superficie completa con tres zonas: marketplace público, area autenticada de usuario/organizador y backoffice administrativo. La decisión de unificar dashboard y backoffice en una sola aplicación Next.js reduce despliegues, evita duplicar autenticación y simplifica la gestión de permisos.

El backend se integra con la web principalmente mediante GraphQL. Las operaciones no deben vivir dispersas dentro de componentes React; se centralizan en `@zeny/api-client`, lo que permite tipar queries, mutations y fragmentos. Este enfoque ayuda a que los cambios del esquema se detecten durante el desarrollo y no como errores silenciosos en producción.

```mermaid
sequenceDiagram
    participant Browser as Navegador
    participant Web as Next.js apps/web
    participant Client as @zeny/api-client
    participant API as Phoenix GraphQL
    participant Domain as Contextos ZENY
    participant DB as PostgreSQL

    Browser->>Web: Navega a evento / dashboard / backoffice
    Web->>Client: Ejecuta query o mutation tipada
    Client->>API: GraphQL con access token
    API->>API: Verifica JWT, rol y alcance
    API->>Domain: Caso de uso de dominio
    Domain->>DB: Transacción / consulta
    DB-->>Domain: Resultado persistente
    Domain-->>API: DTO de dominio
    API-->>Client: Respuesta GraphQL
    Client-->>Web: Datos normalizados
    Web-->>Browser: UI actualizada
```

La autenticación web usa tokens de vida corta y refresh tokens protegidos. La web no debe almacenar tokens sensibles en `localStorage`; el patrón documentado usa cookies `httpOnly` para reducir exposición ante XSS. En cada operación protegida, el backend verifica el usuario actual y las reglas de autorización. La web puede ocultar botones o rutas, pero esa restricción es ergonómica; la seguridad real está en la API.

En el flujo de compra, la web solicita al backend la creacion de una orden. El backend reserva inventario, crea el objeto de pago con el proveedor correspondiente y devuelve al cliente solo la información necesaria para completar el pago. En Stripe, por ejemplo, el `client_secret` permite confirmar el pago desde el navegador sin exponer claves secretas del servidor (Stripe, s. f.). La confirmación final no depende exclusivamente de la pantalla del usuario: el webhook firmado del proveedor es quien marca la orden como pagada y activa los tickets.

La zona `/backoffice/*` consume también GraphQL, pero con reglas adicionales. Las mutaciones privilegiadas exigen rol global (`SUPERADMIN` o soporte autorizado), generan auditoría y evitan devolver datos innecesarios. Esta separación evita que el backoffice se convierta en un acceso directo a la base de datos; sigue siendo un cliente sometido a contratos y permisos.

## 8.23 Integración backend con la app de usuario

La aplicación `mobile-user` cubre el recorrido del comprador: registro, login, descubrimiento de eventos, detalle, compra, consulta de entradas y presentación de QR dinámico. El backend mantiene la fuente de verdad; la app no decide si un ticket es válido, sino que muestra el estado emitido por el servidor y genera la representacion temporal necesaria para el escaneo.

La comunicación se organiza en cuatro canales:

| Canal | Uso | Justificación |
|---|---|---|
| GraphQL | Eventos, perfil, órdenes, tickets | Contrato común con web y tipado compartido |
| HTTPS proveedor pago | Confirmación de pago en SDK | El cliente confirma con el proveedor sin tocar claves secretas |
| SecureStore | Persistencia de tokens en dispositivo | Reduce exposición frente a almacenamiento plano |
| Push notifications | Confirmaciones, recordatorios y avisos | Mejora experiencia sin exigir app abierta |

El flujo de compra móvil replica el patrón de la web: la app selecciona tipo de entrada y cantidad, el backend crea una orden pendiente y el proveedor de pago recibe la confirmación desde el SDK móvil. En Stripe, el diseño se adapta a Payment Sheet o Elements según plataforma; el backend conserva el mismo contrato de orden, idempotencia y webhook.

El QR mostrado por la app no es un identificador estático. La memoria técnica de ZENY lo vincula al sistema TOTP: el ticket contiene material criptográfico y la app presenta códigos con ventana temporal. Esto dificulta la reutilización de capturas de pantalla antiguas y permite que el scanner valide en online u offline con comportamiento equivalente.

Para OAuth, la app puede iniciar Google o Apple mediante `expo-auth-session` y enviar al backend el resultado del proveedor. La API válida identidad, crea o enlaza la cuenta y devuelve tokens ZENY. Esta distinción es clave: Google o Apple prueban identidad federada, pero el control de sesión, roles, tickets y empresas sigue perteneciendo a ZENY.

## 8.24 Integración backend con la app manager y scanner

La aplicación `mobile-manager` tiene responsabilidades distintas a la app del comprador. Su objetivo es operar eventos, revisar datos relevantes y escanear tickets en puerta. Por eso no depende solo de GraphQL: el scanner usa endpoints REST especializados, caché cifrada y comunicación en tiempo real.

El primer pasó operativo es activar un dispositivo de scanner. La API emite o válida un token de scanner con alcance limitado a un evento o conjunto de eventos. Ese token no equivale a una sesión de usuario completa. Esta separación reduce el impacto si un dispositivo se pierde: se puede revocar el token sin bloquear toda la cuenta del gestor.

```mermaid
sequenceDiagram
    participant Manager as App manager
    participant API as Scanner REST
    participant Tickets as Zeny.Tickets
    participant Cache as Caché cifrada local
    participant Channel as Phoenix Channel

    Manager->>API: activate(scanner token)
    API->>Tickets: verificar token y alcance
    API-->>Manager: credenciales scanner + config evento
    Manager->>API: cache/refresh
    API-->>Manager: delta firmado/cifrado
    Manager->>Cache: guardar caché offline
    Manager->>Channel: subscribir scanner:event_id
    Channel-->>Manager: revocaciones y cambios en tiempo real
```

Durante el escaneo online, la app envia el payload del QR a `/api/scanner/verify`. El backend válida firma, ventana temporal, estado del ticket, evento asociado, scanner autorizado y duplicados. Si el ticket se acepta, registra `scan_log`, cambia estado si corresponde y pública un evento por Phoenix Channels para que otros dispositivos conozcan la validación.

Durante el escaneo offline, la app valida contra una caché local cifrada. El servidor no está disponible, por lo que el objetivo cambia: no se puede conocer el estado global absoluto, pero sí se puede impedir validaciones obviamente inválidas y registrar una cola local. Al recuperar red, `/api/scanner/sync` envía los escaneos pendientes. El servidor resuelve conflictos con criterio de primer timestamp válido y conserva auditoría de intentos duplicados.

Esta arquitectura explica por que el scanner es el diferenciador técnico del proyecto. Muchas plataformas de ticketing funcionan bien mientras hay red. ZENY intenta mantener la operativa del evento aunque falle la conectividad, sin abandonar trazabilidad ni control antifraude.

## 8.25 Integraciones externas de pago

El dominio de pagos se diseña con un patrón `PaymentProvider`. La idea es que el flujo de negocio de ZENY no dependa directamente de una clase concreta de Stripe, PayPal o Revolut. El caso de uso interno habla en términos de crear intento de pago, capturar, consultar estado, reembolsar y procesar webhook. Cada proveedor traduce esas operaciones a su API.

| Operación ZENY | Stripe | PayPal | Revolut Pay | Google Pay |
|---|---|---|---|---|
| Crear pago | PaymentIntent | Order v2 | Merchant order | Token de Google Pay procesado por PSP |
| Confirmar cliente | Stripe Elements / Payment Sheet | PayPal JS SDK / aprobacion | Revolut Pay SDK | Payment sheet de Google Pay |
| Confirmar servidor | Webhook firmado | Captura y webhook | Webhook de ciclo de vida | Backend envia token al procesador |
| Reconciliar | `payment_intent` / charge | order/capture id | order id / public id | id del PSP/gateway |
| Idempotencia | `order:<id>` | `PayPal-Request-Id` o clave interna | id interno de orden | orden ZENY + proveedor final |

### Stripe

Stripe es la integración principal para el flujo implementado y probado en entorno de desarrollo. La API crea una orden pendiente, reserva inventario y solicita un PaymentIntent. Stripe recomienda asociar el PaymentIntent a la sesión de compra y usar claves de idempotencia para evitar duplicados (Stripe, s. f.). El cliente confirma el pago con el `client_secret`; después, el webhook firmado `payment_intent.succeeded` o `payment_intent.payment_failed` determina el estado definitivo de la orden.

```mermaid
sequenceDiagram
    participant Client as Web / Mobile
    participant API as ZENY API
    participant DB as PostgreSQL
    participant Stripe as Stripe
    participant Worker as Oban webhook worker

    Client->>API: purchaseTickets(event, ticketType, qty)
    API->>DB: crear order pending + reservar stock
    API->>Stripe: create PaymentIntent(idempotency=order:id)
    Stripe-->>API: payment_intent + client_secret
    API-->>Client: orderId + client_secret
    Client->>Stripe: confirmar pago
    Stripe->>API: webhook firmado
    API->>Worker: encolar procesamiento idempotente
    Worker->>DB: paid + tickets active / failed + liberar stock
```

### PayPal SDK

La integración con PayPal se plantea mediante Orders API v2. El frontend usa el SDK de PayPal para presentar el boton y obtener aprobacion del comprador. El backend crea la orden PayPal, calcula el importe desde datos propios y captura el pago cuando el usuario lo aprueba. PayPal documenta el uso de `/v2/checkout/orders` para crear órdenes y `/v2/checkout/orders/{ORDER-ID}/capture` para capturarlas (PayPal, s. f.). En ZENY, esa captura se mapearia a la orden interna y el webhook serviria para reconciliar estados tardios o reintentos.

### Revolut Pay

Revolut Pay encaja en el mismo patrón: el backend crea una orden mediante Merchant API, el frontend inicializa el SDK con clave pública y token de orden, y el servidor escucha webhooks para confirmar el ciclo de vida. La documentación de Revolut recomienda usar webhooks como mecanismo fiable para actualizar estado de orden, inventario y procesos críticos de backend (Revolut, s. f.). En ZENY, el adaptador `RevolutPayProvider` no debería activar tickets desde un callback de cliente; solo un evento validado por servidor debería cerrar la orden.

### Google Pay

Google Pay no debe modelarse como si fuera siempre un procesador de pagos independiente. En web, Google Pay devuelve un token de pago tras la selección del método por parte del usuario; el sitio envia ese token a su backend, y el backend lo procesa con un proveedor de servicios de pago compatible (Google for Developers, s. f.-a). Por tanto, en ZENY puede integrarse como método de pago sobre Stripe u otro PSP, manteniendo el mismo contrato de orden interna, webhook e idempotencia.

Esta precisión evita una confusion común: añadir un boton Google Pay no sustituye la reconciliación de pagos. El backend sigue necesitando conocer que proveedor captura fondos, que identificador externo se guarda y que evento confirma la activacion de tickets.

## 8.26 OAuth y gestión de identidad federada

OAuth se usa para reducir friccion de registro y permitir inicio de sesión con proveedores de identidad. ZENY no delega su autorización en Google o Apple; solo delega la prueba inicial de identidad. Una vez validado el proveedor, la API crea o enlaza una cuenta local y emite tokens propios.

```mermaid
sequenceDiagram
    participant App as Web / Mobile
    participant Provider as Google / Apple
    participant API as ZENY Auth
    participant DB as PostgreSQL

    App->>Provider: iniciar OAuth / OIDC
    Provider-->>App: código o token de identidad
    App->>API: loginWithOAuth(provider, token)
    API->>Provider: validar token / claims
    Provider-->>API: identidad verificada
    API->>DB: buscar o enlazar usuario por email verificado
    API-->>App: access token + refresh token ZENY
```

Google documenta OAuth 2.0 como un flujo de credenciales, tokens de acceso y scopes, con diferencias según sea web, móvil o servidor (Google for Developers, s. f.-b). Apple, por su parte, proporciona Sign in with Apple para autenticar usuarios con su cuenta de Apple y permitir validación desde servidor (Apple Inc., s. f.). En ZENY esto se traduce en dos adaptadores de identidad: uno para Google y otro para Apple, ambos convertidos a la misma sesión interna.

El enlace automático por email solo es aceptable si el proveedor declara el email como verificado. Si no se válida este punto, un atacante podría intentar tomar una cuenta existente con un proveedor externo que no garantice propiedad del email. Por eso el backend debe comprobar issuer, audience, expiración, firma y claims antes de emitir tokens.

## 8.27 FCM, Expo Push y notificaciones

Las notificaciones se integran como un canal asíncrono, no como parte del flujo transaccional crítico. Comprar una entrada debe funcionar aunque falle el envío de push; la notificación mejora la experiencia, pero no debe decidir el estado de la orden. Firebase Cloud Messaging permite enviar mensajes a apps Android, iOS y web desde un entorno confiable como un servidor, y soporta mensajes de notificación o de datos (Firebase, s. f.).

En ZENY, la app registra un token de dispositivo y preferencias del usuario. El backend almacena esos datos con alcance de cuenta y plataforma. Cuando ocurre un evento notificable, por ejemplo compra confirmada o recordatorio 24 horas antes del evento, Oban encola un job. El job consulta preferencias, construye payload y envia a Expo Push o FCM según configuración disponible.

```mermaid
flowchart LR
    Mobile[App móvil] -->|register push token| API[ZENY API]
    API --> DB[(push tokens + preferences)]
    Event[Compra / recordatorio / cambió evento] --> Jobs[Oban notification worker]
    Jobs --> DB
    Jobs --> Push[Expo Push / FCM]
    Push --> Device[Dispositivo usuario]
```

El diseño contempla degradación controlada: si no hay credenciales Firebase o Expo configuradas, la aplicación no debe romper el login ni la compra. En modo demo esto permite presentar el flujo principal aunque las notificaciones estén deshabilitadas. En producción, en cambio, habría que verificar permisos por plataforma, certificados iOS, configuración Android, tokens caducados y reintentos.

## 8.28 Estado real de integraciones y límites

Para que la memoria sea evaluable y honesta, conviene separar lo implementado, lo preparado para demostración y lo definido como arquitectura extensible.

| Area | Estado en el proyecto | Riesgo o límite |
|---|---|---|
| Stripe | Integración principal de pagos con PaymentIntent, orden interna, idempotencia y webhook documentado | Requiere validación end-to-end con claves de test reales y webhook público antes de producción |
| PayPal | Contrato previsto mediante `PaymentProvider`, Orders API y webhooks | Integración completa con SDK y sandbox debe ejecutarse como línea futura si se exige demo real |
| Revolut Pay | Diseño compatible con Merchant API, orden y webhook | Necesita cuenta merchant, claves y entorno sandbox para certificación |
| Google Pay | Diseñado como método de pago que entrega token al backend/PSP | No sustituye a Stripe/PSP; requiere configuración en Google Pay & Wallet Console |
| OAuth Google/Apple | Backend preparado y flujo móvil/web documentado | Cada cliente debe verificarse con credenciales reales, redirect URIs y política de plataforma |
| FCM/Expo Push | Arquitectura de token, preferencias y jobs preparada | En demo puede estar deshabilitado sin romper flujo; producción requiere credenciales y pruebas por plataforma |
| Scanner offline | Diferenciador central: caché cifrada, validación local y sync | La seguridad final depende de pruebas de campo, reloj del dispositivo y gestión de revocaciones |

Esta tabla no contradice la ambicion del proyecto; la aterriza. ZENY no pretende presentar todos los proveedores externos como si estuvieran certificados comercialmente. Presenta un núcleo funcional, un diseño de adaptadores razonable y una ruta clara para completar integraciones en entornos sandbox o producción.

## 8.29 Profundización operativa del backend

El backend puede explicarse como una secuencia de responsabilidades. Una petición entra por Phoenix, atraviesa plugs de seguridad y contexto, llega a un controlador REST o a Absinthe, se transforma en una llamada de dominio, ejecuta reglas mediante contextos, persiste datos con Ecto, emite eventos si procede, registra auditoría y devuelve una respuesta estructurada. Esta secuencia parece larga, pero evita mezclar capas. Un resolver GraphQL no decide por si solo si una entrada puede validarse; delega en el dominio de tickets/scanner, que conoce estados, roles, duplicidades y efectos secundarios.

En autenticación, el backend combina varios mecanismos porque no todos los clientes tienen el mismo riesgo. La web usa cookies `httpOnly` cuando corresponde, las apps móviles trabajan con tokens Bearer y el scanner utiliza tokens específicos que no equivalen a una sesión de usuario completa. Esta separación es crítica. Un dispositivo de puerta no debe poder modificar perfil de usuario, administrar compañías o acceder a backoffice. Su identidad operativa sirve para escanear en un evento concreto, sincronizar caché y recibir revocaciones.

El dominio `Accounts/Auth` contiene registro, login, refresh token, password reset, 2FA, OAuth, bloqueo de cuenta y gestión de sesiones. La decisión de usar JWT RS256 separa clave privada y pública, lo que facilita validación sin exponer la clave de firma. Los refresh tokens se tratan como credenciales sensibles: deben almacenarse como hashes, rotarse y revocarse. El objetivo no es que el login "funcione", sino que la sesión tenga un ciclo de vida razonable.

El dominio `Companies` define la capa multi-tenant. En una plataforma de eventos, una misma persona puede ser comprador, manager de una compañía y soporte global bajo contextos distintos. Por eso los permisos no pueden ser una única columna `role` en `users`. Se necesitan roles por compañía, comprobación de membresía y rutas restringidas. El backoffice global se diferencia de la gestión de una compañía: soporte puede ver incidencias, pero eso no significa que todos los managers puedan ver datos de otras organizaciones.

El dominio `Events` y `Venues` conecta producto con persistencia. Un evento no es solo titulo y fecha. Incluye compañía propietaria, venue, capacidad, visibilidad, estado de publicacion, imágenes, categorías, zona horaria y reglas de venta. La zona horaria importa porque un evento tiene hora local para el usuario, pero la base debe almacenar en UTC para evitar errores en cambios de horario o despliegues multi-region. La visibilidad evita publicar borradores por accidente.

El dominio `Tickets` es el más delicado. Gestiona tipos de entrada, cantidades, ventanas de venta, órdenes, tickets individuales, secretos TOTP, estados, cancelaciones, scan logs y scanner tokens. Aquí la base de datos y el dominio deben colaborar: el dominio expresa reglas, pero la base protege invariantes como unicidad, relaciones y consistencia. La compra se debe ejecutar de forma atómica para no vender más entradas de las disponibles; la validación debe ser idempotente para que reintentos de red no generen estados incoherentes.

El dominio `Payments` se abstrae como adaptador porque las pasarelas tienen contratos distintos. Stripe se trata como integración principal mediante PaymentIntent y webhooks. PayPal, Revolut, Google Pay o Apple Pay pueden modelarse como proveedores con la misma idea general: crear intención, recibir confirmación firmada, validar idempotencia y actualizar orden. Lo que no debe hacerse es acoplar el ciclo de vida interno de la orden a una única librería externa. Si el proveedor cambia, ZENY debe conservar su modelo interno.

El dominio `Search` usa Meilisearch para descargar a PostgreSQL de búsquedas textuales. La base transaccional no debe convertirse en motor de búsqueda si el volumen crece. Aún así, se documenta fallback a PostgreSQL porque la búsqueda no debe tumbar el sistema. Si Meilisearch cae, se puede degradar con filtros básicos. Esta degradación puede ser menos rica, pero mantiene servicio.

El dominio `Audit` registra operaciones sensibles: cambios de roles, acciones administrativas, validaciones de scanner, eventos de seguridad y mutaciones relevantes. La auditoría no está para decorar dashboards; está para responder preguntas cuando algo falla: quién cambió un estado, cuándo se validó una entrada, desde qué dispositivo, con qué resultado y qué conflicto apareció. En un sistema de acceso físico, esa trazabilidad tiene valor operativo y legal.

GraphQL se utiliza para las aplicaciones web y móviles porque cada pantalla puede necesitar una composición distinta de datos. Una pantalla de detalle de evento necesita evento, venue, tipos de entrada y estado de compra; un dashboard necesita eventos de una compañía y métricas; una vista de tickets necesita entradas activas del usuario. GraphQL permite pedir esa forma de datos sin crear endpoints REST específicos para cada pantalla. El coste es que debe protegerse: paginación cursor, límites de profundidad/complejidad, Dataloader, errores estructurados e introspección controlada.

REST se mantiene donde tiene sentido: scanner y webhooks. Un webhook de Stripe no necesita la flexibilidad de GraphQL; necesita una ruta estable, firma verificable, idempotencia y respuesta clara. Un scanner en puerta necesita endpoints simples, rápidos y predecibles: activar, verificar, sincronizar y refrescar caché. Esta convivencia de GraphQL y REST no es incoherente; es una decisión de contrato. GraphQL para clientes ricos, REST para integraciones operativas.

La observabilidad backend cierra el círculo. Health checks indican si el servicio responde; métricas permiten ver latencia, errores, cache hits, jobs y uso de recursos; trazas ayudan a seguir una petición entre Phoenix, Ecto, Oban y servicios externos; logs estructurados permiten búsquedas por request id o evento. Sin observabilidad, un sistema puede funcionar en local y ser imposible de diagnosticar en demo o producción.

Explicación sencilla: el backend es la fuente de verdad. Las apps muestran pantallas, pero el backend decide si una persona puede entrar, si un pago activa tickets, si un rol permite administrar un evento y si un scanner debe aceptar o rechazar una entrada. Por eso el backend de ZENY no es un "CRUD grande"; es el lugar donde viven las reglas que protegen dinero, aforo, identidad y seguridad.

# 9. Diseño de base de datos

## 9.1 Principios

La base de datos es PostgreSQL. Se selecciona por integridad transaccional, soporte de índices avanzados, JSONB, constraints y madurez. En un sistema de ticketing, la consistencia es más importante que la comodidad: no puede venderse más stock del disponible ni validarse dos veces la misma entrada sin registro de conflicto.

## 9.2 Dominios persistentes

| Dominio | Tablas principales |
|---|---|
| Identidad | `users`, `sessions`, `refresh_tokens`, `two_factor_auth` |
| Empresas | `companies`, `user_company_roles`, `invitations` |
| Eventos | `venues`, `events`, `event_categories` |
| Tickets | `ticket_types`, `orders`, `tickets`, `scanner_tokens`, `scan_logs` |
| Auditoría | `audit_logs` |
| Jobs | `oban_jobs` |

## 9.3 Diagrama entidad-relación simplificado

```mermaid
erDiagram
    USERS ||--o{ USER_COMPANY_ROLES : has
    COMPANIES ||--o{ USER_COMPANY_ROLES : grants
    COMPANIES ||--o{ EVENTS : owns
    VENUES ||--o{ EVENTS : hosts
    EVENTS ||--o{ TICKET_TYPES : defines
    USERS ||--o{ ORDERS : places
    ORDERS ||--o{ TICKETS : contains
    TICKET_TYPES ||--o{ TICKETS : produces
    EVENTS ||--o{ SCANNER_TOKENS : authorizes
    TICKETS ||--o{ SCAN_LOGS : records
    SCANNER_TOKENS ||--o{ SCAN_LOGS : creates
    USERS ||--o{ AUDIT_LOGS : triggers

    USERS {
        uuid id PK
        string email
        string password_hash
        string role
        datetime inserted_at
    }
    COMPANIES {
        uuid id PK
        string name
        string slug
    }
    EVENTS {
        uuid id PK
        uuid company_id FK
        uuid venue_id FK
        string title
        string visibility
        datetime starts_at
    }
    TICKETS {
        uuid id PK
        uuid order_id FK
        uuid ticket_type_id FK
        string status
        string qr_hash
        datetime validated_at
    }
    SCAN_LOGS {
        uuid id PK
        uuid ticket_id FK
        uuid scanner_token_id FK
        string result
        datetime scanned_at
    }
```

## 9.4 Integridad y concurrencia

La compra de tickets requiere transacciones. Al reservar stock se bloquea la fila del tipo de entrada o se aplica una actualización atómica para evitar sobreventa. La confirmación de pago cambia el estado de la orden y activa tickets. Si el webhook llega dos veces, la idempotencia impide duplicar la activacion.

## 9.5 Índices

Los índices se diseñan según consultas reales:

- Email único para login.
- Slug único para compañías y eventos publicos.
- Índices compuestos por `company_id` y estado para dashboards.
- Índices por `event_id` en tickets y scan logs.
- Índices temporales para búsquedas por fecha.
- Índices de hash en caché offline o validación rápida.

## 9.6 Dominios, migraciones y rendimiento

La base de datos se organiza por dominios de negocio, no por pantallas. El dominio de identidad contiene usuarios, sesiones, refresh tokens y mecanismos de seguridad. El dominio multi-tenant contiene compañías y roles por compañía. El dominio de eventos contiene venues, eventos, categorías y estados de publicacion. El dominio de tickets contiene tipos de entrada, órdenes, tickets, scanner tokens y scan logs. La auditoría y los jobs son dominios transversales que permiten reconstruir actividad y ejecutar procesos asíncronos.

| Dominio | Decisión de modelado | Motivo |
|---|---|---|
| Identidad | `password_hash` nullable para cuentas OAuth-only | Permite usuarios federados sin contraseña local |
| Multi-tenant | Roles asociados a `company_id` | Un usuario puede ser manager en una compañía y comprador en otra |
| Eventos | Estados de visibilidad | Permite borrador, publicacion, archivo y control editorial |
| Órdenes | Estado pendiente/pagada/fallida/expirada | Refleja el ciclo real de pago y reserva |
| Tickets | Estado activo/usado/cancelado/revocado | Separa compra, uso y operaciones antifraude |
| Scanner | Tokens separados de usuarios | Un dispositivo de puerta no necesita permisos completos de cuenta |
| Scan logs | Registro de cada intento | Auditoría, soporte y resolución de conflictos |

Las migraciones de Ecto siguen una regla conservadora: cambios pequeños, reversibles cuando sea razonable y con constraints en base de datos para invariantes críticas. No basta con validar en la aplicación; la base debe rechazar estados imposibles, como emails duplicados, referencias inexistentes o relaciones que rompan el aislamiento por compañía. Esta defensa es especialmente importante porque ZENY tiene múltiples clientes: web, apps y endpoints REST.

La estrategia de índices se relaciona con consultas reales: login por email, listados por compañía, eventos por estado y fecha, tickets por evento, órdenes por usuario y scan logs por ticket/scanner. En GraphQL, el riesgo de relaciones anidadas se mitiga con Dataloader para evitar N+1. En lugar de ejecutar una consulta por cada entidad hija, Dataloader agrupa identificadores dentro del mismo ciclo de resolución y reduce el número de accesos a base de datos.

PostgreSQL también permite campos JSONB donde la flexibilidad aporta valor, por ejemplo preferencias, settings de compañía o metadatos de proveedor. Esa flexibilidad se usa con cuidado: no se convierte todo en JSON porque se perderian constraints, joins e índices claros. La regla del proyecto es almacenar como relacional lo que forma parte del dominio principal y reservar JSONB para configuración o metadatos extensibles.

## 9.7 Diseño detallado de tablas e invariantes

La tabla `users` representa la identidad principal. Su responsabilidad es almacenar datos mínimos de cuenta, credenciales derivadas y preferencias básicas. No debe almacenar tokens en claro ni mezclar roles globales con roles por compañía. Sus invariantes principales son unicidad de email, normalizacion de credenciales y estados coherentes de verificación. Un riesgo evitado por este diseño es que una cuenta OAuth-only tenga que inventar una contraseña local o que un usuario pueda duplicarse por diferencias de mayusculas/minusculas en email.

`sessions` y `refresh_tokens` modelan continuidad de autenticación. La sesión describe el dispositivo o contexto; el refresh token permite renovar access tokens de vida corta. El refresh token debe almacenarse como hash, no como valor recuperable. Así, si la base se filtrara, el atacante no podría usar directamente los tokens. Las relaciones con usuario permiten revocar sesiones por cambió de contraseña, cierre de sesión global o incidente.

`companies` representa organizaciones que publican eventos. Su responsabilidad es aislar datos y permitir multi-tenancy. El slug único facilita URLs públicas y administración. `user_company_roles` une usuarios con compañías y roles concretos. Esta tabla es más importante de lo que parece: evita que el permiso sea global cuando en realidad depende del organizador. Un usuario puede ser administrador de una compañía y comprador normal en otra.

`venues` describe recintos. Su responsabilidad no es solo guardar una dirección, sino vincular capacidad, ubicacion y contexto físico al evento. La capacidad del venue puede condicionar tipos de entrada o validaciones futuras. Si se modelara el venue como texto libre dentro del evento, se perderia reutilización, consistencia y posibilidad de analítica por recinto.

`events` es el centro editorial y comercial. Incluye compañía, venue, titulo, fechas, estado de visibilidad, slug, imágenes y metadatos. Sus invariantes evitan publicar eventos sin información mínima o mostrar borradores. Índices por compañía, estado y fecha permiten dashboards y marketplace. El evento funciona como frontera de permisos para managers, tickets y scanner tokens.

`ticket_types` define productos vendibles: nombre, precio, moneda, cupo, ventanas de venta y estado. Su responsabilidad es separar "que se vende" de "que ticket individual recibe una persona". Esta separación permite comprar dos entradas del mismo tipo y generar dos tickets distintos. Los invariantes evitan cantidades negativas, ventas fuera de ventana o precios incoherentes.

`orders` representa la intención de compra. Puede estar pendiente, pagada, expirada, cancelada o fallida según el ciclo de pago. Debe incluir idempotency key o referencia de proveedor para tolerar reintentos. El riesgo principal que evita es duplicar tickets si el usuario refresca, si Stripe reintenta webhook o si la red falla después del pago.

`tickets` representa cada derecho individual de acceso. Esta tabla contiene relación con orden, evento, tipo de ticket, propietario, estado, hash/identificador QR y secreto TOTP o material asociado. La entrada puede estar activa, usada, cancelada, revocada o expirada. Su invariante más importante es que una misma entrada no puede validarse dos veces como válida sin registrar conflicto.

`scanner_tokens` identifica dispositivos o sesiones de scanner. No es una sesión humana. Debe estar asociado a evento, tener estado, expiración, hash del token y capacidad de revocación. Esta separación limita el daño si un dispositivo de puerta se pierde. Un scanner revocado no debe poder refrescar caché ni enviar validaciones aceptadas.

`scan_logs` guarda cada intento de validación. Su responsabilidad es histórica y forense: ticket, evento, scanner, hora, resultado, modo online/offline, motivo de rechazo y metadatos no sensibles. No se debe registrar información innecesaria del usuario en puerta. Estos logs permiten explicar duplicados, conflictos entre scanners offline y errores de operación.

`audit_logs` registra cambios sensibles de administración y seguridad. A diferencia de `scan_logs`, no se limita a la puerta de acceso. Puede cubrir roles, backoffice, cambios de evento, configuración y acciones privilegiadas. La invariabilidad lógica de auditoría es fundamental: no debe ser fácil borrar una acción incomoda sin dejar rastro.

`oban_jobs` pertenece a la infraestructura de procesos asíncronos. Aunque no sea una tabla de negocio directa, sostiene emails, webhooks, expiraciones, limpiezas y tareas de mantenimiento. Que los jobs estén persistidos permite reintentar y diagnosticar. En ticketing, los procesos asíncronos no son secundarios: un webhook tardío o una expiración de orden puede cambiar la experiencia del comprador.

## 9.8 Ciclo de vida persistente del ticket

El ciclo empieza en `ticket_types`. El organizador define cuantos tickets de un tipo existen, precio y ventanas de venta. Cuando el usuario compra, se crea una `order` que reserva cantidad de forma atómica. Si la orden queda pendiente, el stock no debe quedar bloqueado indefinidamente; por eso existe expiración. Si el pago se confirma, la orden pasa a pagada y se generan entradas individuales en `tickets`.

Cada ticket activo recibe material criptográfico para QR dinámico. Ese material no se expone como secreto en el QR. La app de usuario genera o presenta un payload temporal que permite al scanner verificar que el ticket es legítimo en la ventana actual. La persistencia conserva el estado del ticket y permite que un scanner online consulte al backend antes de aceptar entrada.

Cuando una entrada se válida online, el backend comprueba identidad del scanner, evento, estado del ticket, ventana TOTP, duplicidad y revocación. Si todo es correcto, marca el ticket como usado o registra la validación según el modelo de estado, crea `scan_log` y emite eventos por Phoenix Channels. Si la entrada ya estaba usada, no basta con devolver error; hay que registrar intento duplicado para soporte y antifraude.

Cuando se válida offline, el scanner trabaja con una caché autorizada y cifrada. La base de datos no participa en ese instante, pero sigue siendo la fuente de verdad final. El dispositivo guarda una cola local de scans pendientes. Al reconectar, sincroniza esos eventos. Si dos scanners aceptaron el mismo ticket offline, el servidor aplica la regla de primer timestamp y marca el resto como conflicto. Esta regla no elimina el problema físico si dos personas ya entraron, pero lo hace auditable y permite actuar.

La revocación interrumpe el ciclo normal. Un ticket o scanner puede invalidarse por devolucion, incidencia, fraude o pérdida de dispositivo. Online, la revocación puede propagarse con Channels. Offline, solo se aplica cuando el dispositivo refresca cache o sincroniza. Esta limitación es inherente a cualquier sistema offline y debe explicarse: no se puede recibir información nueva sin red.

## 9.9 Explicación sencilla del modelo de datos

La base de datos no es un almacen pasivo. En ZENY actúa como una segunda línea de defensa. El código intenta hacer lo correcto, pero la base impide que ciertos errores se consoliden: emails duplicados, roles sin compañía, tickets sin evento, órdenes sin usuario, logs sin referencia o estados imposibles.

La idea sencilla es esta: una entrada no es una imagen QR; es una cadena de hechos. Alguien creo un evento, definio un tipo de entrada, un usuario hizo una orden, un proveedor confirmo o rechazo pago, el sistema genero un ticket, una app mostro un QR temporal, un scanner intento validarlo y el backend registro el resultado. Si esa cadena se modela bien, se puede auditar. Si se modela mal, solo quedan pantallas bonitas y poca capacidad de explicar incidentes.

Por eso PostgreSQL encaja mejor que una base puramente documental para el núcleo. El dominio tiene relaciones fuertes y consecuencias reales. Vender una entrada de más, aceptar un ticket revocado o mezclar datos entre compañías no son errores esteticos; son fallos de negocio. La base ayuda a que esos fallos sean más difíciles.

# 10. Conexión con aplicaciones web y móviles

## 10.1 Web unificada

La web Next.js concentra marketplace público, dashboard de usuario/gestor y backoffice. El backoffice vive bajo `/backoffice/*`, protegido por roles globales. Esta consolidación elimina un despliegue separado y reduce duplicación de autenticación, traducciones y componentes.

## 10.2 App móvil de consumidor (`mobile-user`, producto ideal)

`apps/mobile-user` es la aplicación Expo orientada al comprador en un despliegue real: registro, login, descubrimiento de eventos, compra, consulta de tickets y presentación del QR dinámico. Consume GraphQL mediante Apollo y `@zeny/api-client`; los tokens viven en almacenamiento seguro del dispositivo. El QR rota cada 30 segundos según TOTP. En la sesión de verificación documentada en esta memoria, la suite Jest del proyecto reporto **87 tests en verde** (16 suites), cubriendo pantallas, stores y flujos de autenticación.

**Explicación sencilla:** es la app que usaria un asistente para comprar y mostrar su entrada en la puerta, separada del código de escáner para no mezclar permisos.

## 10.3 App móvil de gestor y escáner (`mobile-manager`, producto ideal)

`apps/mobile-manager` concentra gestión operativa y modo escáner: eventos de la compañía, activacion con token de escáner independiente del JWT de usuario, validación online via REST, caché cifrada offline, cola SQLite y sincronización con regla first-scan-wins. Phoenix Channels propagan revocaciones cuando hay red. La verificación local documento **42 tests Jest en verde** (11 suites), incluyendo property tests de cifrado de caché.

**Explicación sencilla:** es la app del personal de puerta y del manager que necesita cámara, modo sin internet y respuestas inmediatas.

## 10.4 Cliente API compartido

`@zeny/api-client` evita duplicación de queries y tipos. Cuando el schema cambia, se regeneran operaciones y los errores aparecen en compilación, no en runtime. Esto mejora calidad y reduce divergencias entre clientes.

## 10.5 Flujo del comprador

El comprador entra por la web, por `mobile-user` o, en la defensa, por `mobile-demo`. Su recorrido principal es:

1. Registrarse o iniciar sesión.
2. Buscar eventos por texto, fecha, categoría o visibilidad pública.
3. Consultar detalle de evento, recinto y tipos de entrada.
4. Comprar tickets mediante el flujo de pago.
5. Recibir confirmación y consultar sus tickets.
6. Presentar un QR dinámico en el acceso.

Este flujo exige coherencia entre web, app móvil y backend. El ticket no es un elemento visual aislado: se genera a partir de una orden pagada, contiene secreto TOTP, tiene estado y puede ser cancelado, usado o reembolsado.

## 10.6 Flujo del gestor

El gestor opera desde dashboard web o app `mobile-manager`. Sus tareas principales son:

1. Crear y editar compañía.
2. Invitar managers.
3. Crear venues.
4. Crear eventos y definir su visibilidad.
5. Configurar tipos de entrada, precios, cantidades y ventanas de venta.
6. Activar scanner para un evento.
7. Consultar actividad y resolver incidencias.

La app manager concentra las funciones de puerta porque necesita cámara, caché local, estado offline, sincronización y feedback rápido. La web se reserva para gestión más amplia y tareas que se realizan mejor en pantalla grande.

## 10.7 Flujo de backoffice

El backoffice queda integrado en `apps/web` bajo `/backoffice/*`. Esta decisión sustituyo la aplicación administrativa separada por una arquitectura unificada. Las rutas de backoffice incluyen dashboard, usuarios, compañías, eventos, auditoría y estados de salud. El acceso se protege mediante roles globales y un gate cliente, pero el backend mantiene la autorización real.

Esta unificación resolvio un problema practico: mantener dos aplicaciones Next.js con autenticación, traducciones, estilos, pipeline y despliegue duplicado aumentaba el coste del proyecto. Con una única web, los administradores acceden desde la misma superficie de despliegue y las rutas administrativas siguen estando separadas logicamente.

## 10.8 Sincronización entre clientes

La sincronización se apoya en tres mecanismos:

- GraphQL para estado consultable y mutaciones de negocio.
- REST para acciones operativas de escáner y webhooks.
- Phoenix Channels para eventos en tiempo real, como revocaciones de tickets o tokens.

En la práctica, esto permite que un cambió administrativo afecte a la operación de puerta. Si se cancela una entrada o se revoca un scanner token, los dispositivos online reciben el evento por canal y actualizan su estado local. Los dispositivos offline lo reciben al sincronizar o refrescar caché.

## 10.9 Experiencia de usuario por perfil

La arquitectura de clientes responde a perfiles distintos. El comprador necesita descubrir eventos, entender precio y disponibilidad, completar compra, recibir tickets y mostrar un QR claro en la puerta. Para este perfil, la aplicación debe minimizar friccion: búsqueda, detalle del evento, selección de entradas, confirmación, ticket y soporte básico. La complejidad criptográfica queda oculta; el usuario no necesita saber que existe TOTP, solo que su entrada cambia y es más segura.

El gestor de eventos necesita controlar publicacion, ventas, venues, estadísticas y operación de puerta. Su experiencia se divide entre escritorio y móvil. En web puede gestionar datos con más espacio: formularios, tablas, filtros, auditoría y configuración. En mobile-manager necesita acciones rapidas: seleccionar evento, activar scanner, ver estado de conexión, escanear, interpretar resultado y sincronizar. La misma persona puede usar ambos entornos, pero no para las mismas tareas.

El operador de puerta tiene un contexto aún más exigente. Trabaja con ruido, colas, poca luz, presion y posibles fallos de red. Por eso la pantalla de scanner debe ser inmediata: cámara visible, estado online/offline, resultado grande, color claro, haptica, mensaje corto y accesibilidad. Un error técnico largo no ayuda en puerta; debe guardarse para soporte. La UI operativa debe responder a la pregunta: entra o no entra?

El administrador de backoffice tiene otro objetivo: supervisión y soporte. Necesita ver usuarios, compañías, auditoría, salud del sistema y posibles incidencias. No debería tener flujos mezclados con compra. Por eso `/backoffice/*` queda protegido y separado. Aún estando dentro de la misma app Next.js, su modelo mental es distinto: no compra tickets, gobierna la plataforma.

En producto, `mobile-user` y `mobile-manager` permanecen separadas: un comprador no debería cargar pantallas de escáner ni tokens de puerta; un manager no necesita marketplace como flujo principal durante el evento. Esa separación reduce superficie de ataque y simplifica permisos. Para la **defensa del TFG**, `mobile-demo` unifica ambos recorridos en una sola app Expo, desbloqueando funciones de manager según `companyRoles` del usuario autenticado, sin sustituir el diseño de dos apps en un despliegue comercial.

En términos de accesibilidad, la plataforma contempla textos legibles, estados no dependientes solo del color, touch targets adecuados y `prefers-reduced-motion` en web (ver §15.19). En scanner, la accesibilidad exige feedback inmediato y mensajes cortos. En backoffice, tablas escaneables y filtros razonables.

La experiencia de usuario es parte de la arquitectura: el diseño visual debe comunicar estado online/offline, rotación del QR y salud de la API sin obligar a leer documentación interna.

## 10.10 App móvil de demostración (`mobile-demo`)

`apps/mobile-demo` se añadió en la fase final (mayo 2026) como **superficie única para la defensa**, no como reemplazo de las apps de producto. Reutiliza los mismos contratos: GraphQL para cuenta, eventos, compra y tickets; REST de escáner para activacion, verificación y sync; Channels para revocaciones. La UI adopta estetica liquid-glass coherente con la landing y el backoffice.

**Alcance funcional:**

- Registro e inicio de sesión contra la API local.
- Listado y detalle de eventos; compra demo con orden real y confirmación via webhook mock Stripe (`/api/v1/webhooks/stripe` con `payment_intent.succeeded`), sin SDK nativo de Stripe en el móvil.
- Visualización de ticket y QR dinámico TOTP.
- Banner o aviso cuando `/health` de la API no responde.
- Modo manager condicionado a roles de compañía: activacion de escáner con token (`FEST01`, etc.), validación online/offline y cola de sincronización.

**Limitaciones explicitas (no inventar más):** orientada a localhost/LAN y dev client; no publicacion en stores en esta entrega; no sustituye la cobertura E2E automatizada de las apps de producto.

```mermaid
flowchart LR
    subgraph demo [mobile-demo]
        C[Flujo consumidor]
        M[Flujo manager / scanner]
    end
    API[Phoenix API]
    C -->|GraphQL purchase + webhook mock| API
    M -->|REST scanner + Channels| API
```

**Explicación sencilla:** una sola app en el móvil del tribunal para comprar una entrada y escanearla después, demostrando que el backend “grande” sostiene todo.

## 10.11 Web: experiencia de defensa (liquid-glass, i18n, salud API)

La web unificada recibio en mayo 2026 un pase visual **liquid-glass** (glassmorphism) en landing (`/`), dashboard y `/backoffice/*`: utilidades CSS (`liquid-glass`, `gradient-border`, `mesh-gradient`), animaciones con Framer Motion bajo `MotionConfig` y política global de `prefers-reduced-motion`. Se añadió internacionalizacion de secciones de marketing, banner global de salud de API (`/health` con store compartido para evitar doble polling) y banner de **consentimiento de cookies** alineado con RGPD (cap. 11.10).

La landing de marketing expone hero animado, catálogo de eventos y mensajes de confianza; el backoffice comparte layout, sidebar y dashboard con cache `cache-and-network` para reducir latencia percibida en desarrollo. Los detalles de bugs corregidos (secciones invisibles con reduced motion, bucles de refresh, ruido de red en localhost) se documentan en §15.19.

## 10.12 Flujo de defensa recomendado

El guion operativo completo vive en `docs/DEMO_SCRIPT.md` y `docs/MOBILE_DEMO_CHEATSHEET.md`. Resumen para la memoria:

1. Ejecutar `start_demo` con Docker y seeds.
2. Comprobar `http://localhost:3000` y banner de API en verde.
3. Entrar como usuario demo (`javier.moreno@gmail.com`), comprar entrada en web o `mobile-demo`, abrir QR.
4. Entrar como manager (`pablo.ruiz@nochesdeverano.es`), activar escáner con token `FEST01`, escanear QR válido.
5. Opcional: cortar red, escanear en offline, reconectar y mostrar sync.
6. Mostrar `/backoffice` con superadmin para auditoría o salud del sistema.

Las credenciales detalladas se listan en el anexo 19 para no repetir contraseñas en el cuerpo principal.

# 11. Seguridad, privacidad y antifraude

## 11.1 Autenticación

ZENY usa JWT RS256 con access tokens de vida corta y refresh tokens rotables. En web, los tokens sensibles se manejan mediante cookies httpOnly; en móvil se usa almacenamiento seguro. Las contraseñas se almacenan con bcrypt y coste mínimo 12.

## 11.2 Autorización

El modelo combina roles globales y roles por compañía. Un usuario puede ser `USER`, `SUPPORT` o `SUPERADMIN` globalmente, y a la vez `COMPANY_ADMIN` o `MANAGER` dentro de una compañía. Las mutaciones con alcance empresarial verifican membresía antes de ejecutar acciones.

## 11.3 Auditoría

Las acciones sensibles se registran: cambios de rol, bloqueos, operaciones de backoffice, escaneos, revocaciones y eventos de seguridad. La auditoría permite reconstruir decisiones y detectar abuso.

## 11.4 OWASP

El proyecto aplica medidas frente al OWASP Top 10 (Open Web Application Security Project, 2021):

| Riesgo | Mitigación |
|---|---|
| Broken access control | RBAC, middleware Absinthe, comprobacion de compañía |
| Cryptographic failures | RS256, bcrypt, AES-256-GCM, TLS en producción |
| Injection | Ecto queries parametrizadas, changesets, sanitización |
| Security misconfiguration | Headers, ForceSSL, introspección GraphQL restringida |
| Vulnerable components | Dependabot, auditorias, CI |
| Identification failures | 2FA, lockout, refresh rotation |
| SSRF/logging issues | Validadores de URL y sanitización de logs |

## 11.5 Autenticación, RBAC, validación y rate limiting

La autenticación combina varios mecanismos porque cada superficie tiene riesgos distintos. En web, las cookies `httpOnly` reducen exposición de tokens frente a XSS. En móvil, el almacenamiento seguro del dispositivo evita guardar credenciales en texto plano. En backend, los access tokens tienen vida corta y los refresh tokens se rotan para reducir el impacto de una filtración. Las contraseñas se almacenan con bcrypt y coste mínimo 12, evitando hashes rápidos no adecuados para credenciales humanas.

El modelo RBAC se divide en roles globales y roles por compañía. Un `SUPERADMIN` opera a nivel plataforma, mientras que `COMPANY_ADMIN` y `MANAGER` actuan dentro de una compañía concreta. Esta separación es esencial: un gestor puede tener permisos sobre un evento de su empresa sin poder acceder a datos de otros tenants. El control se aplica en backend, no solo en menus de la interfaz.

La validación de entrada se ejecuta en dos capas. En cliente, zod o validadores equivalentes ayudan a mejorar experiencia y mostrar errores rápidos. En servidor, Ecto changesets son la defensa real: normalizan, validan y rechazan datos inválidos antes de persistir. Las consultas a base de datos se realizan mediante Ecto y parámetros, evitando interpolacion SQL manual.

El rate limiting protege login, OTP, webhooks, búsquedas y endpoints sensibles. Hammer con backend Redis permite compartir contadores entre procesos y nodos, lo que encaja con despliegues horizontales. El backend Redis de Hammer se describe como un wrapper sobre Redix para usar Redis como almacenamiento de contadores de rate limit, con consideraciones sobre pipelining y conexiones (ExHammer, s. f.). En ZENY esto encaja con la necesidad de limitar intentos sin depender de memoria local de un único nodo.

La protección anti-scraping no se resuelve con una única técnica. Combina límites por IP, por usuario, por endpoint, auditoría de patrones sospechosos y degradación de búsqueda cuando hay abuso. En ticketing esto tiene impacto directo: un bot que acapara inventario no solo degrada rendimiento, también afecta a la equidad de compra.

## 11.6 Modelo de amenazas y superficie de ataque

La ciberseguridad de ZENY se aborda desde un modelo de amenazas, no como una coleccion de controles aislados. El sistema contiene activos con valor económico y personal: cuentas, sesiones, datos de compañías, eventos, órdenes, tickets, secretos TOTP, scanner tokens, logs de escaneo, webhooks de pago, claves de proveedores y configuración de infraestructura. Proteger solo el login sería insuficiente; un atacante podría buscar abuso en compra, webhooks, GraphQL, scanner offline, backoffice o almacenamiento móvil.

| Activo | Riesgo principal | Impacto | Control principal |
|---|---|---|---|
| Cuenta de usuario | Robo de credenciales | Acceso a tickets y datos personales | bcrypt, lockout, 2FA, refresh rotation |
| Cuenta admin/backoffice | Escalada de privilegios | Acceso masivo a datos y operaciones | RBAC global, auditoría, gates backend |
| Compañía/tenant | Acceso cruzado | Filtracion entre organizadores | `company_id`, roles por compañía, queries filtradas |
| Orden de compra | Manipulacion de estado | Tickets activados sin pago | Webhooks firmados, idempotencia, estados explicitos |
| Ticket | Duplicación o reventa fraudulenta | Pérdida económica y conflicto en puerta | TOTP, scan logs, revocación, first-scan-wins |
| Scanner token | Dispositivo comprometido | Validaciones indebidas | Token separado, hash en DB, alcance por evento |
| Caché offline | Exfiltracion | Validación fraudulenta o análisis de tickets | AES-256-GCM, almacenamiento seguro, scope mínimo |
| API GraphQL | Query costosa o abuso | Degradación de servicio | Profundidad/complejidad, rate limit, Dataloader |
| Webhook externo | Evento falso o repetido | Pago duplicado o activacion indebida | Firma, timestamp, idempotencia, workers |
| Secretos | Filtracion de claves | Compromiso transversal | Variables seguras, no logging, rotación |

Aplicando STRIDE, las amenazas se pueden agrupar así:

| Categoría STRIDE | Ejemplo en ZENY | Mitigación |
|---|---|---|
| Spoofing | Suplantar usuario o scanner | JWT RS256, scanner tokens separados, verificación OAuth |
| Tampering | Manipular payload de QR o webhook | Firmas, TOTP, HMAC de proveedor, validaciones servidor |
| Repudiation | Negar una acción de scan o admin | Audit logs, request id, scan logs inmutables |
| Information disclosure | Filtrar PII, tickets o secretos | Minimización, SecureStore, cookies `httpOnly`, no logs sensibles |
| Denial of service | Saturar login, búsqueda o GraphQL | Rate limits, query limits, caché, degradación controlada |
| Elevation of privilege | Manager accede a otra compañía | RBAC backend, checks de membresía, aislamiento por tenant |

El proyecto se alinea conceptualmente con OWASP Top 10, OWASP API Security Top 10 y OWASP ASVS. Top 10 ayuda a razonar sobre categorías de riesgo conocidas; API Security Top 10 aterriza amenazas propias de APIs; ASVS sirve como guía de controles verificables para autenticación, sesión, autorización, validación y configuración (OWASP Foundation, 2023a, 2023b).

## 11.7 Seguridad API, GraphQL, webhooks y clientes móviles

GraphQL aporta flexibilidad, pero también cambia la superficie de ataque. Un endpoint único puede resolver queries muy distintas, por lo que no basta con proteger rutas. ZENY aplica autenticación por contexto, autorización por resolver/caso de uso, límites de profundidad y complejidad, paginación cursor-based y Dataloader para evitar N+1. En producción, la introspección debe restringirse o deshabilitarse cuando no sea necesaria. Los errores devueltos al cliente deben ser estructurados, pero no revelar trazas, queries internas ni detalles de infraestructura.

| Riesgo GraphQL | Control |
|---|---|
| Query demasiado profunda | Límite de profundidad antes de ejecutar resolvers |
| Query muy costosa | Análisis de complejidad y coste por conexiones |
| N+1 | Dataloader y consultas agregadas |
| Datos de otro tenant | Checks de `company_id` y membresía en contexto |
| Enumeracion | Errores genericos y rate limit |
| Mutaciones sensibles | Autenticación, RBAC, auditoría e idempotencia |

Los webhooks de pago son otra superficie crítica porque llegan desde sistemas externos. La regla de seguridad es no confiar en el cuerpo de la petición hasta verificar firma, timestamp, proveedor y repetición. Después de aceptar un webhook, el procesamiento debe ser idempotente y asíncrono: responder rápido al proveedor y delegar efectos a un worker. Así se evitan timeouts, duplicados y activaciones dobles de tickets.

```mermaid
sequenceDiagram
    participant Provider as Proveedor pago
    participant API as Webhook REST
    participant Verify as Verificación firma
    participant Idem as Idempotencia
    participant Job as Oban worker
    participant DB as PostgreSQL

    Provider->>API: evento firmado
    API->>Verify: validar firma, timestamp y proveedor
    Verify-->>API: válido / inválido
    API->>Idem: comprobar event_id
    Idem-->>API: nuevo / repetido
    API->>Job: encolar procesamiento
    API-->>Provider: 200 OK
    Job->>DB: transición de order/tickets
```

En web, la seguridad se apoya en cookies `httpOnly`, CSRF para acciones sensibles, CSP, sanitización de entradas y no uso de `localStorage` para tokens sensibles. En móvil, las credenciales deben almacenarse en SecureStore/Keychain/Keystore, y la app debe tolerar refresh token expirado, revocación de sesión y pérdida de conectividad. Para scanner, la app manager usa una via de autenticación separada: el scanner token no debe poder consultar perfil, cambiar roles ni operar como usuario completo.

Las guías OWASP Mobile Application Security Verification Standard son útiles como referencia para almacenamiento seguro, criptografía local, comunicación de red y protección de secretos en apps móviles (OWASP Foundation, 2024). En ZENY esto se traduce en no guardar secretos en AsyncStorage plano, no registrar tokens en logs, validar certificados TLS en entornos reales y limitar la información incluida en el QR.

## 11.8 Privacidad, secretos, auditoría e incident response

ZENY trata datos personales y operativos: nombre, email, sesiones, compras, eventos, tickets y logs de actividad. La estrategia de privacidad se basa en minimización y separación de responsabilidades. El QR no necesita contener nombre, email ni precio; el scanner no necesita actuar como usuario; el backoffice no debe devolver más datos de los necesarios; y los logs deben eliminar o enmascarar tokens, secretos, emails completos cuando sea posible y payloads sensibles.

La gestión de secretos incluye claves JWT, `SECRET_KEY_BASE`, secretos de webhook, claves OAuth, claves de pago, credenciales SMTP/SMS/push y secretos TOTP. Estos valores no deben aparecer en repositorio, capturas, logs, errores ni documentación pública. En demo se pueden usar credenciales falsas o de test, pero la memoria debe dejar claro que producción requiere rotación, segregación por entorno y control de acceso.

| Secreto | Riesgo | Práctica recomendada |
|---|---|---|
| JWT private key | Emisión de tokens falsos | Gestión por entorno, rotación, permisos mínimos |
| Refresh tokens | Secuestro de sesión | Almacenados como hash, rotación e invalidación |
| Stripe/webhook secret | Eventos falsos | No logging, rotación y verificación de firma |
| OAuth client secret | Suplantación de app | Variables protegidas y redirect URIs estrictos |
| TOTP ticket secret | Falsificación de tickets | Cifrado/almacenamiento seguro y acceso restringido |
| Scanner token | Validaciones indebidas | Hash en DB, scope por evento y revocación |

La auditoría no se limita a depurar. Es un control de seguridad y de soporte. Debe responder quién hizo qué, cuándo, desde dónde, sobre qué recurso y con qué resultado. ZENY registra cambios de rol, operaciones de backoffice, eventos de autenticación, acciones sobre compañías, revocaciones, escaneos y webhooks. La auditoría debe ser resistente a manipulación desde la aplicación: no se debe exponer una mutación que borre logs sensibles sin procedimiento administrativo y sin dejar rastro.

Un plan mínimo de incident response para ZENY incluiría:

1. **Detección.** Alertas por errores, intentos de login, picos de scans fallidos, webhooks inválidos o cambios administrativos raros.
2. **Contención.** Revocar sesiones, scanner tokens, claves de proveedor o acceso de usuarios afectados.
3. **Erradicación.** Corregir configuración, cerrar endpoint, parchear dependencia o rotar secreto.
4. **Recuperación.** Restaurar servicio, comprobar integridad de órdenes/tickets y monitorizar recurrencia.
5. **Lecciones aprendidas.** Documentar causa raíz, impacto, controles fallidos y medidas preventivas.

Este plan es proporcional al TFG. No convierte la plataforma en un sistema certificado, pero demuestra que la seguridad se entiende como ciclo de vida: diseño, implementación, operación, respuesta y mejora continua. Las guías de identidad digital de NIST SP 800-63B aportan criterios útiles sobre autenticadores, sesiones y gestión de credenciales (National Institute of Standards and Technology, 2024).

## 11.9 Seguridad por capas y escenarios de abuso

La seguridad de ZENY se plantea como defensa en profundidad. No hay una única barrera que resuelva todo. Si falla un control, otro debe reducir el impacto. La primera capa es transporte: HTTPS, HSTS y configuración segura en producción. La segunda es identidad: contraseñas con bcrypt, JWT RS256, refresh rotation, 2FA y bloqueo ante abuso. La tercera es autorización: roles globales, roles por compañía, scanner tokens separados y comprobación de membresía. La cuarta es validación: Ecto changesets, zod en cliente, sanitización y SQL parametrizado. La quinta es operación: logs, auditoría, métricas, alertas y respuesta a incidentes.

En autenticación, el riesgo más obvio es fuerza bruta. Rate limiting por IP, usuario y endpoint reduce intentos automatizados. Account lockout evita que un atacante pruebe credenciales indefinidamente contra una cuenta concreta. 2FA limita el impacto de contraseñas filtradas. OAuth simplifica login, pero introduce otro riesgo: confiar en claims externos sin validar issuer, audience, firma, expiración y email verificado. Por eso la federación no debe ser "aceptar lo que diga el proveedor"; debe ser una validación formal del token.

En autorización, el riesgo principal es escalada horizontal. Un manager de una compañía podría intentar consultar eventos, órdenes o scan logs de otra. La defensa es comprobar `company_id` y rol en cada caso de uso, no solo ocultar botones en frontend. El frontend mejora experiencia, pero no es frontera de seguridad. La API debe rechazar por sí misma operaciones fuera de contexto.

GraphQL aporta un escenario particular de abuso: queries caras. Un atacante puede construir consultas anidadas que fuerzan muchos resolvers. La mitigación combina límites de profundidad, complejidad, paginación cursor, Dataloader y timeouts razonables. Además, los errores no deben revelar trazas internas. La API puede decir que una operación no está autorizada o que el input es inválido, pero no debe filtrar estructura de tablas, secretos ni stack traces.

Los webhooks tienen otro patrón de ataque. Como vienen de terceros, pueden ser falsificados o reintentados. La defensa es validar firma, timestamp, proveedor, idempotencia y estado interno. Un webhook de pago no debe activar tickets solo porque su JSON parezca correcto. Debe demostrarse que procede del proveedor esperado y que no ha sido procesado ya.

El escáner exige aislamiento especial. Si alguien obtiene un scanner token, el daño debe limitarse al evento y permisos de ese token. Por eso no debe servir como JWT de usuario completo. La revocación por Channels ayuda cuando el dispositivo está online. En offline, la mitigación es caché con expiración, descarga lo más cercana posible al evento, registro local y sincronización posterior. El modo offline no elimina todos los riesgos; los hace gestionables.

En privacidad, el QR debe contener lo mínimo. No necesita nombre, email, DNI, precio ni datos de pago. Un QR visto por terceros no debe revelar identidad del comprador. La app y el backend deben tratar tokens, secretos TOTP y caché como material sensible. En móvil, el almacenamiento seguro es obligatorio para secretos persistentes. En logs, los valores sensibles deben enmascararse.

Respecto a DDoS, el enfoque realista para el TFG es arquitectónico. Un ataque de capa 7 contra login, búsqueda, GraphQL o webhooks puede saturar CPU, base de datos o colas. Las mitigaciones son: CDN/proxy cuando exista despliegue público, rate limiting temprano, caché para lecturas, límites GraphQL, separación de endpoints de scanner, validación de firma antes de trabajo caro, colas para procesos no interactivos y degradación controlada. En la puerta del evento, el scanner offline reduce dependencia del API pública: aunque el marketplace reciba tráfico alto, la validación local puede continuar.

La seguridad no termina al implementar controles. Debe existir una rutina de revisión: dependencias actualizadas, auditoría de secretos, pruebas de inyección, verificación de cabeceras, revisión de permisos, simulación de incidentes y documentación de respuesta. En una empresa real, esto se complementaría con pentesting, bug bounty, DPA, registro de actividades de tratamiento y acuerdos con proveedores. En el alcance del TFG, se documenta la arquitectura y las medidas proporcionadas.

Explicación sencilla: no se deja una puerta grande con un candado. Se ponen varias puertas: login, permisos, validaciones, límites, logs y respuesta. Si alguien fuerza una, todavía tiene que superar las demás. Esa es la diferencia entre seguridad como adorno y seguridad como diseño.

## 11.10 Consentimiento de cookies y transparencia RGPD en web

En mayo 2026 se incorporó un banner de consentimiento de cookies en la web unificada (`feat(web): add GDPR cookie consent banner`). El componente informa al visitante, permite aceptar o rechazar categorías no esenciales y deja constancia antes de activar scripts de analítica o marketing. Técnicamente es un control de capa de presentación: no sustituye la exportación o borrado de datos personales que el backend ya expone para solicitudes GDPR, pero alinea la experiencia pública con el principio de transparencia del Reglamento (UE) 2016/679.

**Explicación sencilla:** antes de rastrear al usuario en la web pública, se le pregunta. Los datos sensibles de cuenta y tickets siguen protegidos por login, cifrado y políticas de backend descritas en el capítulo 16.

# 12. Sistema de tickets TOTP y validación offline

## 12.1 Generación del ticket

Cada ticket activo tiene un secreto asociado. El cliente genera un código TOTP temporal y lo incluye en un QR junto con metadatos necesarios para que el escáner identifique el ticket. El secreto no debe viajar en el QR.

## 12.2 Validación online

En online, el backend verifica:

1. Autenticidad del scanner token.
2. Existencia del ticket.
3. Estado del ticket.
4. Correspondencia del código TOTP.
5. Pertenencia al evento.
6. Duplicidad de uso.
7. Registro de scan log.

## 12.3 Validación offline

Antes del evento, el escáner descarga una caché cifrada con información verificable. Durante el evento:

1. Lee el QR.
2. Calcula la ventana TOTP esperada.
3. Busca el hash en la caché local.
4. Comprueba si el ticket ya se uso en ese dispositivo.
5. Muestra resultado.
6. Guarda scan log local.
7. Sincroniza cuando vuelve la red.

```mermaid
flowchart LR
    A[Activar escáner] --> B[Descargar caché cifrada]
    B --> C[Desconectar red]
    C --> D[Escanear QR]
    D --> E{Hash/TOTP válido?}
    E -->|Si| F{Ya usado localmente?}
    F -->|No| G[Marcar válido y guardar scan log]
    F -->|Si| H[Mostrar duplicado]
    E -->|No| I[Mostrar inválido/no cache]
    G --> J[Sincronizar al recuperar conexión]
    H --> J
    I --> J
```

## 12.4 Conflictos

El conflicto principal aparece cuando dos escáneres offline validan el mismo ticket. La política first-scan-wins se basa en timestamp y auditoría: el primer escaneo aceptado queda como válido; los demás se registran como conflicto. Esta decisión es simple, explicable y compatible con operaciones reales.

## 12.5 Estructura interna del paquete TOTP

El paquete `packages/totp` concentra funciones criptograficas y utilidades compartidas para no duplicar la lógica entre backend y aplicaciones móviles. Conceptualmente se divide en cuatro responsabilidades:

| Responsabilidad | Función dentro del sistema |
|---|---|
| Generacion TOTP | Crear códigos temporales a partir de secreto y tiempo |
| Verificación TOTP | Comprobar código recibido con tolerancia de ventana |
| Caché offline | Mantener hashes de tickets disponibles para evento |
| Cola de scans | Registrar intentos offline, deduplicar y sincronizar |

La razón para aislar este paquete es que el algoritmo no pertenece a una pantalla concreta. Lo consume el QR del usuario, el scanner de manager y la validación del sistema. Si cada aplicación implementara su versión, sería fácil introducir diferencias de ventana temporal, codificación o payload.

## 12.6 Payload del QR dinámico

El QR dinámico no debe contener datos personales ni secretos en claro. La estructura conceptual del payload incluye versión, identificador de ticket, código temporal y una pista de dispositivo o contexto. La versión permite evolucionar el formato sin romper scanners antiguos; el identificador permite localizar ticket; el código temporal impide que una captura antigua siga siendo válida.

El diseño evita incluir información innecesaria como nombre, email o precio. En puerta, el scanner necesita decidir si una entrada es válida, no conocer todos los datos del comprador. Esta minimización reduce impacto si alguien visualiza el QR o intercepta una lectura.

## 12.7 Ventanas temporales y reloj del dispositivo

TOTP depende del tiempo. Si el reloj del dispositivo del usuario o del scanner esta muy desajustado, pueden aparecer falsos negativos. Para reducir este problema, el scanner puede aceptar una ventana pequeña alrededor del intervalo actual, por ejemplo el pasó anterior y el siguiente. Esta tolerancia no debe ser amplia: cuanto mayor sea la ventana, más tiempo permanece útil una captura.

En un evento real se recomienda:

- Revisar hora automática del dispositivo.
- Evitar dispositivos con reloj manual incorrecto.
- Probar un ticket antes de abrir puertas.
- Registrar falsos negativos para analizarlos después.

## 12.8 Caché offline cifrada

La caché offline contiene información suficiente para validar entradas sin llamar al servidor. Por ello se trata como material sensible. El diseño exige cifrado AES-256-GCM en almacenamiento seguro del dispositivo y descarga restringida a scanners autorizados. Un dispositivo no debe descargar caches de eventos que no gestiona.

La cache no convierte al scanner en servidor completo. Su función es responder a una pregunta limitada: si un QR corresponde a un ticket válido para ese evento y si localmente no ha sido usado ya. Las decisiones definitivas se consolidan en servidor al sincronizar.

## 12.9 Sincronización posterior

Al recuperar conectividad, la app envia los scans pendientes. Cada registro debe incluir identificador del ticket, timestamp, scanner, resultado local y datos suficientes para deduplicar. El servidor aplica la regla first-scan-wins y conserva los conflictos. Este punto es importante: ocultar conflictos haria que el sistema pareciera más limpio, pero sería menos auditable.

```mermaid
sequenceDiagram
    participant Scanner as Scanner offline
    participant Queue as Cola local
    participant API as API
    participant DB as PostgreSQL
    participant Audit as Auditoría

    Scanner->>Queue: Guardar scan pendiente
    Scanner->>API: syncScans(pendientes)
    API->>DB: Buscar estado oficial
    alt primer scan válido
        API->>DB: Marcar ticket usado
        API->>Audit: Registrar validación
        API-->>Scanner: synced valid
    else ticket ya usado
        API->>Audit: Registrar conflicto
        API-->>Scanner: synced conflict
    end
    Scanner->>Queue: Marcar como sincronizado
```

## 12.10 Revocación en tiempo real

La revocación permite invalidar entradas o tokens de scanner. Cuando el dispositivo está online, Phoenix Channels propaga el evento al canal del evento. Cuando esta offline, la revocación se aplica en el siguiente refresco o sincronización. Esta diferencia debe explicarse claramente: el modo offline garantiza continuidad, pero no puede recibir información nueva mientras no tenga red.

Por ello, la operativa recomendada antes del evento es descargar cache lo más tarde posible dentro de un margen razonable. Así se reduce la posibilidad de trabajar con información obsoleta. Durante el evento, los dispositivos que mantengan conexión reciben cambios más rápido que los que operen completamente offline.

## 12.11 Fundamento algoritmico y seguridad del TOTP

TOTP deriva de HOTP. HOTP usa HMAC con un secreto compartido y un contador; TOTP sustituye el contador por una fraccion de tiempo. En la práctica, el tiempo Unix se divide por un pasó, habitualmente 30 segundos, y ese valor se usa como contador temporal. El verificador calcula el código esperado para la ventana actual y, si se permite tolerancia, para una o dos ventanas cercanas. Esta tolerancia compensa pequeños desfases de reloj, pero aumenta la vida útil de una captura, por lo que debe mantenerse limitada.

En autenticación tradicional, el usuario lee un código de seis digitos y lo introduce manualmente. En ZENY, el patrón se adapta: la app genera un payload QR que contiene identificador de ticket, versión del formato y código temporal. El secreto nunca debe viajar en el QR. El scanner usa el ticket o caché autorizada para comprobar si el código temporal es coherente con el secreto o con un hash verificable preparado previamente.

La seguridad depende de varias capas:

| Capa | Riesgo | Mitigación |
|---|---|---|
| Secreto del ticket | Robo o filtración | Almacenamiento seguro y no inclusión en QR |
| Payload QR | Captura de pantalla | Caducidad por ventana temporal |
| Reloj del dispositivo | Falsos negativos | Tolerancia pequeña y recomendaciones operativas |
| Caché offline | Exfiltracion del dispositivo | AES-256-GCM y alcance por evento/scanner |
| Sync offline | Doble validación | Cola local, deduplicación y first-scan-wins |
| Revocación | Dispositivo sin red | Channels en online y refresco/sync al recuperar conexión |

Esta aproximacion no pretende convertir el dispositivo móvil en una autoridad absoluta. La autoridad final sigue siendo el servidor cuando hay conectividad o cuando se sincronizan escaneos. El modo offline es una concesion operativa controlada: mantiene la puerta funcionando, pero conserva evidencia para reconciliar después.

## 12.12 Operativa completa del scanner online/offline

La operativa del scanner empieza antes del evento. Un manager autorizado genera o activa un scanner token para un evento concreto. Ese token no es una cuenta completa; es una credencial limitada para operar en puerta. Durante la activacion, el dispositivo registra su contexto y descarga la información necesaria para validar: datos del evento, ventana de validez, entradas permitidas, hashes o material verificable, configuración de expiración y metadatos mínimos. Esta descarga debe producirse mediante canal autenticado y almacenarse cifrada en el dispositivo.

La caché offline se diseña para equilibrar continuidad y riesgo. Si contiene demasiada información, una filtración sería grave. Si contiene poca, el scanner no podría funcionar sin red. Por eso el payload del QR no incluye datos personales y la cache debe limitarse al evento, al scanner y a una ventana temporal. AES-256-GCM aporta confidencialidad e integridad del blob cifrado: no solo oculta contenido, también detecta manipulación. En móvil, la clave o material derivado debe guardarse con mecanismos seguros de plataforma, como Keystore o Keychain mediante las abstracciones disponibles.

En modo online, el flujo es directo. El operador escanea el QR; la app parsea payload, comprueba versión y formato; envia petición al backend con scanner token, ticket id o identificador equivalente, TOTP temporal y contexto; el backend válida token, evento, estado del ticket, ventana TOTP y duplicidad; registra `scan_log`; devuelve resultado; y si procede emite broadcast para otros scanners. Esta ruta permite aplicar revocaciones recientes y detectar duplicados globales en tiempo real.

En modo offline, el flujo cambia. La app no puede preguntar al servidor, así que valida contra la caché local. Comprueba que la caché no esté expirada, que el QR tenga formato válido, calcula el hash con `ticketId`, `eventId` y el pepper protegido dentro de la caché cifrada, verifica que ese hash existe en la caché y confirma que el ticket no se haya usado ya en el propio dispositivo. Si se acepta, crea un registro local pendiente con timestamp, ticket, evento, scanner, resultado y modo offline. Si se rechaza, también conviene guardar evidencia mínima del intento. La ausencia de red no debe significar ausencia de trazabilidad.

La cola local de sincronización es la pieza que convierte el offline en un sistema reconciliable. Cada scan pendiente tiene un identificador local y un estado `synced` o equivalente. Al recuperar conexión, la app envia lotes al backend. El servidor procesa cada scan de forma idempotente: si ya recibio ese scan, no lo duplica; si es nuevo, lo compara con el estado actual; si hay conflicto, lo marca. Esta idempotencia evita errores por reintentos, cortes de red o doble pulsacion.

El conflicto más importante es doble validación offline. Imaginemos dos puertas sin internet y dos personas con copia del mismo QR dentro de la ventana temporal. Si ambos scanners aceptan localmente, el servidor no puede evitar el hecho físico a posteriori. Lo que si puede hacer es ordenar los eventos por timestamp, aceptar el primero como válido y registrar el segundo como conflicto. Esta regla first-scan-wins es sencilla, auditable y defendible. Alternativas como "rechazar ambos" perjudicarian al usuario legítimo; "aceptar ambos" ocultaria fraude.

El reloj del dispositivo es una variable sensible. TOTP depende del tiempo. Si el móvil tiene hora desviada, puede producir falsos rechazos. Por eso el sistema permite una tolerancia pequeña de ventanas cercanas, pero no demasiado amplia. Aumentar tolerancia mejora usabilidad ante relojes imprecisos, pero aumenta la vida útil de capturas. La recomendación operativa es sincronizar dispositivos antes del evento y monitorizar rechazos por desfase.

El formato del payload QR debe versionarse. Incluir una versión permite evolucionar campos sin romper scanners antiguos. El payload puede contener versión, ticket id, event id, código temporal y contexto no sensible. No debe contener secreto TOTP, nombre del comprador, email, precio, datos de pago ni roles. Cuanto más contenido tenga el QR, más información revela una captura. La seguridad se basa en que el QR sea útil para validar, no para transportar identidad completa.

La revocación introduce una tension inevitable. Online, el backend puede invalidar ticket o scanner y avisar por Phoenix Channels. Offline, el dispositivo no puede saberlo hasta reconectar. La mitigación no es negar esta realidad, sino gestionarla: caches con expiración, refresco antes del evento, scope por evento, logs locales, sync posterior y procedimientos para incidencias. En eventos de alto riesgo, se recomendaria obligar a refrescar caché cada cierto tiempo o mantener al menos un canal de conectividad dedicado en puertas principales.

La app de manager debe presentar resultados de forma clara. Un operador en puerta no puede interpretar mensajes técnicos largos bajo presion. Necesita estados inmediatos: válido, ya usado, revocado, no pertenece al evento, cache expirada, sin conexión, pendiente de sync o error. Estos estados deben tener color, haptica y accesibilidad, pero el texto técnico completo queda para logs o soporte. La experiencia de scanner es un ejemplo de interfaz donde velocidad y claridad importan más que decoracion.

El paquete `packages/totp` actúa como núcleo compartido para funciones puras: generación TOTP, verificación, payload QR, hash caché y cola offline. Esta separación permite probar invariantes sin depender de cámara, servidor o interfaz. Es una decisión importante: la criptografía y reglas de offline deben ser verificables en aislamiento. La app móvil integra esas funciones con almacenamiento, conectividad y UI; el backend integra la autoridad final y persistencia.

Explicación sencilla: el QR cambia cada poco tiempo. Si hay internet, el scanner pregunta al servidor y este decide. Si no hay internet, el scanner usa una lista cifrada descargada antes, apunta todo lo que hace y luego rinde cuentas al servidor. Así se evita que una mala cobertura pare la entrada al evento, pero sin renunciar a auditoría.

# 13. Pruebas, calidad y verificación

## 13.1 Estrategia

La calidad en ZENY no se reduce a “hay tests”. Se diseña una **pirámide** que combina pruebas rapidas cerca del código, pruebas de contrato entre capas y pruebas E2E que simulan un usuario real en navegador. El objetivo es que cada sistema (API, web, móviles, paquete TOTP) tenga evidencia de que su lógica crítica se comporta como se documenta, sin afirmar certificaciones de producción que no se hayan medido.

Capas principales:

- **Unitarias:** funciones puras, changesets, stores Zustand, componentes aislados.
- **Integración:** ConnCase GraphQL HTTP completo, webhooks, scanner REST, Channels.
- **Property-based (StreamData):** invariantes TOTP, colas offline, idempotencia.
- **E2E (Playwright):** flujos web y backoffice sobre stack Docker + API + Next.js.
- **Gates estáticos:** `mix credo --strict`, `mix compile --warnings-as-errors`, `nx affected` lint/typecheck.

**Explicación sencilla:** primero se comprueba que cada pieza funciona sola; después que hablan bien entre si; al final, que una persona puede registrarse, entrar y administrar sin romper nada.

## 13.2 Property-based testing y dominios críticos

Las rutas donde un solo ejemplo manual engaña —ventanas TOTP, payloads QR, deduplicación de sync, rotación de refresh— se cubren con StreamData en backend y, en móvil manager, property tests de cifrado de caché. La documentación interna del proyecto (`CONTEXT.md`) recoge del orden de **70 property tests** en backend junto a la suite ExUnit más amplia.

**Explicación técnica:** una propiedad dice “para cualquier entrada válida en este rango, el verificador nunca acepta un código de la ventana anterior”; el generador busca contraejemplos.

**Explicación sencilla:** en lugar de probar tres códigos QR a mano, el ordenador prueba miles de combinaciones de tiempo y secreto.

## 13.3 Gates finales y CI

Los gates de merge incluyen compilación sin warnings, Credo estricto, tests backend, tests Nx en frontends y workflow de calidad para `mobile-demo`. Nx `affected` limita CI a proyectos tocados por un cambió. Esto no garantiza ausencia total de bugs, pero impide integrar regresiones evidentes.

## 13.4 Pirámide de pruebas

```mermaid
flowchart TB
    subgraph e2e [E2E - Playwright 27 tests]
        E1[Web pública y dashboard 10]
        E2[Backoffice 17]
    end
    subgraph mid [Integración y property]
        I1[GraphQL ConnCase]
        I2[Scanner REST]
        P1[StreamData TOTP y sync]
    end
    subgraph base [Unitarias]
        U1[ExUnit contextos]
        U2[Jest web 105]
        U3[Jest mobile-user 87]
        U4[Jest mobile-manager 42]
    end
    base --> mid
    mid --> e2e
```

## 13.5 Tests E2E con Playwright

ZENY usa [Playwright](https://playwright.dev/) contra la **web unificada** en `http://localhost:3000`, incluido el namespace `/backoffice/*` (ya no hay app admin en el puerto 3001). La documentación operativa `docs/E2E_TESTING.md` describe **27 tests** agrupados así:

| Suite | Archivos principales | Cantidad | Que válida |
|---|---|---:|---|
| Web pública y dashboard | `e2e/web/auth.spec.ts`, `events.spec.ts`, `profile.spec.ts` | 10 | Registro, login, búsqueda/filtros de eventos, perfil, guards de auth |
| Backoffice | `e2e/backoffice/admin-auth.spec.ts`, `audit-logs.spec.ts`, `companies.spec.ts`, `events-manager.spec.ts` | 17 | Login admin, listados, filtros de auditoría, empresas, ciclo publicar/archivar evento |

**Condiciones de ejecución:** Docker (PostgreSQL, Redis, Meilisearch), API con `ecto.setup` y seeds E2E, web en desarrollo. Playwright usa `workers: 1` para evitar interferencias de rate limiting cuando varios tests autentican desde la misma IP.

**Estado documentado en repositorio:** `CONTEXT.md` y `E2E_TESTING.md` registran **27/27 passing** tras la unificación del backoffice. Antes de la defensa conviene re-ejecutar `pnpm exec playwright test` con el stack levantado y adjuntar captura o log en el anexo.

**Explicación sencilla:** un robot abre Chrome, hace clic como un usuario y comprueba que la web y el panel de admin hacen lo que prometen.

## 13.6 Cobertura y verificación por sistema

La cobertura mide que líneas de código ejecutan al menos un test. No sustituye E2E, pero detecta módulos muertos. Objetivo de proyecto: **≥80 %** en backend y frontends en rutas críticas (auth, tickets, pagos, scanner).

| Sistema / superficie | Herramienta | Evidencia de tests (sesión documentada) | Cobertura de líneas |
|---|---|---|---|
| API Phoenix | ExUnit + StreamData | `CONTEXT.md`: **1235 tests**, 0 fallos con Docker y DB activos; en esta memoria, `mix test.fast` sin Docker reporto fallos de sandbox (no inválida el diseño) | Objetivo ~80 % con ExCoveralls; informe completo requiere `mix coveralls.json` con DB |
| Web unificada | Jest | **105 tests**, 11 suites, verde (mayo 2026) | Objetivo ≥80 %; medir con `nx run web:test --coverage` |
| mobile-user | Jest | **87 tests**, 16 suites, verde | Objetivo ≥80 % |
| mobile-manager | Jest | **42 tests**, 11 suites, verde | Objetivo ≥80 %; property tests de cache |
| mobile-demo | Jest + CI workflow | Gate en GitHub Actions; suite en evolución | Complementar con guion manual de defensa |
| `packages/totp` | Jest (passWithNoTests si vacio) / ExUnit en BE | Lógica compartida validada en backend y manager | Crítico para offline &lt;50 ms objetivo |

### Matriz prueba ↔ sistema (cada pieza funciona)

| Sistema | Unit / integration | Property | E2E automatizado | Demo / manual |
|---|---|---|---|---|
| API dominios | ExUnit contextos, GraphQL ConnCase | StreamData | Indirecto via web | GraphiQL, seeds |
| Web + dashboard | Jest componentes/libs | — | Playwright `e2e/web` (10) | `start_demo` |
| Backoffice | Jest layouts/rutas | — | Playwright `e2e/backoffice` (17) | Cuentas admin anexo |
| mobile-user | Jest 87 | — | No (matiz) | Expo dev |
| mobile-manager | Jest 42 + totp | Cache crypto | No (matiz) | Scanner en recinto |
| mobile-demo | CI + Jest parcial | — | No | `DEMO_SCRIPT.md` |
| TOTP / scanner | BE + paquete totp | Sí | Parcial via web | Offline demo |

**Limitación honesta:** no hay Playwright sobre Expo. La confianza en móvil combina tests unitarios, property tests del escáner y guion de defensa con `mobile-demo`.

## 13.7 Matriz de pruebas por riesgo

| Riesgo | Tipo de prueba | Evidencia esperada |
|---|---|---|
| Login inseguro | Unit/integration | Tokens emitidos, expiración, refresh, lockout |
| Permisos multi-tenant | Integration | Manager no accede a compañía ajena |
| Doble venta | Unit/integration | Transacción con bloqueo y decremento atomico |
| Webhook duplicado | Unit/integration | Idempotencia conserva estado correcto |
| QR copiado | Property/unit | TOTP expira y solo tolera ventana definida |
| Red caída en puerta | Manual/integration | Escáner offline valida y encola scans |
| Reconexión | Integration/property | Sync aplica first-scan-wins |
| UI administrativa | E2E Playwright | `/backoffice/*` protegido y navegable (17 tests) |
| Accesibilidad | Manual/test + reduced motion | Labels, contraste, `prefers-reduced-motion` |

## 13.8 Limitaciones de verificación

Las pruebas de carga k6 en `infrastructure/load-tests/` estan preparadas pero **no ejecutadas** contra un entorno desplegado equivalente a producción. Las métricas de 50.000 usuarios concurrentes o API p99 &lt;300 ms siguen siendo objetivos de diseño. La cobertura ExCoveralls del backend debe tomarse de un informe generado con base de datos viva, no de estimaciones de documentos antiguos.

## 13.9 Plan de aceptacion de demo

La demo académica necesita pruebas de aceptacion comprensibles. No basta con que el sistema compile; debe poder demostrarse ante tribunal con datos estables y flujos claros. La siguiente matriz define casos que deberían ejecutarse antes de exportar el PDF final o preparar la defensa.

| Caso | Pasos | Resultado esperado | Evidencia |
|---|---|---|---|
| Arranque local | Levantar dependencias, API y web | Servicios accesibles y health checks correctos | Captura de terminal o checklist |
| Login usuario | Iniciar sesión con usuario demo | Token válido y acceso a cuenta | Pantalla de perfil |
| Marketplace | Buscar evento y abrir detalle | Evento visible con datos coherentes | Captura web |
| Compra demo | Seleccionar ticket y confirmar flujo test | Orden creada y ticket activo o flujo simulado documentado | Orden/ticket visible |
| QR dinámico | Abrir ticket en app usuario | QR visible y rotación temporal | Captura o grabacion |
| Activacion scanner | Usar token de scanner | Dispositivo autorizado para evento | Pantalla manager |
| Scan online | Escanear ticket con red | Resultado válido y scan log registrado | Respuesta UI/log |
| Scan duplicado | Reintentar mismo ticket | Resultado usado/conflicto | Pantalla/error |
| Modo offline | Desconectar red y escanear cache | Validación local y cola pendiente | Indicador offline |
| Sync posterior | Recuperar red | Escaneos sincronizados y conflictos resueltos | Log o pantalla |
| Revocación | Revocar ticket/token online | Scanner conectado recibe actualización | Evento Channel |
| Backoffice | Acceder como admin | Usuarios/empresas/auditoría protegidos | Pantalla `/backoffice/*` |

Cada caso debe poder explicarse en dos niveles: que ve el usuario y que ocurre técnicamente. Por ejemplo, al escanear offline el usuario ve "válido" o "pendiente de sincronizar"; técnicamente la app compara contra caché cifrada, marca uso local y guarda un evento para enviar al servidor cuando vuelva la red.

## 13.10 Estrategia de rendimiento y carga

El rendimiento en ZENY se enfoca por escenarios. No todas las partes del sistema tienen el mismo patrón de carga:

| Escenario | Patrón de carga | Riesgo | Mitigación |
|---|---|---|---|
| Venta de entradas | Ráfagas al publicar evento | Sobreventa, timeouts, pagos duplicados | Transacciones, idempotencia, Redis, workers |
| Búsqueda de eventos | Muchas lecturas y filtros | Carga sobre PostgreSQL | Meilisearch y fallback controlado |
| Login/OTP | Intentos repetidos | Fuerza bruta | Rate limit, lockout y auditoría |
| GraphQL dashboard | Queries anidadas | N+1 y query costosa | Dataloader, límites y paginación |
| Webhook pago | Reintentos externos | Doble activacion | Firma, idempotencia y Oban |
| Scanner online | Muchas validaciones cortas | Latencia en puerta | Endpoint REST especializado y queries directas |
| Scanner offline | Sin red | Estado obsoleto | Caché cifrada y sync posterior |

La prueba de carga ideal se ejecutaría contra un entorno dedicado, no contra el portátil de desarrollo. Debería incluir:

1. Dataset de eventos, ticket types, usuarios y tickets similar a un evento real.
2. Escenario de búsqueda pública con usuarios anonimos.
3. Escenario de compra con orden pendiente, pago simulado y webhook.
4. Escenario de escaneo online con validaciones concurrentes.
5. Escenario de GraphQL dashboard con paginación y filtros.
6. Medición de p50, p95, p99, errores, saturación DB, Redis, CPU y memoria BEAM.
7. Comparación antes/después de caché, Dataloader e índices.

**Explicación sencilla.** Rendimiento no significa que "va rápido" en una prueba pequeña. Significa saber que partes se saturan, que datos se miden y que hace el sistema cuando muchos usuarios compran o entran al evento al mismo tiempo.

## 13.11 Rendimiento, escalabilidad y operación

La estrategia de rendimiento de ZENY se basa en reducir trabajo innecesario y ubicar cada carga en el componente adecuado. PostgreSQL conserva la verdad transaccional, Redis absorbe caché, rate limiting y coordinación ligera, Meilisearch se encarga de búsqueda textual, Oban procesa trabajos diferidos y Phoenix Channels comunica eventos en tiempo real. Esta distribución evita que una única capa cargue con todo.

Dataloader es una pieza clave en GraphQL. El problema N+1 aparece cuando una consulta pide una lista de entidades y, por cada entidad, se ejecuta otra consulta para una relación. Por ejemplo, consultar eventos y luego venue, compañía o tipos de entrada de cada uno puede multiplicar accesos a base de datos. Dataloader agrupa identificadores y resuelve relaciones por lotes dentro del mismo ciclo. El resultado esperado es menos consultas, menos latencia y menor carga sobre PostgreSQL.

Redis se usa con patrón cache-aside. La aplicación consulta primero cache para datos adecuados; si no hay entrada, consulta fuente de verdad, guarda resultado y responde. Este patrón exige invalidación cuidadosa: cachear eventos publicados puede mejorar marketplace, pero si un evento se modifica hay que invalidar o actualizar. Redis también encaja con rate limiting porque permite contadores temporales por IP, usuario o endpoint. En idempotencia, una clave Redis de vida limitada evita procesar dos veces una operación crítica.

Meilisearch descarga búsquedas de texto y filtros orientados a experiencia de usuario. Buscar eventos por nombre, ciudad, categoría o fecha no debería forzar siempre consultas complejas en PostgreSQL. Sin embargo, la búsqueda no debe ser un punto único de fallo. Si Meilisearch no está disponible, el sistema puede degradar a búsqueda básica en PostgreSQL. Esa respuesta será menos potente, pero evita una caída total del marketplace.

Oban permite diferir trabajo que no debe bloquear la respuesta principal: emails, webhooks, expiración de órdenes, limpieza de tokens, procesado de imágenes, notificaciones o tareas de mantenimiento. Los reintentos son importantes porque proveedores externos fallan. Un correo puede reintentarse; una orden expirada puede procesarse por cron; un webhook puede quedar registrado aunque tarde en completarse. La cola convierte fallos transitorios en procesos recuperables.

El pooling protege recursos limitados. PostgreSQL no debe recibir conexiones ilimitadas; Phoenix/Ecto gestiona pool de conexiones. Los clientes HTTP hacia proveedores externos también deben tener timeouts y pools razonables. En la BEAM, crear procesos ligeros es barato, pero no elimina límites de base de datos, red o servicios externos. La escalabilidad real se consigue midiendo cuellos de botella y configurando pools según carga.

La API se diseña como stateless en lo posible. Si las sesiones y cache viven fuera del proceso, se pueden levantar varias réplicas de API detrás de un proxy. Los workers pueden escalarse por separado si hay muchos jobs. El scanner reduce dependencia del backend en momentos críticos mediante caché offline. Esta combinación permite una ruta de escalado: primero optimizar monolito modular, luego separar réplicas y workers, y solo más tarde extraer servicios si los datos lo justifican.

La observabilidad convierte rendimiento en información accionable. Prometheus recoge métricas; Grafana permite paneles; Jaeger ayuda a seguir trazas; Sentry captura errores; logs estructurados permiten correlacionar request id, usuario, evento o scanner. Un runbook debe explicar que hacer ante sintomas: alta latencia, jobs acumulados, Redis caido, Meilisearch caido, errores de webhook o saturación de base de datos.

La memoria distingue cuatro niveles: objetivos, diseño preparado, evidencias locales y producción pendiente. Los objetivos incluyen validación online rápida, offline muy rápida y API con baja latencia. El diseño preparado son Dataloader, índices, Redis, Meilisearch, Oban, pooling y observabilidad. Las evidencias locales son pruebas y verificaciones ejecutadas en desarrollo o demo. La producción pendiente exige pruebas reproducibles en infraestructura equivalente, con dominios, certificados, claves reales y carga representativa.

Esta distinción evita una afirmacion peligrosa: no se dice "ZENY soporta 50.000 usuarios concurrentes en producción" como hecho certificado si no se adjunta prueba actual. Se dice que la arquitectura esta preparada para evolucionar hacia ese objetivo y que existen mecanismos razonables para medirlo y mejorarlo. En ingeniería, prometer sin medir no es rigor; es marketing.

# 14. Resultados

## 14.1 Resultados funcionales

| Resultado | Estado |
|---|---|
| Backend API completo | Alcanzado |
| Autenticación y RBAC | Alcanzado |
| Gestión de compañías y eventos | Alcanzado |
| Búsqueda con Meilisearch | Alcanzado |
| Ticket lifecycle | Alcanzado |
| Scanner online/offline | Alcanzado |
| Phoenix Channels para revocación | Alcanzado |
| Web unificada con backoffice en :3000 | Alcanzado |
| Apps móviles de producto (user + manager) | Alcanzado |
| App `mobile-demo` para defensa unificada | Alcanzado |
| Script `start_demo` y guías DEMO_START | Alcanzado |
| Suite E2E Playwright 27 tests (web + backoffice) | Documentado 27/27; re-ejecutar antes de defensa |
| Despliegue local/NAS documentado | Alcanzado |

## 14.2 Resultados técnicos

El proyecto demuestra una arquitectura moderna y coherente: backend funcional, clientes tipados, dominio persistente, seguridad, observabilidad y operaciones. Las decisiones tecnologicas estan alineadas con los requisitos: concurrencia para picos, transacciones para tickets, cache para latencia, búsqueda especializada para eventos y offline-first para escáner.

## 14.3 Trazabilidad de requisitos principales

| Grupo de requisitos | Resultado implementado o documentado |
|---|---|
| Registro, login y sesiones | Auth con JWT RS256, refresh tokens, sesiones y revocación |
| Seguridad de cuenta | 2FA TOTP, OTP telefonico, bloqueo, OAuth y reset password |
| RBAC | Roles globales y roles por compañía |
| Gestión de usuario | Perfil, avatar, preferencias, sesiones, exportación y borrado |
| Compañías | CRUD, invitaciones, managers y logo |
| Eventos y venues | CRUD, visibilidad, búsqueda y filtros |
| GraphQL | Schema Absinthe, resolvers, errores y paginación |
| REST operativo | Scanner, activacion, verificación, sync y webhooks |
| Pagos | Compra con proveedor y webhooks idempotentes |
| Ticketing | Tipos de entrada, órdenes, tickets, estados y QR |
| Scanner | Online/offline, TOTP, caché cifrada, scan logs y revocación |
| Observabilidad | Logs, métricas, trazas, Sentry, health checks |
| Despliegue | Docker Compose, NAS documentado, K8s/Terraform como referencia |
| Internacionalizacion | Español/inglés en varias superficies |
| Documentación | Setup, arquitectura, despliegue, troubleshooting y TFG |

## 14.4 Resultado de arquitectura final

El cambió arquitectónico más visible en la fase final (mayo 2026) fue doble: (1) **backoffice integrado** en `apps/web` bajo `/backoffice/*`, sin servidor en el puerto 3001; (2) **`mobile-demo`** como app única de defensa, coexistiendo con `mobile-user` y `mobile-manager` como apps de producto ideal. El núcleo permanece la **API Phoenix**: todos los clientes son integraciones del mismo contrato GraphQL y REST.

La plataforma queda con una API, una web unificada, tres superficies móviles en el monorepo (dos de producto + una de demo) y scripts `start_demo` para levantar el stack académico. Se reducen puertos, pipelines duplicados y documentación contradictoria.

El segundo resultado clave sigue siendo el **scanner offline**: tokens de activacion, caché cifrada, QR dinámico, cola local, sync, first-scan-wins y Channels. Es el diferenciador frente a ticketing que solo válida online.

## 14.5 Resultado académico

Desde el punto de vista académico, el proyecto produce:

- Memoria técnica con estructura formal.
- Manual de usuario y operación.
- Anexos integrados en la memoria con notas técnicas y recomendaciones de exportación.
- Código organizado como monorepo.
- Evidencias de pruebas y planificación.
- Explicación de dificultades reales y decisiones de arquitectura.

La memoria no sustituye al repositorio. Resume, interpreta y justifica el trabajo, que es precisamente la función esperada de un TFG.

## 14.6 Lectura técnica y sencilla de resultados

Para defender el proyecto conviene poder explicar cada resultado en lenguaje técnico y en lenguaje sencillo:

| Area | Explicación técnica | Explicación sencilla |
|---|---|---|
| Backend | Phoenix organiza contexto, resolvers, REST, jobs, Channels y Ecto | Es el cerebro que decide, guarda y coordina todo |
| GraphQL | Contrato tipado para clientes con queries adaptadas | Cada app pide solo los datos que necesita |
| REST scanner | Endpoints pequeños para activar, verificar, refrescar caché y sincronizar | El scanner tiene una via rápida y directa |
| Tickets TOTP | Código temporal basado en secreto y ventana de tiempo | El QR cambia y una captura antigua deja de servir |
| Offline | Caché cifrada y cola local con reconciliación posterior | La puerta puede seguir funcionando sin internet |
| Pagos | Orden interna + proveedor + webhook firmado + idempotencia | El ticket no se activa solo porque el móvil diga que se pagó |
| Auditoría | Logs de acciones sensibles y scan logs | Se puede saber que pasó si hay una incidencia |
| Monorepo | Nx coordina dependencias entre API, web, apps y paquetes | Todo vive junto y los contratos no se rompen tan facilmente |
| Seguridad | RBAC, JWT, 2FA, rate limit, cifrado y OWASP | Hay varias barreras, no una sola cerradura |
| Pruebas | ExUnit + StreamData + Jest + Playwright 27 | Cada capa tiene tests; la web tiene robot de navegador |
| Demo | `start_demo` + `mobile-demo` | Un comando y una app para enseñar el flujo completo |

La verdad es que el resultado más importante no es una pantalla concreta, sino la coherencia entre capas. Un evento existe en base de datos, se expone por GraphQL, se muestra en web y móvil, permite comprar tickets, genera un QR y puede validarse en puerta. Esa cadena completa demuestra integración real.

## 14.7 Cumplimiento académico y DAM

La memoria cubre la estructura habitual exigida en una entrega académica: portada o datos de identificación, resumen, abstract, glosario, índice, introducción, justificación, fundamentación teórica, objetivos, planificación, metodología, arquitectura, implementación, pruebas, resultados, sostenibilidad, conclusiones, bibliografía y anexos. La exportación final a PDF debe generar índice paginado y aplicar formato oficial, pero el contenido base queda organizado en esta memoria.

| Requisito académico | Sección de la memoria | Evidencia |
|---|---|---|
| Descripción del proyecto | Capítulos 1 y 2 | Problema, contexto, diferenciación y sector |
| Fundamentación teórica | Capítulo 3 | Ticketing, TOTP, GraphQL, offline-first y antifraude |
| Objetivos | Capítulo 4 | Objetivo general, específicos y trazabilidad |
| Planificación | Capítulo 5 | Fases, cronograma, costes y riesgos |
| Metodología | Capítulo 6 | SDD, herramientas, calidad y uso responsable de IA |
| Arquitectura | Capítulos 7 y 8 | C4, stack, backend, integraciones y contratos |
| Base de datos | Capítulo 9 | ER, tablas, invariantes, migraciones e índices |
| Seguridad | Capítulos 11 y 12 | OWASP, STRIDE, TOTP, scanner y privacidad |
| Pruebas | Capítulo 13 | Estrategia, property-based, E2E, rendimiento y limitaciones |
| Resultados | Capítulo 14 | Resultados funcionales, técnicos y académicos |
| Conclusiones | Capítulo 17 | Aprendizaje, límites y futuras líneas |

Respecto al ciclo de Desarrollo de Aplicaciones Multiplataforma, ZENY demuestra competencias de programación mediante backend Phoenix, TypeScript, React, React Native y paquetes compartidos. No se limita a crear scripts aislados, sino que organiza dominios, casos de uso, contratos y pruebas. Las decisiones de arquitectura se justifican y se conectan con problemas reales.

En bases de datos, el proyecto usa PostgreSQL con migraciones, relaciones, constraints, índices, transacciones y modelos de consistencia. El diseño de tablas no es accidental: responde a identidad, multi-tenancy, eventos, órdenes, tickets, scanner y auditoría. Esto cubre modelado relacional, integridad y acceso a datos.

En desarrollo de interfaces, el proyecto incluye web pública, dashboard, backoffice y aplicaciones móviles. La web unificada bajo Next.js cubre navegación, formularios, protección de rutas y consumo de API. Las apps Expo cubren experiencia móvil, compra, QR, scanner, conectividad y almacenamiento local. La separación entre app de consumidor y app de manager demuestra criterio de producto.

En servicios y procesos, ZENY incorpora Oban, webhooks, emails, expiración de órdenes, caché, búsqueda, jobs y observabilidad. El proyecto no se limita a peticiones síncronas; contempla procesos asíncronos y fallos de proveedores externos. En sistemas, se documenta Docker Compose, NAS, Kubernetes/Terraform como referencia, health checks y monitoreo.

En lenguajes de marcas y documentación, la memoria usa Markdown, Mermaid y estructura exportable a PDF. Además, GraphQL SDL, JSON payloads, configuración YAML/TOML y documentación técnica forman parte del ecosistema. En empresa e iniciativa emprendedora, se analiza mercado, diferenciación, costes, sostenibilidad, empleabilidad, privacidad y modelo de negocio.

Para la defensa, el cumplimiento académico se debe presentar con humildad y contundencia. Humildad para reconocer que ZENY no es una empresa lista para operar con SLA real; contundencia para demostrar que el TFG cubre un ciclo de producto completo y técnicamente defendible. Esa combinación es la que da valor: no prometer humo, pero tampoco reducir el proyecto a un prototipo visual.

## 14.8 Métricas de calidad y pruebas

| Categoría | Cantidad documentada | Resultado en verificación de esta memoria |
|---|---|---|
| Backend ExUnit + StreamData | 1235 tests (`CONTEXT.md`, con Docker) | `mix test.fast` sin DB: fallos de sandbox; requiere stack local |
| Property tests backend | ~70 | Incluidos en cifra anterior |
| Jest web | 105 tests | Verde (mayo 2026) |
| Jest mobile-user | 87 tests | Verde |
| Jest mobile-manager | 42 tests | Verde |
| Playwright E2E | 27 (10 web + 17 backoffice) | 27/27 en `E2E_TESTING.md`; re-ejecutar antes de defensa |

**Explicación sencilla:** no solo “compila”; hay cientos de comprobaciones automáticas más un robot que usa la web como un humano.

### Análisis estático y seguridad en CI

Workflow [`.github/workflows/security.yml`](.github/workflows/security.yml) (según configuración del repositorio):

| Verificación | Herramienta | Estado en entrega |
|---|---|---|
| Análisis estático Elixir | Sobelow | Configurado en CI |
| Auditoría dependencias Hex | `mix_audit` | Configurado en CI |
| Análisis código JS/TS | CodeQL | Configurado en CI |
| Detección de secretos | TruffleHog | Configurado en CI |

Estas herramientas complementan revisión manual OWASP (cap. 11). No sustituyen pruebas funcionales ni pentest de campo.

## 14.9 Métricas de rendimiento (objetivos vs verificación)

| Métrica | Objetivo | Mecanismo | Estado de verificación |
|---|---|---|---|
| API p99 | &lt;300 ms | HPA, Dataloader, Redis, pool DB | Diseño; scripts k6 en `infrastructure/load-tests/` **no ejecutados** en staging |
| Validación offline | &lt;50 ms | Lookup local en caché/SQLite escáner | Tests unitarios `packages/totp` |
| Búsqueda full-text | &lt;100 ms | Meilisearch + fallback PostgreSQL | Tests integración locales |
| Usuarios concurrentes | 50.000 (diseño) | API stateless, HPA 3–20 pods | Teórico; sin corrida k6 documentada en esta memoria |
| Revocación | &lt;1 s | Phoenix Channel `scanner:EVENT_ID` | Tests integración |

**Nota:** no afirmar cumplimiento de 50k VUs o p99 en producción sin informe de carga reciente. La arquitectura está preparada; la medición queda como trabajo futuro (§17.4).

# 15. Problemas encontrados y soluciones aplicadas

## 15.1 Windows/WSL

El desarrollo backend en Windows presenta dificultades con Elixir, dependencias nativas y red. La solución fue ejecutar comandos `mix` mediante `bash run_in_api.sh`, aislar el entorno WSL y documentar gotchas como recompilación de `bcrypt_elixir`, port forwarding y diferencias de rutas.

## 15.2 Cambios de dependencias

El proyecto pasó por migraciones de Phoenix, Absinthe, Oban, Apollo Client, Next.js, React Native y Expo. Estas migraciones rompieron imports, presets de tests, cookies async y APIs de filesystem. La solución fue actualizar wrappers, documentar convenciones y reforzar typecheck/lint.

## 15.3 Unificación del backoffice

Inicialmente el backoffice era una app separada. Se migró a `apps/web` bajo `/backoffice/*` para reducir despliegues, compartir autenticación y eliminar duplicidad. Esto exigió revisar rutas, i18n, workflows, Docker, Kubernetes, Playwright y documentación.

## 15.4 Escáner offline

El reto conceptual fue validar tickets sin servidor sin comprometer seguridad. La solución combina QR temporal para el flujo normal, caché cifrada de hashes para offline, registro local y sincronización diferida. No se pretende que offline elimine todos los riesgos, sino que mantenga operación y trazabilidad incluso sin red.

## 15.5 Migración del backoffice

El proyecto empezó con una arquitectura que contemplaba web pública y backoffice como aplicaciones separadas. Esta separación era comprensible al inicio, pero en la fase final generaba duplicación: dos despliegues, dos superficies de autenticación, traducciones separadas, estilos repetidos, pipelines adicionales y documentación más difícil de mantener. La solución fue migrar el backoffice a `apps/web` bajo `/backoffice/*`.

La migración obligó a resolver rutas, layouts, traducciones, guards de autenticación, estado de sesión y referencias de infraestructura. El resultado fue una plataforma más simple de operar y más fácil de explicar en defensa.

## 15.6 Dependencias modernas

La actualización de dependencias introdujo cambios no triviales: Apollo Client 4 cambió rutas de importación, Next.js 16 introdujo APIs asíncronas en cookies y proxy, Expo y React Native modificaron configuraciones de pruebas y paquetes ESM como `@noble/ciphers` exigieron ajustes en Jest. Estos problemas son habituales en proyectos reales y no se resuelven solo leyendo documentación: requieren aislar error, actualizar imports, revisar configuración y ejecutar gates.

## 15.7 Estandarización de comandos y herramientas

El proyecto combina herramientas de Windows, WSL, Docker, Elixir, Node, Nx, Expo y GitHub Actions. Para reducir errores se estandarizaron comandos: backend mediante `bash run_in_api.sh`, tareas frontend mediante `pnpm exec nx`, infraestructura mediante Docker Compose y verificaciones con targets declarados. Esta disciplina evita que cada desarrollador ejecute comandos distintos y obtenga resultados diferentes.

## 15.8 Paginación y duplicados

Durante la fase de backoffice se detectaron problemas de paginación cursor-based en usuarios, compañías y tickets. Si una consulta no ordena de forma determinista, el cliente puede recibir elementos duplicados o saltarse registros al usar "cargar más". La corrección consistió en ordenar estrictamente por clave primaria y mantener cursores opacos coherentes. Este ejemplo demuestra por que la paginación no es un detalle visual, sino parte del contrato de datos.

## 15.9 Salud, CORS y redes locales

Los entornos WSL2 y navegador pueden introducir latencias o restricciones CORS que no aparecen en pruebas unitarias. Se ajustaron cabeceras de health check y timeouts de paneles para evitar falsos negativos en dashboards. La lección fue clara: una demo necesita tolerar el entorno real de ejecución, no solo el ideal.

## 15.10 ForceSSL y tests

La seguridad de transporte es necesaria en producción, pero puede romper pruebas si se activa sin distinguir entorno. El ajuste de ForceSSL permitió mantener seguridad sin generar fallos artificiales en test. Esta clase de problema ilustra el equilibrio entre configuración segura y experiencia de desarrollo reproducible.

## 15.11 Documentación desactualizada

La fase final evidenció un riesgo común: la documentación puede quedar por detrás del código. Tras la unificación del backoffice, varios documentos históricos seguían reflejando la arquitectura anterior. Para la entrega académica se optó por crear documentos nuevos en `.tfg`, basados en las fuentes reales (`STACK`, `CONTEXT`, `ROADMAP`, `.kiro`) y sin borrar los documentos existentes. Así se preserva el historial del proyecto y se entrega una memoria coherente con el estado final.

## 15.12 Decisiones técnicas clave

Durante el proyecto se tomaron decisiones que funcionan como ADRs, aunque no todas se conservaran en un archivo formal separado. La memoria las resume porque explican el diseño final:

| Decisión | Alternativas | Justificación |
|---|---|---|
| Elixir/Phoenix para backend | Node.js, Go, Java/Spring, Rust | Concurrencia BEAM, supervisión, Channels y productividad en dominio concurrente |
| GraphQL como API cliente | REST puro | Clientes con necesidades de datos distintas y contratos tipables |
| REST para scanner/webhooks | GraphQL para todo | Payloads operativos, firma, versionado y compatibilidad externa |
| TOTP frente a QR estático | QR estático, NFC, código propietario | Estándar conocido, rotación temporal y menor riesgo por capturas |
| Monorepo Nx | Polyrepo | Cambios coordinados entre API, web, apps y paquetes compartidos |
| Phoenix Channels | Polling, SSE, MQTT | Comunicación bidireccional de baja latencia para revocaciones |
| Oban | Exq, cola externa, cron manual | Persistencia en PostgreSQL, reintentos y menor infraestructura adicional |

Estas decisiones no son universales. En otro equipo o escala, Go o Rust podrían ser preferibles para servicios concretos de muy bajo nivel; Svelte o Astro podrían ser válidos para una web más editorial; y una arquitectura de microservicios podría tener sentido si los dominios tuvieran equipos independientes. En este TFG se priorizó coherencia, explicabilidad y capacidad de terminar una plataforma completa.

## 15.13 Retos específicos de Windows y WSL

El entorno Windows/WSL aportó problemas reales de ingeniería. El backend Elixir se ejecuta mejor en entorno Linux, pero el desarrollo visual, los IDEs, Android Studio y parte del tooling móvil viven en Windows. Esta separación obliga a cuidar rutas, puertos, variables de entorno y dependencias nativas.

Los problemas más relevantes fueron:

1. **Rutas Windows frente a rutas Linux.** Un path `C:\Users\...` no existe dentro de WSL como tal; debe mapearse a `/mnt/c/...`.
2. **Dependencias nativas.** Librerías como bcrypt pueden requerir compilación y herramientas diferentes según entorno.
3. **Port forwarding.** Un servicio que escucha dentro de WSL puede no ser accesible igual desde navegador, emulador o app móvil.
4. **Watchers y filesystem.** Herramientas de frontend y backend pueden comportarse distinto en discos Windows montados en WSL.
5. **Scripts reproducibles.** El helper `run_in_api.sh` evita ejecutar `mix` directamente desde PowerShell y reduce errores de entorno.

Esta experiencia es relevante para el TFG porque demuestra que un proyecto real no termina al escribir código. Hay que conseguir que el equipo pueda arrancarlo, probarlo y explicarlo sin depender de pasos ocultos.

## 15.14 Optimizaciones de rendimiento aplicadas o previstas

El rendimiento se aborda desde la arquitectura, no solo desde microoptimizaciones. La primera defensa es evitar trabajo innecesario. GraphQL puede caer en N+1 si cada resolver consulta relaciones una a una; por eso se usa Dataloader o consultas agrupadas. La búsqueda textual se deriva a Meilisearch para no convertir PostgreSQL en un buscador general. Redis se usa como cache-aside y coordinador de operaciones de baja latencia.

| Problema | Estrategia |
|---|---|
| N+1 en GraphQL | Dataloader y resolvers controlados |
| Lecturas frecuentes | Cache-aside con Redis |
| Búsqueda textual | Meilisearch con indexacion asíncrona |
| Trabajos lentos | Oban workers y reintentos |
| Picos de compra | Idempotencia, locks/reservas y escalado horizontal |
| Scanner offline | Lookup local y sincronización posterior |

Las métricas de cobertura de líneas (ExCoveralls, Istanbul) deben tomarse de informes generados con base de datos y flags de coverage activos; ver cap. 13.6. Esta sección se centra en decisiones de rendimiento, no en duplicar la tabla de tests.

## 15.15 Análisis de riesgos del proyecto

La gestión de riesgos se divide en riesgos técnicos, operativos, de seguridad, legales y académicos. Esta clasificación ayuda a no confundir un error de programación con un problema de despliegue o una limitación de alcance.

| Riesgo | Probabilidad | Impacto | Mitigación | Plan de contingencia |
|---|---|---:|---|---|
| Caida de red en puerta | Alta | Muy alto | Scanner offline, caché cifrada, sync posterior | Operar en modo offline y sincronizar tras evento |
| Doble escaneo offline | Media | Alto | Cola local, scan logs, first-scan-wins | Marcar conflicto y revisar auditoría |
| Sobreventa de tickets | Media | Muy alto | Transacciones, locks, reservas temporales | Liberar órdenes expiradas y auditar inventario |
| Webhook falso | Media | Muy alto | Firma HMAC/proveedor, timestamp, idempotencia | Rechazar, alertar y rotar secreto si procede |
| Webhook repetido | Alta | Medio | Idempotency key/event id | Responder 200 si ya procesado sin repetir efectos |
| Robo de sesión | Media | Alto | Cookies `httpOnly`, SecureStore, refresh rotation | Revocar sesiones y forzar login |
| Compromiso scanner | Baja/media | Alto | Token por evento, hash en DB, revocación | Revocar token y refrescar caches online |
| DDoS / abuso | Media | Alto | Rate limits, CDN/proxy, caché, degradación | Bloquear patrones, escalar, modo degradado |
| Fuga de secretos | Baja | Crítico | Variables de entorno, no logging, rotación | Rotar claves y revisar logs/auditoría |
| Error migración DB | Media | Alto | Migraciones pequeñas, backup, staging | Rollback de despliegue y migración correctiva |
| Fallo proveedor pago | Media | Alto | Estados pendientes, reintentos, webhooks | Mantener orden pendiente y reconciliar |
| Fallo push/email | Media | Bajo/medio | Jobs asíncronos y reintentos | No bloquear compra, avisar por otro canal |
| Incompatibilidad móvil | Media | Medio | Expo, pruebas en dispositivo, feature flags | Desactivar feature no crítica y documentar límite |
| Documento desactualizado | Alta | Medio | `.tfg` nuevo, README, revisión cruzada | Actualizar memoria antes de PDF |
| No alcanzar 40 páginas PDF | Baja/media | Alto académico | Memoria amplia y formato 1,5 | Revisar exportación y ajustar anexos |

Los riesgos de mayor prioridad son los que afectan al acceso al evento y al dinero: red en puerta, sobreventa, pagos, duplicación de tickets y credenciales. Los riesgos académicos importan para la entrega, pero no deben ocultar que el núcleo del sistema es transaccional y operativo.

## 15.16 DDoS, abuso y mitigaciones

Un DDoS intenta degradar la disponibilidad saturando recursos. En ZENY hay varias superficies: web pública, GraphQL, login, búsqueda, webhooks y scanner. OWASP describe que los ataques DoS pueden aparecer en distintas capas y requieren una metodología de defensa por capas, no una única regla (OWASP Cheat Sheet Series, s. f.).

| Superficie | Ataque posible | Mitigación preventiva | Respuesta durante incidente |
|---|---|---|---|
| Web pública | Muchas peticiones anonimas | CDN/proxy, caché, rate limit por IP | Activar modo cacheado o limitar rutas |
| GraphQL | Query profunda/costosa | Límites profundidad/complejidad | Bloquear query signature o cliente |
| Login | Fuerza bruta | Rate limit, lockout, backoff | Bloquear IP/rango y alertar |
| Búsqueda | Scraping masivo | Meilisearch, throttling, deteccion bots | Reducir respuesta o exigir auth |
| Webhooks | Flood falso | Firma antes de procesar, cola | Rechazar no firmados y aislar proveedor |
| Scanner REST | Ataque durante evento | Token de scanner, rate limit por evento | Priorizar tokens válidos y aislar red puerta |
| DB | Saturación indirecta | Cache, Dataloader, índices | Modo read-only parcial o degradación |

La mitigación realista para un TFG no es contratar toda una plataforma anti-DDoS, sino diseñar para que el sistema no sea frágil. Eso implica reducir trabajo por petición, rechazar temprano lo inválido, limitar queries, cachear lecturas, separar scanner de tráfico público y tener logs para saber que esta ocurriendo.

**Explicación sencilla.** Si muchas peticiones maliciosas llegan a la vez, no se debe dejar que todas alcancen la base de datos. El sistema debe parar golpes en la entrada: proxy, rate limit, validación de firma, límites GraphQL y cache.

## 15.17 Rollback, continuidad y recuperación

El rollback no se limita a "volver al commit anterior". En una aplicación con base de datos, pagos y tickets, revertir código sin pensar en datos puede empeorar el incidente. Por eso se distinguen varios niveles:

| Nivel | Ejemplo | Estrategia |
|---|---|---|
| Frontend | Error visual en web | Revertir despliegue web o desactivar feature |
| API stateless | Bug en resolver | Rollback de release API |
| Worker | Job falla | Pausar cola, corregir worker y reintentar |
| Base de datos | Migración defectuosa | Backup, migración correctiva, no rollback destructivo |
| Proveedor externo | Webhook mal configurado | Pausar procesamiento y reconciliar eventos |
| Scanner | App con bug en evento | Usar caché ya descargada o fallback manual |

La estrategia recomendada es blue-green o rolling deployment para API/web, migraciones compatibles hacia adelante y backups probados antes de cambios destructivos. En una migración segura se añade primero una columna nullable, se despliega código compatible, se rellena datos y solo después se endurecen constraints. Esto reduce ventanas de indisponibilidad.

Plan de recuperación ante incidente grave:

1. Declarar incidente y congelar despliegues no relacionados.
2. Identificar capa afectada: web, API, DB, pagos, scanner, proveedor.
3. Proteger datos: backup inmediato si hay sospecha de corrupcion.
4. Contener: desactivar feature flag, pausar worker o bloquear endpoint.
5. Recuperar servicio mínimo: lectura pública, scanner offline o compra pausada.
6. Reconciliar estados: órdenes pendientes, tickets activos, webhooks repetidos, scans.
7. Documentar causa raíz y acción preventiva.

En ZENY, la continuidad del scanner offline reduce el impacto de una caída de API durante el acceso al recinto. No elimina la necesidad de recuperación, pero da tiempo operativo: la puerta puede seguir funcionando y el servidor consolida después.

## 15.18 Retos de implementación y decisiones documentadas

Una memoria viva debe explicar fricciones reales. En ZENY, uno de los retos más persistentes fue el entorno Windows/WSL. Elixir, dependencias nativas, rutas, puertos y watchers pueden comportarse de forma distinta entre PowerShell y WSL2. El helper `run_in_api.sh` se consolido para ejecutar comandos `mix` desde el entorno correcto. Esta decisión evita errores invisibles, como compilar dependencias nativas en un entorno y ejecutar en otro.

Las dependencias nativas, especialmente criptografía y bcrypt, obligaron a documentar recompilaciones y herramientas de sistema. En proyectos con NIFs o librerías compiladas, "funciona en mi máquina" no es una garantía. La solución fue estandarizar comandos, recoger gotchas en `CONTEXT.md` y evitar hooks pesados que ejecutaran builds o tests lentos en momentos inadecuados.

El backoffice también genero una decisión importante. Al principio podía entenderse como aplicación separada, pero en la fase final se unifico dentro de `apps/web` bajo `/backoffice/*`. La ventaja fue reducir duplicación: autenticación, estilos, traducciones, despliegue y cliente API. El coste fue ordenar rutas, roles y layouts para que backoffice no contaminara páginas públicas ni dashboard. La decisión final favorece mantenibilidad y demo.

Next.js introdujo retos con APIs asíncronas, componentes server/client y cache. Algunas funciones que antes parecian síncronas requieren `await` o separación clara de responsabilidades. Esta friccion obligó a revisar imports, formularios, cookies y límites entre servidor y navegador. La lección fue que un framework moderno mejora productividad, pero exige entender su modelo mental; no basta con copiar componentes.

Apollo y el paquete `@zeny/api-client` resolvieron otro problema: operaciones GraphQL dispersas. Si cada pantalla define queries por su cuenta, el esquema se rompe de forma silenciosa. Centralizar operaciones y tipos permite detectar cambios antes. El coste es mantener codegen y paquetes compartidos, pero en un monorepo Nx ese coste esta controlado.

En mobile, Expo y React Native aceleran, pero no eliminan complejidad. Visión camera, SQLite, almacenamiento seguro, navegación con Expo Router, ESM en Jest, i18n y conectividad tienen matices. El scanner es una pantalla exigente: necesita cámara, estado offline, caché cifrada, feedback inmediato, accesibilidad y sincronización. No es una lista de componentes; es una herramienta operativa.

La decisión de TOTP sobre QR estático fue central. Un QR estático es fácil de implementar y mostrar, pero fácil de capturar. TOTP introduce complejidad: secretos, reloj, ventanas, payload versionado, verificación y tolerancia. Esa complejidad se justifica porque ataca el problema principal. Es un ejemplo de trade-off correcto: más dificultad técnica a cambió de más resistencia al fraude.

La decisión de Phoenix Channels sobre polling responde a revocación. Polling es simple, pero introduce latencia y carga repetitiva. Channels permiten avisar a scanners conectados cuando se revoca ticket o token. El coste es mantener conexión y manejar reconexiones. Para scanner online, ese coste tiene sentido porque la puerta necesita información reciente.

La decisión de property-based testing se justifica en dominios con invariantes. En autenticación, TOTP, QR, caché, sync y estados, probar solo ejemplos felices deja huecos. Las propiedades permiten expresar reglas: un código generado debe verificarse en su ventana; un QR expirado debe fallar; una cola no debe duplicar sync; una validación repetida debe dar resultado coherente. No sustituye a tests E2E, pero descubre errores que los casos manuales no cubren.

La documentación fue otro reto. Documentos históricos pueden quedar desactualizados cuando el proyecto avanza. Por eso se distingue entre `docs/TFG.md` como fuente técnica/histórica y `.tfg/Memoria_TFG_ZENY_APA.md` como memoria canónica de entrega. Esta separación evita reescribir todo el historial y permite que la entrega final sea coherente con el estado real.

Estas decisiones funcionan como ADRs distribuidos. La memoria las recoge para que el tribunal no vea solo el resultado, sino el razonamiento. Un TFG de software no se evalua unicamente por pantallas; se evalua por decisiones, trade-offs, pruebas, límites y capacidad de explicar por que el sistema esta construido así.

## 15.19 Pase visual liquid-glass, accesibilidad de motion y rendimiento en dev

Durante la fase final de pulido visual (mayo 2026) se aplico una estetica **liquid-glass** (glassmorphism) en la landing pública (`/`), el backoffice (`/backoffice/*`) y la demo móvil (`apps/mobile-demo`). Se anadieron utilidades CSS (`liquid-glass`, `gradient-border`, `mesh-gradient`, orbes animados) y animaciones con Framer Motion en web y `Animated` en React Native, respetando `prefers-reduced-motion`.

### Bug de secciones vacias con reduced motion

En landing, las secciones "Por qué elegir ZENY" y "Catálogo" quedaban invisibles cuando el sistema tenía activado `prefers-reduced-motion: reduce`. La causa fue usar `motion.div`/`motion.li` con `initial={{ opacity: 0 }}` sin transición efectiva: el contenido permanecía en opacidad cero. La solución fue renderizar un `div`/`li` estático cuando reduced motion está activo y ajustar `viewport.amount` en `whileInView` para evitar que las tarjetas no entren nunca en viewport.

### Warning de Framer Motion "Reduced Motion enabled"

El hook `useReducedMotion()` de Framer Motion emite un `warnOnce` en consola del navegador aunque `MotionConfig reducedMotion="user"` este configurado, porque ese hook no consulta el contexto global. Se sustituyo en `api-health-banner.tsx` por un hook local con `useSyncExternalStore` + `matchMedia`, alineado con el resto de componentes de landing.

### Lentitud percibida: refresh, backoffice y eventos

En desarrollo Windows/WSL2 se observaron:

- `POST /api/auth/refresh` entre 3 y 8 s (round trip Next.js → Phoenix en WSL).
- Bucle de reintentos: `AuthProvider` volvia a llamar `fetchRefresh` tras cada 401, amplificando la latencia.
- `Uncaught TypeError: network error` en `RootLayout` cuando Phoenix estaba caido o el fetch fallaba; el filtro dev solo silenciaba `AbortError`.
- Dashboard backoffice con `fetchPolicy: 'network-only'` en dos queries GraphQL, ignorando cache en cada visita.
- Doble polling de `/health`: `ApiHealthBanner` (cada 15 s) y `useHealthCheck` local en el dashboard.

Mitigaciones aplicadas:

1. Timeout de refresh en dev subido a 15 s (8 s en producción) y log de latencia si supera 2 s.
2. `refreshAttemptedRef` en `AuthProvider` para un solo intento silencioso por carga de página.
3. Handler `unhandledrejection` ampliado para `Failed to fetch` / `network error` en localhost.
4. Dashboard: `cache-and-network` en stats y actividad reciente.
5. Store compartido `useApiHealthStore` alimentado por `ApiHealthBanner` con un único fetch que parsea servicios (`api`, `database`, `redis`, `meilisearch`); el dashboard consume ese estado sin segundo poller.

Estas medidas mejoran la experiencia en demo local; en producción el objetivo sigue siendo API <300 ms p99 y refresh estable con cookies httpOnly.

## 15.20 Estrategia demo frente a apps de producto

Existen **tres** apps móviles en el monorepo, con roles distintos:

| App | Rol | Por qué existe |
|---|---|---|
| `mobile-user` | Producto ideal (comprador) | Separación de permisos y UX de consumidor |
| `mobile-manager` | Producto ideal (gestor/escáner) | Cámara, offline, scanner REST, Channels |
| `mobile-demo` | Defensa TFG | Demostrar integración API en una sola instalacion |

No se eliminaron las apps históricas: siguen como referencia de implementación y tienen suites Jest verdes (87 y 42 tests). La memoria y el guion de defensa priorizan `mobile-demo` + `start_demo` porque reducen friccion ante el tribunal. En un despliegue comercial se mantendrian apps separadas o se unificaria por decisión de producto, no por limitación del backend.

**Explicación sencilla:** el motor del coche es el backend; para la exposición se usa un coche de demostración que hace de comprador y de portero a la vez.

# 16. Sostenibilidad, empleabilidad y criterios transversales

## 16.1 Sostenibilidad

El proyecto contempla despliegue NAS para reducir costes cloud en la demo y reutilizar hardware existente. Docker permite ejecutar servicios con límites de CPU/memoria, evitando maquinas virtuales completas. El modo offline reduce dependencia de red durante validación y Redis/Meilisearch evitan cargas innecesarias sobre PostgreSQL.

## 16.2 Empleabilidad

ZENY evidencia competencias transferibles: backend Elixir/Phoenix, GraphQL, PostgreSQL, React Native, Next.js, DevOps, seguridad, testing, documentación y arquitectura. El proyecto puede incorporarse al CV técnico como una plataforma full-stack multiplataforma con foco en seguridad y sistemas distribuidos.

## 16.3 Correspondencia con criterios transversales (Proyecto Intermodular)

| Módulo | RA/CE relevante | Evidencia en ZENY |
|---|---|---|
| Lenguajes de marcas y sistemas de gestión de información | RA1, CE1.e, CE1.f | Markdown, YAML, JSON, GraphQL SDL, Docker Compose, GitHub Actions |
| Sistemas informaticos | RA2, CE2.e | Docker, WSL, NAS, scripts `start_demo`, despliegue |
| Bases de datos | RA2, CE2.b-d | PostgreSQL, Ecto, migraciones, índices, transacciones |
| Programación | RA4, CE4.b-g | Contextos Elixir, React, TypeScript, dominio ticketing |
| Entornos de desarrollo | RA4, CE4.f | Git, Nx, Conventional Commits, CI, quality gates |
| Digitalizacion aplicada a sectores productivos | RA2, CE2.a-d | Repo estructurado, `.kiro`, automatización, trazabilidad |
| Sostenibilidad aplicada al sistema productivo | RA2, CE2.a-d | NAS, contenedores, offline, eficiencia energetica |
| Itinerario personal de empleabilidad I | RA2, CE2.a-d | Competencias full-stack documentadas en §16.6 |
| Programación multimedia y dispositivos móviles | RA2, CE4.a-b | Expo, scanner, cámara, QR dinámico |
| Inglés profesional | RA4, CE4.a-d | Abstract, glosario bilingüe, keywords técnicas |
| Acceso a datos | RA4, CE4.e-f | Ecto, GraphQL resolvers, consultas parametrizadas |
| Sistemas de gestión y procesos | RA3, CE3.e-f | Backoffice, audit logs, Oban, métricas |
| Desarrollo de interfaces | RA4, CE4.c-e | Web pública, dashboard, backoffice, apps móviles |
| Programación de servicios y procesos | RA3, CE4.i-f | API Phoenix, Channels, Webhooks, concurrencia BEAM |
| Proyecto intermodular | RA5, CE5.a-d | Memoria APA, manual, defensa (`docs/PRESENTATION.md`, `docs/DEMO_SCRIPT.md`) |
| Itinerario personal de empleabilidad II | RA5, CE5.a-g | Viabilidad, mercado, costes, líneas futuras §17.4 |

## 16.4 Viabilidad empresarial

ZENY tiene un modelo SaaS orientado a organizadores de eventos. Las fuentes de ingresos posibles son:

- Comisión por entrada vendida.
- Comisión de servicio en reventa fan-to-fan (sin margen de especulación para el vendedor; ver §17.4).
- Artists Marketplace (comisión sobre merchandising de artistas).
- Wallet/pulseras NFC en recinto (hardware o servicio).
- Ingresos por colaboraciones con streaming, festivales o artistas.
- Plan mensual para organizadores con volumen alto.
- Servicios premium de analítica, soporte o marca blanca.

El coste principal inicial es desarrollo y mantenimiento. El coste variable depende de infraestructura, almacenamiento, emails/SMS, pasarela de pago y soporte. La arquitectura permite comenzar con despliegue contenido y escalar componentes según demanda: API, base de datos, Redis, buscador y colas pueden dimensionarse de forma independiente.

## 16.5 Impacto en sostenibilidad

La digitalización de entradas reduce papel, colas de impresion, transporte de material físico y procesos manuales. No obstante, el software también consume recursos: servidores, dispositivos, redes y almacenamiento. Por eso la sostenibilidad no se plantea como marketing, sino como equilibrio entre reducción de procesos físicos y uso responsable de infraestructura. Las medidas más relevantes son:

- Evitar duplicación de aplicaciones innecesarias.
- Usar caches y colas para reducir trabajo repetido.
- Dimensionar servicios según demanda real.
- Eliminar logs sensibles o excesivos.
- Mantener imágenes optimizadas y procesadas.

## 16.6 Empleabilidad y competencias profesionales

El proyecto demuestra competencias transferibles a entornos profesionales:

- Diseño de APIs GraphQL y REST.
- Modelado relacional con PostgreSQL.
- Seguridad aplicada: JWT, cookies, CSRF, rate limits, audit logs.
- Desarrollo web con Next.js y TypeScript.
- Desarrollo móvil con Expo y React Native.
- Arquitectura monorepo y paquetes compartidos.
- Pruebas unitarias, integración, E2E y property-based.
- Observabilidad con métricas, trazas y logs.
- Despliegue local, NAS y referencia cloud.
- Redacción técnica y defensa de decisiones.

Estas competencias son más valiosas que una lista de pantallas porque demuestran capacidad para construir, mantener y explicar un sistema completo.

## 16.7 Marco legal: RGPD y LOPDGDD

ZENY trata datos personales, por lo que debe analizarse bajo el Reglamento General de Protección de Datos de la Union Europea y la Ley Organica 3/2018 española. El RGPD establece principios como licitud, lealtad, transparencia, minimización, exactitud, limitación del plazo de conservacion, integridad, confidencialidad y responsabilidad proactiva (Parlamento Europeo y Consejo de la Union Europea, 2016). La LOPDGDD adapta el marco al ordenamiento español y regula garantías adicionales de derechos digitales (Jefatura del Estado, 2018).

| Categoría de dato | Ejemplo en ZENY | Finalidad | Medida |
|---|---|---|---|
| Identidad | Nombre, email, telefono opcional | Cuenta y comunicación | Minimización y verificación |
| Seguridad | Sesiones, IP, user-agent | Protección contra abuso | Retención limitada y auditoría |
| Compra | Órdenes, tickets, estado pago | Prestacion del servicio | Integridad y acceso restringido |
| Empresa | Datos de compañía, managers | Gestión SaaS | Aislamiento multi-tenant |
| Scanner | Scan logs, dispositivo, evento | Control de acceso y antifraude | Auditoría y pseudonimizacion si aplica |
| Marketing | Preferencias | Comunicaciones opcionales | Consentimiento/revocación |

Base juridica orientativa:

| Tratamiento | Base juridica probable | Comentario |
|---|---|---|
| Crear cuenta | Ejecución de contrato o medidas precontractuales | Necesario para prestar servicio |
| Comprar ticket | Ejecución de contrato | Necesario para emitir entrada |
| Enviar confirmación | Ejecución de contrato | Confirmación operacional |
| Marketing | Consentimiento | Debe poder retirarse |
| Auditoría seguridad | Interés legítimo | Debe ponderarse y minimizarse |
| Backoffice soporte | Interés legítimo/contrato | Acceso limitado y auditado |

El proyecto incorpora medidas alineadas con protección de datos desde el diseño:

1. **Minimización.** El QR no contiene nombre, email ni precio.
2. **Separación de roles.** Scanner token no equivale a usuario.
3. **Derechos del usuario.** Exportación y borrado/anomizacion son flujos previstos.
4. **Seguridad.** Cifrado, tokens hash, cookies `httpOnly`, SecureStore y audit logs.
5. **Retención.** Los logs deben conservarse solo el tiempo necesario para soporte, fraude y obligaciones legales.
6. **Transparencia.** La política de privacidad debería explicar quien trata datos, con que finalidad y como ejercer derechos.

**Explicación sencilla.** ZENY no debe guardar datos "por si acaso". Debe guardar lo necesario para vender entradas, validar accesos, proteger cuentas y resolver incidencias. Si un dato no ayuda a eso, debe evitarse o anonimizarse.

## 16.8 Accesibilidad e internacionalizacion

La accesibilidad no es un extra estetico. En una plataforma de ticketing, un usuario puede necesitar comprar una entrada, recuperar una cuenta o mostrar un QR en situaciones de presion, poca luz, ruido, movilidad reducida o dispositivos variados. Las WCAG 2.2 del W3C proporcionan un estándar compartido para hacer contenido web más accesible (World Wide Web Consortium, 2023).

| Area | Criterio practico en ZENY | Ejemplo |
|---|---|---|
| Perceptible | Contraste suficiente y textos legibles | Botones y estados de ticket claros |
| Operable | Navegación con teclado y areas tactiles | Formularios web y botones móviles de 44x44 |
| Comprensible | Errores claros y lenguaje directo | "Ticket ya usado" frente a error genérico |
| Robusto | HTML semantico y labels | Inputs, tablas y dialogs accesibles |
| Móvil | Feedback haptico/visual sin depender solo del color | Scanner válido/inválido con texto e icono |

La internacionalizacion permite que la plataforma tenga textos en español e inglés sin duplicar lógica. Esto afecta a web, apps móviles, emails, errores API y estados de dominio. Un error de i18n no debería romper la funcionalidad: si falta una traducción, debe existir fallback. En defensa se puede explicar que i18n no es solo traducir menus; también implica fechas, zonas horarias, monedas, plurales y mensajes de error.

## 16.9 Observabilidad, runbooks y operación

Una aplicación demo puede parecer correcta hasta que falla. Por eso ZENY incorpora observabilidad: logs estructurados, métricas, trazas, health checks, Sentry, Prometheus, Grafana y Jaeger. La observabilidad responde tres preguntas: que esta pasando, donde ocurre y que impacto tiene.

| Señal | Uso | Ejemplo |
|---|---|---|
| Logs | Eventos discretos y errores | Webhook inválido, scan conflict |
| Métricas | Tendencias numericas | Latencia p95, jobs fallidos, cache hit ratio |
| Trazas | Camino de una petición | GraphQL -> contexto -> DB -> external API |
| Health checks | Estado de dependencias | PostgreSQL, Redis, Meilisearch |
| Alertas | Acción inmediata | DDoS, error rate alto, DB saturada |

Runbooks recomendados:

| Incidencia | Diagnóstico | Acción |
|---|---|---|
| API no responde | Revisar health, logs, CPU/memoria | Reiniciar release o escalar replica |
| DB lenta | Revisar queries, locks, índices | Reducir carga, matar query, planificar índice |
| Redis caido | Ver degradación y rate limit | Activar fallback o reiniciar Redis |
| Meilisearch caido | Ver fallback DB | Pausar indexacion y recuperar servicio |
| Webhook fallando | Revisar firma, secreto, worker | Rotar secreto o reencolar eventos |
| Scanner sin red | Confirmar cache descargada | Operar offline y sincronizar después |
| Muchos 401 | Revisar expiración/refresh | Validar cookies/tokens y hora del servidor |
| DDoS | Revisar IPs, rutas, rate limit | Bloquear patrones, cachear, escalar |

**Explicación sencilla.** Observabilidad es tener panel de instrumentos. Si el coche falla, no basta con decir "no anda"; hay que saber si falta gasolina, si falla el motor o si se calento. En ZENY, las métricas y logs cumplen esa función.

## 16.10 Modelo de negocio ampliado

ZENY podría evolucionar como SaaS B2B para organizadores de eventos. El cliente principal no es solo el comprador final, sino el organizador que necesita vender, controlar accesos, gestionar managers y reducir fraude. Esto permite varios modelos de monetizacion:

| Modelo | Ventaja | Riesgo |
|---|---|---|
| Comisión por entrada | Escala con ventas | Sensible a comparación con competidores |
| Suscripcion mensual | Ingresos previsibles | Menos atractivo para eventos esporadicos |
| Plan self-hosted | Control para clientes técnicos | Mayor soporte y complejidad |
| Licencia por evento | Simple para organizadores pequeños | Ingresos irregulares |
| Módulos premium | Analítica, CRM, integraciones | Riesgo de fragmentar producto |
| Servicios profesionales | Implantación, soporte, migración | Escala peor que SaaS puro |

La propuesta de valor se puede resumir en cuatro ejes:

1. **Seguridad antifraude.** QR dinámico, scanner offline, auditoría.
2. **Control operativo.** Managers, eventos, roles, backoffice.
3. **Flexibilidad.** Web, apps, APIs, proveedores de pago.
4. **Coste/despliegue.** Posibilidad de demo local/NAS y evolución cloud.

Para no caer en promesas excesivas, la memoria debe diferenciar entre producto académico y negocio real. Como producto real harian falta soporte, términos legales, privacidad formal, pasarelas certificadas, analítica comercial, SLA, atencion al cliente y pruebas de carga en producción.

## 16.11 Datos, analítica y evolución

La analítica futura puede convertir ZENY en una herramienta de decisión para organizadores. No se trata solo de vender entradas, sino de entender demanda, asistencia, canales, horarios de compra y comportamiento en puerta.

| Analítica | Datos necesarios | Tecnología posible |
|---|---|---|
| Ventas por hora | Órdenes y pagos | PostgreSQL / ClickHouse |
| Embudo de compra | Eventos frontend + órdenes | ClickHouse |
| Asistencia real | Scan logs | PostgreSQL / TimescaleDB |
| Picos de entrada | Scans por minuto | TimescaleDB |
| Conversión por evento | Vistas, clicks, compras | ClickHouse |
| Alertas operativas | Jobs, errores, latencia | Prometheus/Grafana |
| Fraude potencial | Duplicados, conflictos, IPs | Consultas analíticas y reglas |

PostgreSQL es suficiente para la fuente transaccional. ClickHouse tendría sentido si el volumen analítico crece y se necesitan agregaciones rapidas sobre millones de eventos. TimescaleDB encajaría si se quiere explotar series temporales, por ejemplo escaneos por minuto, latencia de validación o métricas históricas de infraestructura. La decisión futura debería tomarse por datos medidos, no por moda tecnológica.

# 17. Conclusiones

## 17.1 Grado de consecución de objetivos

Los objetivos principales se han alcanzado. El sistema integra backend Phoenix, web unificada, apps móviles de producto, app de demostración, ticketing TOTP, escáner offline, seguridad, pruebas automatizadas (unitarias, property-based, Jest y Playwright E2E) y despliegue reproducible con `start_demo`. El objetivo 9 (verificación) se materializa en el capítulo 13 y en la tabla 14.8, con la salvedad de que la cobertura ExCoveralls del backend y una re-ejecución E2E deben confirmarse con Docker y API activos antes de la defensa.

La parte más relevante técnicamente sigue siendo el **backend**: coordina transacciones, RBAC, auditoría, Channels, jobs, caché y validación antifraude. Los clientes demuestran que ese núcleo es integrable, no dependiente de una sola pantalla.

## 17.2 Aprendizaje obtenido

El proyecto demuestra que una aplicación multiplataforma real no consiste en sumar pantallas. La dificultad está en el contrato entre capas: que el modelo de datos soporte el negocio, que el backend proteja invariantes, que los clientes consuman datos tipados y que las operaciones sean observables. También se ha aprendido la importancia de documentar problemas reales: WSL, dependencias, migraciones, N+1, timeouts, tokens y offline sync.

## 17.3 Limitaciones

Las principales limitaciones son:

- La demo se orienta a entorno local/NAS, no a producción cloud real con SLA.
- No hay suite Playwright sobre apps Expo; la validación móvil de defensa combina Jest parcial y guion manual (`DEMO_SCRIPT.md`).
- Los load tests k6 existen pero no se han ejecutado contra un entorno equivalente a producción.
- La cobertura de líneas del backend requiere informe ExCoveralls con base de datos viva; no debe confundirse con el recuento de tests.
- Algunas integraciones (pagos reales, OAuth en todos los clientes) dependen de credenciales productivas.
- Las capturas finales y el PDF deben generarse manualmente antes de entregar.

## 17.4 Futuras líneas de trabajo (Fase 19)

Las siguientes líneas están planificadas en **Fase 19** de [`.kiro/specs/core-platform-foundation/tasks.md`](.kiro/specs/core-platform-foundation/tasks.md) y quedan **fuera del alcance del TFG**. Ninguna está implementada en la entrega actual. La versión académica detallada coincide con [docs/TFG.md](docs/TFG.md) §10.5.

| ID | Línea de producto | Descripción y encaje con ZENY | Complejidad |
|---|---|---|---|
| **122** | Marketplace fan-to-fan (reventa) | Reventa de **entradas** entre usuarios. **Precio máximo = precio original** (sin especulación). Nuevo secreto TOTP al comprador; max. 2 reventas por ticket. Distinto de Artists Marketplace y de merch. | Alta |
| **123** | Social y asistencia en grupo | Grupos para ir juntos a eventos; **niveles de amistad**; gamificación de asistencia en grupo (logros, rachas, feed). | Media-alta |
| **124** | Música y recomendaciones | Spotify/Apple Music; recomendaciones por historial de escucha. Complementa Colaboraciones (128a). | Media |
| **128a** | Colaboraciones | Integraciones B2B con **streaming**, **festivales** y **artistas**: descubrimiento cruzado, venta enlazada, campañas conjuntas. | Alta |
| **125** | Analítica y marketing | Dashboard organizador (ventas, demografía, embudo); email, promos, early access. | Media |
| **126a** | Zonas de recinto | Elegir **grada, pista, VIP, tribuna**, etc. (categorías de acceso), no mapa interactivo butaca a butaca. Stock por zona. | Media |
| **126b** | Artists Marketplace | Artistas venden **su merchandising** en marketplace centralizado (no reventa de entradas). | Media-alta |
| **127** | Cartera / Wallet ZENY | Cartera **NFC digital** online/offline y/o **pulseras físicas** con wallet vinculado al usuario; menos dependencia de móvil, tarjeta o efectivo en recinto; fallback QR/TOTP en puerta. | Alta |

Otras mejoras técnicas no ligadas a Fase 19 de producto: load testing k6 con informe publicado, E2E móvil (Detox/Maestro), hardening de secretos en producción y exportación automatizada de informes post-evento.

## 17.5 Evolución tecnológica posible

El stack actual es adecuado para un TFG completo y una demo coherente, pero no debe entenderse como la única solución posible. Si ZENY evolucionara hacia producto real, podría estudiarse una arquitectura mixta o de microservicios cuando existan motivos medibles: equipos separados, dominios con escalado independiente, requisitos de latencia extremos o necesidades analíticas específicas.

Rust podría utilizarse en servicios críticos de rendimiento o seguridad, por ejemplo un validador de tickets de muy baja latencia construido con Axum. Go podría encajar en servicios simples de alta concurrencia, workers especializados o herramientas internas por su despliegue sencillo y ecosistema cloud. Zig podría explorarse para componentes de bajo nivel, aunque su madurez de ecosistema web es menor y exigiría más esfuerzo de mantenimiento.

En frontend, Svelte podría reducir complejidad de estado en experiencias interactivas y Astro podría servir páginas de marketing o documentación con menor carga JavaScript. No sustituirían necesariamente a Next.js en dashboard/backoffice, pero podrían complementar el producto si se separan superficies.

En datos, PostgreSQL sigue siendo la fuente de verdad transaccional más razonable. Sin embargo, TimescaleDB podría aportar valor si la plataforma incorporara series temporales densas, por ejemplo telemetría de scanners, asistencia minuto a minuto o métricas históricas por evento. ClickHouse sería interesante para analítica pesada y dashboards agregados de gran volumen. MongoDB podría encajar en documentos flexibles o catálogos poco relacionales, aunque no sería la primera opción para órdenes, pagos y tickets por sus invariantes transaccionales.

Valkey podría evaluarse como alternativa compatible con Redis para caché, locks y rate limiting, especialmente si el proyecto quisiera evitar dependencia directa del ecosistema Redis comercial. Para colas, Exq sería una alternativa Redis-backed a Oban cuando se necesitara compatibilidad con flujos tipo Sidekiq/Resque o separar jobs de PostgreSQL (akira, s. f.). Para rate limiting, Hammer con backend Redis ya encaja con el proyecto y su backend documenta consideraciones de pipelining y conexiones sobre Redix (ExHammer, s. f.).

La decisión de migrar a microservicios no debería tomarse por moda. En el estado actual, el monolito modular Phoenix es más fácil de razonar, probar y defender. La separación futura tendría sentido solo si un dominio como pagos, analítica, notificaciones o scanner alcanza necesidades independientes claras.

## 17.6 Cierre académico

ZENY demuestra que un TFG puede ser más que una aplicación con varias pantallas. El proyecto aborda un problema con consecuencias reales: vender entradas, protegerlas frente a copia, permitir acceso a eventos, mantener funcionamiento sin red y registrar evidencia. Para resolverlo se han combinado fundamentos de programación, datos, seguridad, arquitectura, interfaces, movilidad, sistemas y documentación.

La aportación principal no es inventar TOTP ni GraphQL ni Phoenix. La aportación consiste en integrar esas piezas en un caso de uso coherente y defendible. Un QR dinámico aislado no basta; necesita backend, estado, scanner, caché, sync y auditoría. Una app móvil aislada no basta; necesita contratos, permisos y almacenamiento seguro. Una base de datos aislada no basta; necesita reglas de negocio y transacciones. La calidad aparece en la relación entre capas.

Además, el proyecto deja una lección bastante valiosa: la honestidad técnica mejora la defensa, no la debilita. Decir que algo está demo-ready, preparado para evolucionar o pendiente de certificación no resta valor; lo clarifica. Y es que un sistema comercial real necesita soporte, legal, SLA, pruebas de carga en campo, credenciales productivas y procesos de operación; no basta con que la demo funcione una tarde. El TFG no sustituye todo eso, pero sí demuestra que la base técnica se ha pensado con rigor y con los pies en el suelo.

Como cierre, ZENY queda como una plataforma académica completa, con núcleo de ticketing y scanner implementado según el estado del repositorio, documentación canónica en `.tfg`, rutas de despliegue y futuras líneas realistas. La defensa debe centrarse en la cadena completa: problema del QR estático, decisión TOTP, caché offline cifrada, sincronización, backend Phoenix, PostgreSQL como fuente de verdad, apps cliente y límites honestos. Esa cadena es la prueba del trabajo.

# 18. Bibliografía

Absinthe GraphQL. (s. f.). *Absinthe documentation*. Recuperado el 25 de mayo de 2026, de https://hexdocs.pm/absinthe/

akira. (s. f.). *Exq: Job processing library for Elixir compatible with Resque/Sidekiq* [Repositorio GitHub]. Recuperado el 25 de mayo de 2026, de https://github.com/akira/exq

Apollo GraphQL. (s. f.). *Apollo Client documentation*. Recuperado el 25 de mayo de 2026, de https://www.apollographql.com/docs/react/

Apple Inc. (s. f.). *Sign in with Apple*. Recuperado el 25 de mayo de 2026, de https://developer.apple.com/documentation/SigninwithApple

bluehatbrit. (2022, septiembre 5). *We use Elixir at DICE for event ticketing and discovery* [Comentario en Hacker News]. Hacker News. https://news.ycombinator.com/item?id=32722391

Docker, Inc. (s. f.). *Docker documentation*. Recuperado el 25 de mayo de 2026, de https://docs.docker.com/

Elixir. (s. f.). *The Elixir programming language*. Recuperado el 25 de mayo de 2026, de https://elixir-lang.org/

Erlang Ecosystem Foundation. (s. f.). *Erlang/OTP documentation*. Recuperado el 25 de mayo de 2026, de https://www.erlang.org/docs

European Parliament and Council of the European Union. (2016). *Regulation (EU) 2016/679 of the European Parliament and of the Council*. EUR-Lex. https://eur-lex.europa.eu/eli/reg/2016/679/oj

Expo. (s. f.). *Expo documentation*. Recuperado el 25 de mayo de 2026, de https://docs.expo.dev/

ExHammer. (s. f.). *hammer-backend-redis: A Redis backend for the Hammer rate-limiter* [Repositorio GitHub]. Recuperado el 25 de mayo de 2026, de https://github.com/ExHammer/hammer-backend-redis

Firebase. (s. f.). *Firebase Cloud Messaging*. Recuperado el 25 de mayo de 2026, de https://firebase.google.com/docs/cloud-messaging

Gamma, E., Helm, R., Johnson, R., & Vlissides, J. (1994). *Design patterns: Elements of reusable object-oriented software*. Addison-Wesley.

Google for Developers. (s. f.-a). *Overview: Google Pay API*. Recuperado el 25 de mayo de 2026, de https://developers.google.com/pay/api/web/overview

Google for Developers. (s. f.-b). *Using OAuth 2.0 to access Google APIs*. Recuperado el 25 de mayo de 2026, de https://developers.google.com/identity/protocols/oauth2

GraphQL Foundation. (s. f.). *GraphQL documentation*. Recuperado el 25 de mayo de 2026, de https://graphql.org/learn/

Kubernetes. (s. f.). *Kubernetes documentation*. Recuperado el 25 de mayo de 2026, de https://kubernetes.io/docs/

Jefatura del Estado. (2018). *Ley Organica 3/2018, de 5 de diciembre, de Protección de Datos Personales y garantía de los derechos digitales*. Boletin Oficial del Estado. https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673

Martin, R. C. (2017). *Clean architecture: A craftsman's guide to software structure and design*. Prentice Hall.

M'Raihi, D., Bellare, M., Hoornaert, F., Naccaché, D., & Ranen, O. (2005). *HOTP: An HMAC-based one-time password algorithm* (RFC 4226). Internet Engineering Task Force. https://www.rfc-editor.org/rfc/rfc4226

M'Raihi, D., Machani, S., Pei, M., & Rydell, J. (2011). *TOTP: Time-based one-time password algorithm* (RFC 6238). Internet Engineering Task Force. https://www.rfc-editor.org/rfc/rfc6238

Meilisearch. (s. f.). *Meilisearch documentation*. Recuperado el 25 de mayo de 2026, de https://www.meilisearch.com/docs

Open Web Application Security Project. (2021). *OWASP Top 10: The ten most critical web application security risks*. https://owasp.org/Top10/

OWASP Foundation. (2023a). *OWASP API Security Top 10*. Recuperado el 25 de mayo de 2026, de https://owasp.org/API-Security/editions/2023/en/0x00-header/

OWASP Foundation. (2023b). *OWASP Application Security Verification Standard*. Recuperado el 25 de mayo de 2026, de https://owasp.org/www-project-application-security-verification-standard/

OWASP Foundation. (2024). *Mobile Application Security Verification Standard*. Recuperado el 25 de mayo de 2026, de https://más.owasp.org/MASVS/

OWASP Cheat Sheet Series. (s. f.). *Denial of Service Cheat Sheet*. Recuperado el 25 de mayo de 2026, de https://cheatsheetseries.owasp.org/cheatsheets/Denial_of_Service_Cheat_Sheet.html

Next.js. (s. f.). *Next.js documentation*. Recuperado el 25 de mayo de 2026, de https://nextjs.org/docs

National Institute of Standards and Technology. (2024). *Digital identity guidelines: Authentication and lifecycle management* (SP 800-63B). https://pages.nist.gov/800-63-3/sp800-63b.html

Nx. (s. f.). *Nx documentation*. Recuperado el 25 de mayo de 2026, de https://nx.dev/docs

Oban. (s. f.). *Oban documentation*. Recuperado el 25 de mayo de 2026, de https://hexdocs.pm/oban/

PayPal. (s. f.). *Orders API v2*. Recuperado el 25 de mayo de 2026, de https://developer.paypal.com/docs/api/orders/v2/

Phoenix Framework. (s. f.). *Phoenix framework documentation*. Recuperado el 25 de mayo de 2026, de https://hexdocs.pm/phoenix/

Playwright. (s. f.). *Playwright documentation*. Recuperado el 26 de mayo de 2026, de https://playwright.dev/docs/intro

PostgreSQL Global Development Group. (s. f.). *PostgreSQL documentation*. Recuperado el 25 de mayo de 2026, de https://www.postgresql.org/docs/

React Native. (s. f.). *React Native documentation*. Recuperado el 25 de mayo de 2026, de https://reactnative.dev/docs/

Redis. (s. f.). *Redis documentation*. Recuperado el 25 de mayo de 2026, de https://redis.io/docs/

Revolut. (s. f.). *Accept online payments with Revolut Pay on web*. Recuperado el 25 de mayo de 2026, de https://developer.revolut.com/docs/guides/accept-payments/online-payments/revolut-pay/web

StreamData. (s. f.). *StreamData: Property-based testing for Elixir* [Repositorio GitHub]. Recuperado el 26 de mayo de 2026, de https://github.com/whatyouhide/stream_data

Stripe. (s. f.). *The Payment Intents API*. Recuperado el 25 de mayo de 2026, de https://docs.stripe.com/payments/payment-intents

Terraform. (s. f.). *Terraform documentation*. Recuperado el 25 de mayo de 2026, de https://developer.hashicorp.com/terraform/docs

World Wide Web Consortium. (2023). *Web Content Accessibility Guidelines (WCAG) 2.2*. https://www.w3.org/TR/WCAG22/

# 19. Anexos

## Anexo A. Entregables de la carpeta `.tfg`

| Entregable | Archivo |
|---|---|
| Memoria principal | `.tfg/Memoria_TFG_ZENY_APA.md` |
| Manual de usuario | `.tfg/Manual_Usuario_ZENY.md` |
| Respaldo de anexos técnicos | `.tfg/Anexos_Tecnicos_ZENY.md` |
| Checklist de entrega | `.tfg/README_ENTREGA_TFG.md` |
| Bases oficiales | `.tfg/bases/` |

## Anexo B. Recomendación de exportación

El PDF final debe generarse con índice automático y numeración de páginas. Si se usa Pandoc, una configuración orientativa sería:

```bash
pandoc .tfg/Memoria_TFG_ZENY_APA.md -o .tfg/pdf/Memoria_TFG_ZENY.pdf --toc -V mainfont="Arial" -V fontsize=11pt -V linestretch=1.5 -V geometry:top=2.5cm -V geometry:bottom=2.5cm -V geometry:right=2.5cm -V geometry:left=3cm
```

## Anexo C. Nota sobre código fuente

La memoria evita reproducir código completo para cumplir el principio de que el documento no debe convertirse en un repositorio de código. Los nombres de módulos, endpoints y tablas se incluyen porque aportan trazabilidad técnica. El código completo permanece en el repositorio del proyecto.

## Anexo D. Anexos técnicos integrados

Este anexo resume el contenido técnico que antes estaba separado en un documento independiente. Se mantiene también un archivo de respaldo en `.tfg/Anexos_Tecnicos_ZENY.md`, pero la información esencial queda integrada aquí para que la memoria no dependa de un documento externo.

### D.1 Mapa de contratos

| Contrato | Consumidores | Responsable backend |
|---|---|---|
| GraphQL auth | Web, mobile-user, mobile-manager, mobile-demo | `Zeny.Auth`, resolvers de autenticación |
| GraphQL eventos | Web pública, dashboards, apps móviles | `Zeny.Events`, `Zeny.Search` |
| GraphQL compañías | Dashboard, backoffice, manager, mobile-demo | `Zeny.Companies`, RBAC por compañía |
| GraphQL tickets | Comprador, gestor, backoffice, mobile-demo | `Zeny.Tickets`, `Zeny.Orders` |
| REST scanner | mobile-manager, mobile-demo | `ScannerController`, `Zeny.Tickets` |
| REST webhooks | Stripe y proveedores futuros | `WebhookController`, Oban workers |
| Channels | Scanner online y revocaciones | `scanner:event_id` |

### D.2 Checklist técnico de demo

1. Ejecutar `scripts/start_demo.ps1` o `scripts/start_demo.sh` (ver `docs/DEMO_START.md`).
2. Comprobar URLs: API :4000, web :3000, backoffice `/backoffice`.
3. Verificar web pública: búsqueda, detalle y compra en modo test.
4. Verificar backoffice: acceso restringido, usuarios, empresas y auditoría.
5. Verificar `mobile-demo`: compra mock, QR, activacion escáner, scan online/offline.
6. Opcional: repetir flujos con `mobile-user` y `mobile-manager` en Expo dev.
7. Simular revocación por Channel en dispositivos conectados.
8. Re-ejecutar `pnpm exec playwright test` y guardar log si se exige evidencia E2E.

### D.2.1 Cuentas demo (referencia operativa)

| Perfil | Email | Uso |
|---|---|---|
| Superadmin | `admin@zeny.app` | Backoffice completo |
| Soporte | `soporte@zeny.app` | Backoffice limitado |
| Admin empresa | `carlos.garcia@nochesdeverano.es` | Dashboard web |
| Manager | `pablo.ruiz@nochesdeverano.es` | Dashboard + escáner móvil |
| Usuario | `javier.moreno@gmail.com` | Compra y tickets |

Contraseñas y tokens de escáner (`FEST01`, etc.): ver `docs/DEMO_START.md` y `docs/MOBILE_DEMO_CHEATSHEET.md`. No incluir secretos de producción en la memoria exportada.

### D.2.2 Comandos de verificación (tests)

```bash
# Backend (requiere Docker + DB)
bash run_in_api.sh mix test

# Frontends
pnpm exec nx run web:test
pnpm exec nx run mobile-user:test
pnpm exec nx run mobile-manager:test

# E2E (API + web + Docker)
pnpm exec playwright test
```

### D.3 Preguntas esperables en defensa

| Pregunta | Respuesta técnica resumida |
|---|---|
| Por qué Elixir/Phoenix | Concurrencia, supervisión, Channels y buen ajuste a validación en tiempo real |
| Por qué GraphQL | Diferentes clientes consumen vistas distintas del mismo dominio |
| Por qué REST en scanner | Operaciones pequeñas, firmables, versionables y de baja latencia |
| Cómo se evita doble escaneo | Estados de ticket, transacciones, scan logs y resolución first-scan-wins |
| Qué pasa sin internet | El scanner usa caché local cifrada y sincroniza cuando vuelve la red |
| Cómo se integran pagos | Orden interna, adaptador `PaymentProvider`, proveedor externo y webhook firmado |
| Cómo se protege el backoffice | Rol global, autorización en backend, auditoría y no exposición de datos innecesarios |
| Qué queda pendiente para producción | Pruebas E2E con credenciales reales, load testing, certificados, dominios y hardening operativo |

## Anexo E. Guion de defensa y demo técnica

Este anexo propone un guion de defensa de 10 a 15 minutos. Debe adaptarse al tiempo disponible, pero ayuda a presentar el proyecto como una historia técnica coherente.

| Minuto | Bloque | Mensaje principal | Evidencia |
|---|---|---|---|
| 0-1 | Problema | QR estático, fraude y falta de red en puerta | Planteamiento del problema |
| 1-2 | Solución | Plataforma SaaS con QR TOTP y scanner offline | Diagrama arquitectura |
| 2-4 | Backend | Phoenix, GraphQL, REST, jobs, Channels | Capítulo 8 |
| 4-5 | Datos | PostgreSQL, tickets, órdenes, scan logs | ERD |
| 5-7 | Demo compra | Evento -> orden -> ticket -> QR | Web o `mobile-demo` |
| 7-9 | Demo scanner | Online/offline, sync, conflicto | `mobile-demo` / manager |
| 9-10 | Seguridad | RBAC, auditoría, rate limit, secretos | Capítulo 11 |
| 10-11 | Infra/operación | Docker, NAS, observabilidad, rollback | Capítulos 7 y 16 |
| 11-12 | Resultados | Que se ha conseguido y límites honestos | Capítulos 14 y 17 |
| 12-15 | Preguntas | Responder trade-offs y futuras líneas | Anexos |

Preguntas difíciles y respuestas recomendadas:

| Pregunta | Respuesta sintetica |
|---|---|
| Por qué no usar solo QR estático | Porque una captura mantiene todo el valor; TOTP reduce ventana de abuso |
| Por qué offline si aumenta riesgo | Porque la puerta debe seguir funcionando; el riesgo se controla con caché cifrada y sync |
| Por qué no microservicios | Para TFG y demo, monolito modular reduce complejidad; se puede extraer dominios después |
| Qué pasa si Stripe falla | La orden queda pendiente/fallida, no se activan tickets sin webhook válido |
| Qué pasa si hay DDoS | Rate limits, proxy/caché, límites GraphQL y separación scanner/público |
| Cómo se cumple RGPD | Minimización, derechos usuario, seguridad, retención y no datos innecesarios en QR |
| Qué limitación reconoces | Integraciones reales y load testing requieren entorno productivo/sandbox completo |

Checklist final antes de defensa:

1. Exportar memoria con índice automático, Arial 11, interlineado 1,5 y páginas numeradas.
2. Revisar que la demo local/NAS arranca.
3. Preparar usuarios y evento demo.
4. Probar flujo de compra o dejar documentado el modo test.
5. Probar scanner online y offline.
6. Tener capturas por si falla internet durante la defensa.
7. Llevar respuesta clara sobre limitaciones y futuras mejoras.
